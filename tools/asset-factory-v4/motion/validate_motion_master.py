#!/usr/bin/env python3
"""Reopen a V4 motion master and verify its saved animation without rendering."""
from __future__ import annotations
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def point_positions(obj):
    dg=bpy.context.evaluated_depsgraph_get()
    evaluated=obj.evaluated_get(dg)
    mesh=evaluated.to_mesh()
    result=[evaluated.matrix_world@v.co for v in mesh.vertices]
    evaluated.to_mesh_clear()
    return result


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--report",type=Path,required=True)
    a=ap.parse_args(sys.argv[sys.argv.index("--")+1:])
    scene=bpy.context.scene
    clips=json.loads(scene["YZ_motion_library"])
    meshes=[o for o in scene.objects if o.type=="MESH"]
    animated=[o for o in meshes if o.data.shape_keys and o.data.shape_keys.animation_data and o.data.shape_keys.animation_data.action]
    blades=[o for o in meshes if o.name.startswith("V3_Textured_leaf_")]
    trunk=next(o for o in meshes if "Tapered_Pseudostem" in o.name)
    images=[]
    for image in bpy.data.images:
        if image.source!="FILE":
            continue
        # Blender lazily decodes packed images after reopen. has_data alone
        # means "already decoded", not "the packed texture is missing".
        pixel_count=len(image.pixels)
        pixel_sample=list(image.pixels[:4]) if pixel_count else []
        images.append({"name":image.name,"hasPixels":bool(pixel_count and image.has_data),"packed":bool(image.packed_file),"decodedPixelValues":pixel_count,"sampleDecoded":bool(pixel_sample)})
    missing_images=[i for i in images if not i["hasPixels"]]
    reports=[]
    for clip in clips:
        scene.frame_set(clip["start"])
        bpy.context.view_layer.update()
        before={o.name:point_positions(o) for o in animated+[trunk]}
        scene.frame_set(clip["seamFrame"])
        bpy.context.view_layer.update()
        seam=max(((p-q).length for o in animated+[trunk] for p,q in zip(before[o.name],point_positions(o))),default=0.0)
        trunk_drift=0.0
        for frame in range(clip["start"],clip["end"]+1):
            scene.frame_set(frame)
            bpy.context.view_layer.update()
            trunk_drift=max(trunk_drift,max((p-q).length for p,q in zip(before[trunk.name],point_positions(trunk))))
        reports.append({"clip":clip["name"],"allAnimatedComponentsSeamMaxVertexDistance":seam,"all24FramesTrunkDrift":trunk_drift,"seamPass":seam<1e-5,"groundAnchorPass":trunk_drift<1e-7})
    scene.frame_set(1)
    checks={"blender4517":bpy.app.version[:3]==(4,5,17),"cpu":scene.render.engine=="CYCLES" and scene.cycles.device=="CPU","fiveClips":len(clips)==5,"sixBlades":len(blades)==6,"allBladesDeform":all(o in animated for o in blades),"noMissingImagePixels":not missing_images,"seamsAndGround":all(r["seamPass"] and r["groundAnchorPass"] for r in reports)}
    result={"status":"PASS_TECHNICAL_REOPEN_NOT_VISUAL_APPROVAL" if all(checks.values()) else "FAIL","blenderVersion":bpy.app.version_string,"checks":checks,"meshObjects":len(meshes),"animatedMeshObjects":len(animated),"shapeKeys":sum(len(o.data.shape_keys.key_blocks)-1 for o in animated),"fileImages":len(images),"missingImages":missing_images,"clips":reports,"limitations":["No rendered image or runtime quality gate is implied by master reopen.","Retargeting template to other species and exhaustive intersection checks remain unvalidated."]}
    a.report.parent.mkdir(parents=True,exist_ok=True)
    a.report.write_text(json.dumps(result,indent=2),encoding="utf-8")
    print(json.dumps(result,indent=2),flush=True)
    if not all(checks.values()):
        raise RuntimeError("Saved motion master failed technical reopen checks")


if __name__=="__main__":
    main()
