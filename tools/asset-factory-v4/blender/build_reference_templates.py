#!/usr/bin/env python3
"""Save a camera/light template and an explicitly labeled reference-only board.

The Golden reference board combines true V3.1 banana geometry with existing
Legacy image planes. It is a scale/style comparison aid, not a new modeled
environment, a runtime capture, or evidence of owner approval.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
import sys
import time
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from banana_natural_motion import configure_render


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def plane_image(name, path, pixel_width, pixel_height, anchor, units_per_pixel, camera, logical_offset_y=0):
    image=bpy.data.images.load(str(path),check_existing=False)
    image.pack()
    w,h=pixel_width*units_per_pixel,pixel_height*units_per_pixel
    up=camera.rotation_euler.to_quaternion()@Vector((0,1,0))
    right=camera.rotation_euler.to_quaternion()@Vector((1,0,0))
    origin=Vector(anchor)+up*(logical_offset_y*units_per_pixel)
    vertices=[origin-right*w/2,origin+right*w/2,origin+right*w/2+up*h,origin-right*w/2+up*h]
    mesh=bpy.data.meshes.new(name+"_ReferencePlane")
    mesh.from_pydata(vertices,[],[(0,1,2,3)])
    mesh.update()
    uv=mesh.uv_layers.new(name="SourceUnmodified")
    for loop,coord in zip(mesh.loops,((0,0),(1,0),(1,1),(0,1))):
        uv.data[loop.index].uv=coord
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj["technique"]="REFERENCE_ONLY_CAMERA_FACING_PNG_PLANE"
    obj["sourcePath"]=str(path)
    obj["sourceSha256"]=sha(path)
    obj["ownerApprovedNewAsset"]=False
    obj["logicalDisplaySize"]=json.dumps([pixel_width,pixel_height])
    material=bpy.data.materials.new(name+"_PreserveBakedColors")
    material.use_nodes=True
    nodes=material.node_tree.nodes
    nodes.clear()
    texture=nodes.new("ShaderNodeTexImage")
    texture.image=image
    texture.interpolation="Closest"
    emission=nodes.new("ShaderNodeEmission")
    transparent=nodes.new("ShaderNodeBsdfTransparent")
    mix=nodes.new("ShaderNodeMixShader")
    output=nodes.new("ShaderNodeOutputMaterial")
    material.node_tree.links.new(texture.outputs["Color"],emission.inputs["Color"])
    material.node_tree.links.new(texture.outputs["Alpha"],mix.inputs[0])
    material.node_tree.links.new(transparent.outputs[0],mix.inputs[1])
    material.node_tree.links.new(emission.outputs[0],mix.inputs[2])
    material.node_tree.links.new(mix.outputs[0],output.inputs["Surface"])
    obj.data.materials.append(material)
    return {"name":name,"source":str(path),"sha256":sha(path),"sourceDimensions":list(image.size),"logicalDisplayDimensions":[pixel_width,pixel_height],"technique":"reference PNG plane, original colors emitted without relighting","newAssetApproval":"NOT_CLAIMED"}


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--factory-root",type=Path,required=True)
    ap.add_argument("--source",type=Path,required=True)
    ap.add_argument("--output-dir",type=Path,required=True)
    ap.add_argument("--threads",type=int,default=16)
    ap.add_argument("--samples",type=int,default=32)
    a=ap.parse_args(sys.argv[sys.argv.index("--")+1:])
    out=a.output_dir.resolve()
    out.mkdir(parents=True,exist_ok=True)
    for name in ("PIXEL_ART_MASTER_TEMPLATE.blend","GOLDEN_REFERENCE_SCENE.blend"):
        if (out/name).exists():
            raise RuntimeError("Refusing to overwrite existing template: "+name)
    source_hash=sha(a.source)
    bpy.ops.wm.open_mainfile(filepath=str(a.source))
    scene=bpy.context.scene
    scene.frame_set(1)
    for obj in scene.objects:
        obj.animation_data_clear()
    configure_render(scene,a)
    scene.render.resolution_x,scene.render.resolution_y=64,80
    bpy.context.view_layer.update()
    projected=world_to_camera_view(scene,scene.camera,Vector((0,0,0)))
    pixel_ground=[projected.x*64,(1-projected.y)*80]
    # Store an asset-free reusable rig, retaining the source camera and lights.
    # Reopen the immutable source for the actual reference board afterward.
    for obj in list(scene.objects):
        if obj.type not in {"CAMERA","LIGHT"}:
            bpy.data.objects.remove(obj,do_unlink=True)
    for collection in (bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.images):
        for block in list(collection):
            if block.users==0:
                collection.remove(block)
    scene["YZ_template_role"]="asset-free CPU sprite camera and lighting; native64x80/supersampled256x320"
    scene["YZ_native_ground_anchor"]=json.dumps(pixel_ground)
    scene["YZ_template_art_approval"]="NO_NEW_OWNER_APPROVAL_CLAIMED"
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"PIXEL_ART_MASTER_TEMPLATE.blend"))
    bpy.ops.wm.open_mainfile(filepath=str(a.source))
    scene=bpy.context.scene
    scene.frame_set(1)
    for obj in scene.objects:
        obj.animation_data_clear()
    configure_render(scene,a)
    scene.render.resolution_x,scene.render.resolution_y=64,80
    bpy.context.view_layer.update()
    geometry=[o for o in scene.objects if o.type in {"MESH","CURVE"}]
    all_points=[]
    dg=bpy.context.evaluated_depsgraph_get()
    for obj in geometry:
        evaluated=obj.evaluated_get(dg)
        mesh=evaluated.to_mesh()
        all_points.extend(evaluated.matrix_world@v.co for v in mesh.vertices)
        evaluated.to_mesh_clear()
        obj["technique"]="TRUE_COMPONENT_GEOMETRY_FROM_PRESERVED_V3_1"
    projected_y=[world_to_camera_view(scene,scene.camera,p).y for p in all_points]
    # Compute camera-plane world height directly. This retains the measured
    # Legacy banana display-height/player-frame ratio rather than guessing.
    camera_up=scene.camera.rotation_euler.to_quaternion()@Vector((0,1,0))
    camera_height=max(p.dot(camera_up) for p in all_points)-min(p.dot(camera_up) for p in all_points)
    units_per_pixel=camera_height/36.18
    root=a.factory_root.resolve()
    exterior=root/"public/game/assets/locations/yanzen/exterior"
    # Locate the already-owned modular exterior folder without searching outside
    # the project; its exact owner path is recorded in the provenance manifest.
    facade_matches=list((root/"public/game/assets").rglob("home-facade.png"))
    if len(facade_matches)!=1:
        raise RuntimeError("Expected one existing home-facade.png: "+str(facade_matches))
    exterior=facade_matches[0].parent
    references=[]
    for name,file,w,h,anchor,offset in (
        ("Legacy_House_Door","home-front-door.png",19,30,(-7,1.01,0),1),
        ("Legacy_House_WestWindow","home-west-window.png",16,15,(-7-31.5*units_per_pixel,1.01,0),15),
        ("Legacy_House_EastWindow","home-east-window.png",16,15,(-7+31.5*units_per_pixel,1.01,0),15),
        ("Legacy_House_Facade","home-facade.png",104,37,(-7,1,0),0),
        ("Legacy_House_Roof","home-roof.png",112,28,(-7,1.001,0),32),
        ("Legacy_Shed_Entry","shed-entry-shadow.png",26,27,(7,1.01,0),1),
        ("Legacy_Shed_Facade","shed-facade.png",68,34,(7,1,0),0),
        ("Legacy_Shed_Roof","shed-roof.png",80,26,(7,1.001,0),28),
    ):
        references.append(plane_image(name,exterior/file,w,h,anchor,units_per_pixel,scene.camera,offset))
    player=root/"experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3-1/qa/game-camera/player-stage1-frame-001.png"
    references.append(plane_image("Legacy_Player_24x32",player,24,32,(2.8,-0.4,0),units_per_pixel,scene.camera))
    legacy=root/"public/game/assets/tiles/farm-kit/landmark/pohon-pisang.png"
    references.append(plane_image("Legacy_Banana_56x54_scale067",legacy,37.52,36.18,(-2.8,-0.4,0),units_per_pixel,scene.camera))
    camera=scene.camera
    target=Vector((0,0,2.2))
    camera.location=(0,-20,target.z+20*math.tan(math.radians(25)))
    camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.ortho_scale=25.0
    scene.render.resolution_x,scene.render.resolution_y=1280,640
    scene["YZ_reference_role"]="reference-board composition; true banana plus explicitly labeled Legacy PNG planes"
    scene["YZ_reference_approval"]="established runtime references; no new asset or new scene owner approval claimed"
    scene["YZ_units_per_legacy_pixel"]=units_per_pixel
    scene["YZ_limitations"]="not actual geography, not collision/navigation, not a live game screenshot, not newly modeled buildings"
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"GOLDEN_REFERENCE_SCENE.blend"))
    scene.render.filepath=str(out/"golden-reference-preview.png")
    started=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    elapsed=time.perf_counter()-started
    artifacts=[]
    for path in (out/"PIXEL_ART_MASTER_TEMPLATE.blend",out/"GOLDEN_REFERENCE_SCENE.blend",out/"golden-reference-preview.png"):
        artifacts.append({"file":path.name,"bytes":path.stat().st_size,"sha256":sha(path)})
    report={"schemaVersion":1,"status":"TECHNICAL_REFERENCE_TEMPLATE_NOT_ART_APPROVAL","blender":bpy.app.version_string,"cpuOnly":scene.cycles.device=="CPU","threads":a.threads,"previewRenderSeconds":round(elapsed,4),"source":{"path":str(a.source),"sha256Before":source_hash,"sha256After":sha(a.source)},"sourcePreserved":source_hash==sha(a.source),"pixelTemplate":{"nativeResolution":[64,80],"supersampleResolution":[256,320],"groundAnchor":pixel_ground,"orthographicScale":4.25,"elevationDegrees":25,"sampleCount":a.samples,"denoise":False},"goldenBoard":{"technique":"true V3.1 banana plus explicitly marked PNG reference planes","unitsPerLegacyLogicalPixel":units_per_pixel,"legacyBananaLogicalHeight":36.18,"playerFrameLogicalSize":[24,32],"layout":"comparison board inferred for review, not actual PSL02 layout","referenceAssets":references},"artifacts":artifacts,"limitations":["No owner approval or newly modeled building claimed.","A reference plane is a valid style comparison aid, never a replacement for true reconstructed primary geometry.","Does not validate actual Phaser collision, depth or world placement."]}
    (out/"reference-template-manifest.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps({"status":report["status"],"sourcePreserved":report["sourcePreserved"],"renderSeconds":report["previewRenderSeconds"]}),flush=True)


if __name__=="__main__":
    main()
