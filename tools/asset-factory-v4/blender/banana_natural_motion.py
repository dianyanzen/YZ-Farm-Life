#!/usr/bin/env python3
"""Make source-preserving banana component motion and CPU frame sequences.

Run with Blender 4.5.17 --background --python-exit-code 1 --python SCRIPT --
--source SOURCE.blend --output-dir DIRECTORY --threads 16.
No handler or external add-on is required to replay the saved master: ordinary
mesh shape keys and keyed component rotations encode the motion library.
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
from mathutils import Matrix, Vector


LEAVES = {
    "leaf_left_upper": "UpperLeft", "leaf_upper_center": "Upright",
    "leaf_upper_right": "UpperRight", "leaf_right_middle": "RightMiddle",
    "leaf_low_left": "LowLeft", "leaf_small_low_left": "SmallLowLeft",
}
# Strengths are candidate artistic parameters, not wind speeds or approval.
CLIPS = {
    "idle": {"strength": 0.12, "flutter": 0.06, "fruitDegrees": 0.08},
    "breeze": {"strength": 0.40, "flutter": 0.20, "fruitDegrees": 0.22},
    "wind": {"strength": 0.75, "flutter": 0.36, "fruitDegrees": 0.45},
    "strong-wind": {"strength": 1.20, "flutter": 0.58, "fruitDegrees": 0.80},
    "rain": {"strength": 0.46, "flutter": 0.26, "fruitDegrees": 0.28, "droop": 0.20},
}
FRAME_COUNT = 24
FPS = 12


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def parse():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--source", type=Path, required=True)
    ap.add_argument("--output-dir", type=Path, required=True)
    ap.add_argument("--threads", type=int, default=16)
    ap.add_argument("--samples", type=int, default=32)
    ap.add_argument("--clips", default=",".join(CLIPS))
    ap.add_argument("--profiles", default="native,supersampled")
    ap.add_argument("--build-only", action="store_true")
    return ap.parse_args(sys.argv[sys.argv.index("--") + 1:])


def points_world(obj):
    return [obj.matrix_world @ v.co for v in obj.data.vertices]


def make_shape(obj, name, transform):
    if obj.data.shape_keys is None:
        obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name=name)
    key.slider_min, key.slider_max = -2.0, 2.0
    inverse = obj.matrix_world.inverted()
    for original, shaped in zip(obj.data.vertices, key.data):
        shaped.co = inverse @ transform(obj.matrix_world @ original.co)
    return key


def source_leaf_anchor(blade):
    pts = points_world(blade)
    scored = sorted(pts, key=lambda p: math.hypot(p.x, p.y))
    sample = scored[:max(5, min(32, int(len(scored) * 0.005)))]
    return sum(sample, Vector()) / len(sample)


def evaluated_points(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    result = [evaluated.matrix_world @ v.co for v in mesh.vertices]
    evaluated.to_mesh_clear()
    return result


def key_value(key, value, frame):
    key.value = value
    key.keyframe_insert(data_path="value", frame=frame, group="YZ natural component motion")


def build(scene, args):
    if bpy.app.version[:3] != (4, 5, 17):
        raise RuntimeError(f"Expected Blender 4.5.17, got {bpy.app.version_string}")
    scene.frame_set(1)
    # The V3.1 input already contains a conservative frond-root experiment.
    # Preserve each frame-1 world matrix and clear its action before replacing
    # rigid-root sway with local bend/twist. The source file is never saved.
    for obj in scene.objects:
        obj.animation_data_clear()
        if obj.type == "MESH" and obj.data.shape_keys:
            raise RuntimeError(f"Source already has shape keys; review before replacement: {obj.name}")
    for action in list(bpy.data.actions):
        if action.users == 0:
            bpy.data.actions.remove(action)
    scene.animation_data_clear()
    scene.frame_set(1)
    bpy.context.view_layer.update()
    curves = [o for o in scene.objects if o.type == "CURVE"]
    for obj in curves:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target="MESH")
    bpy.context.view_layer.update()
    groups = []
    keyed = []
    for index, (leaf_name, petiole_name) in enumerate(LEAVES.items()):
        blade = bpy.data.objects[f"V3_Textured_{leaf_name}"]
        members = [blade, bpy.data.objects[f"V3_LeafMidrib_{leaf_name}"], bpy.data.objects[f"V3_Petiole_{petiole_name}"]]
        anchor = source_leaf_anchor(blade)
        pts = points_world(blade)
        tip = max(pts, key=lambda p: (p - anchor).length)
        forward = Vector((tip.x-anchor.x, tip.y-anchor.y, 0)).normalized()
        length = max(0.1, max((p - anchor).dot(forward) for p in pts))
        lateral = Vector((-forward.y, forward.x, 0))

        def bend(p, origin=anchor, axis=lateral, direction=forward, reach=length):
            delta = p-origin
            t = max(0.0, min(1.0, delta.dot(direction)/reach))
            # A progressively turning section, rather than a whole-object tilt.
            return origin + Matrix.Rotation(0.19 * t, 3, axis) @ delta

        def flutter(p, origin=anchor, direction=forward, across=lateral, reach=length):
            delta = p-origin
            t = max(0.0, min(1.0, delta.dot(direction)/reach))
            # Torsion is weak at the midrib and grows toward the distal blade.
            return origin + Matrix.Rotation(0.17 * t*t, 3, direction) @ delta

        for member in members:
            bend_key = make_shape(member, "YZ_Bend", bend)
            twist_key = make_shape(member, "YZ_DistalTwist", flutter)
            keyed.append((index, member, bend_key, twist_key))
        groups.append({"leaf": leaf_name, "members": [m.name for m in members],
                       "anchorWorld": list(anchor), "reachWorld": length,
                       "phaseRadians": round(index * 0.79, 6)})

    fruit = [o for o in scene.objects if o.name.startswith("V3_Volumetric_fruit_")]
    blossom = bpy.data.objects.get("V3_Volumetric_Banana_Blossom")
    peduncle = bpy.data.objects.get("V31_Banana_Peduncle_SourceAnchored")
    fruit_members = fruit + ([blossom] if blossom else [])
    fruit_pts = [p for o in fruit_members for p in points_world(o)]
    fruit_anchor = Vector((sum(p.x for p in fruit_pts)/len(fruit_pts),
                           sum(p.y for p in fruit_pts)/len(fruit_pts),
                           max(p.z for p in fruit_pts)))
    fruit_keys = []
    for obj in fruit_members + ([peduncle] if peduncle else []):
        def fruit_transform(p, origin=fruit_anchor, is_peduncle=obj is peduncle):
            # The upper attachment stays fixed. A flexible stem carries the
            # heavier bunch at a much smaller, lagged amplitude than blades.
            weight = max(0.0, min(1.0, (origin.z-p.z)/0.28)) if is_peduncle else 1.0
            return origin + Matrix.Rotation(math.radians(1.0)*weight, 3, "Y") @ (p-origin)
        fruit_keys.append((obj, make_shape(obj, "YZ_FruitInertia", fruit_transform)))

    sheaths = [o for o in scene.objects if o.get("component") == "leaf_sheath"]
    sheath_keys = []
    for obj in sheaths:
        pts = points_world(obj)
        bottom = min(p.z for p in pts)
        height = max(p.z for p in pts)-bottom
        def sheath_transform(p, zmin=bottom, h=max(0.01,height)):
            t = max(0.0, min(1.0,(p.z-zmin)/h))
            return p + Vector((0.006*t*t, 0.0, 0.0))
        sheath_keys.append((obj, make_shape(obj, "YZ_SheathCompliance", sheath_transform)))

    library = []
    for ci, (name, profile) in enumerate(CLIPS.items()):
        start = 1 + ci*(FRAME_COUNT+1)
        for frame_index in range(FRAME_COUNT+1):
            phase = math.tau*frame_index/FRAME_COUNT
            frame = start+frame_index
            for index, obj, bend, twist in keyed:
                offset = index*0.79
                # Integer harmonics close analytically at the duplicate endpoint.
                wave = 0.78*math.sin(phase+offset) + 0.22*math.sin(2*phase+offset*1.21)
                flutter = math.sin(2*phase+offset+0.65)
                key_value(bend, profile["strength"]*wave + profile.get("droop",0), frame)
                key_value(twist, profile["flutter"]*flutter, frame)
            for obj, key in fruit_keys:
                key_value(key, profile["fruitDegrees"]*math.sin(phase-0.62), frame)
            for obj, key in sheath_keys:
                key_value(key, profile["strength"]*0.40*math.sin(phase-0.28), frame)
        scene.timeline_markers.new(f"{name}:start", frame=start)
        scene.timeline_markers.new(f"{name}:seam-proof", frame=start+FRAME_COUNT)
        library.append({"name": name, "start": start, "end": start+FRAME_COUNT-1,
                        "seamFrame": start+FRAME_COUNT, "frameCount": FRAME_COUNT,
                        "fps": FPS, "durationSeconds": FRAME_COUNT/FPS, "parameters": profile})
    scene.frame_start, scene.frame_end = 1, library[-1]["end"]
    scene.render.fps = FPS
    scene["YZ_motion_library"] = json.dumps(library)
    scene["YZ_motion_technique"] = "local graded blade bend/twist shape keys; stem/bunch inertia; sheath compliance; immutable pseudostem"
    scene["YZ_motion_approval"] = "OWNER_APPROVAL_REQUIRED"
    scene.frame_set(1)
    return groups, library


def configure_render(scene, args):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = False
    scene.cycles.seed = 1702
    scene.cycles.use_animated_seed = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = args.threads
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    camera = scene.camera
    if camera is None:
        raise RuntimeError("Source has no review camera")
    target = Vector((0, 0, 1.65))
    camera.location = (0, -9, target.z+9*math.tan(math.radians(25)))
    camera.rotation_euler = (target-camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 4.25


def numeric_motion_qa(scene, library):
    trunk = next(o for o in scene.objects if "Tapered_Pseudostem" in o.name)
    leaf = bpy.data.objects["V3_Textured_leaf_upper_right"]
    fruit = next(o for o in scene.objects if o.name.startswith("V3_Volumetric_fruit_"))
    result = []
    for clip in library:
        samples = {"trunk": [], "leaf": [], "fruit": []}
        for frame in (clip["start"], clip["start"]+6, clip["start"]+12, clip["start"]+18, clip["seamFrame"]):
            scene.frame_set(frame)
            bpy.context.view_layer.update()
            for label, obj in (("trunk",trunk),("leaf",leaf),("fruit",fruit)):
                samples[label].append(evaluated_points(obj))
        measurements = {}
        for label, values in samples.items():
            seam = max((a-b).length for a,b in zip(values[0], values[-1]))
            max_delta = max((a-b).length for frame in values[1:-1] for a,b in zip(values[0],frame))
            measurements[label] = {"seamMaxVertexDistance":seam,"sampledMaxVertexTravel":max_delta}
        measurements["groundMinZ"] = min(p.z for p in samples["trunk"][0])
        result.append({"clip":clip["name"],"measurements":measurements,
                       "anchorInvariant":measurements["trunk"]["sampledMaxVertexTravel"] < 1e-7,
                       "seamWithinTolerance":all(v["seamMaxVertexDistance"] < 1e-5 for k,v in measurements.items() if isinstance(v,dict)),
                       "limits":"sampled representative components; no artistic approval or exhaustive mesh-intersection proof"})
    scene.frame_set(1)
    return result


def main():
    args = parse()
    source = args.source.resolve()
    out = args.output_dir.resolve()
    if source.parent == out or source in out.parents:
        raise RuntimeError("Output must be separate from source master")
    original_sha = sha(source)
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    groups, library = build(scene,args)
    configure_render(scene,args)
    masters = out.parent / "masters"
    masters.mkdir(parents=True,exist_ok=True)
    scene.render.resolution_x,scene.render.resolution_y = 64,80
    bpy.context.view_layer.update()
    projected = world_to_camera_view(scene,scene.camera,Vector((0,0,0)))
    anchor = [round(projected.x*64,6),round((1-projected.y)*80,6)]
    qa = numeric_motion_qa(scene,library)
    if not all(v["anchorInvariant"] and v["seamWithinTolerance"] for v in qa):
        raise RuntimeError("Motion numeric seam/anchor gate failed")
    for name in ("BANANA_TREE_ANIMATION_MASTER.blend","VEGETATION_RIG_TEMPLATE.blend"):
        path = masters/name
        if path.exists():
            raise RuntimeError(f"Refusing to replace previous motion master: {path}")
        bpy.ops.wm.save_as_mainfile(filepath=str(path))
    report={"schemaVersion":1,"status":"TECHNICAL_PASS_VISUAL_REVIEW_REQUIRED",
            "source":{"path":str(source),"sha256":original_sha},"blenderVersion":bpy.app.version_string,
            "cpuOnly":True,"threads":args.threads,"samples":args.samples,"denoise":False,
            "technique":"component shape-key deformation, unmodified anchored trunk; no whole-PNG transform",
            "frameCount":FRAME_COUNT,"fps":FPS,"nativeSize":[64,80],"supersampledSize":[256,320],
            "nativeGroundAnchor":anchor,"fixedCamera":True,"camera":{"projection":"ORTHOGRAPHIC","elevationDegrees":25,"azimuthDegrees":0,"orthographicScale":scene.camera.data.ortho_scale},
            "groups":groups,"clips":library,"motionQA":qa,"renders":[],"masterArtifacts":[]}
    for name in ("BANANA_TREE_ANIMATION_MASTER.blend","VEGETATION_RIG_TEMPLATE.blend"):
        path=masters/name
        report["masterArtifacts"].append({"name":name,"bytes":path.stat().st_size,"sha256":sha(path),"note":"template contains the reviewed banana instance; generic vegetation retargeting remains unvalidated"})
    out.mkdir(parents=True,exist_ok=True)
    (out/"manifest.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    if not args.build_only:
        requested=set(args.clips.split(","))
        for profile in args.profiles.split(","):
            factor={"native":1,"supersampled":4}[profile]
            scene.render.resolution_x,scene.render.resolution_y=64*factor,80*factor
            for clip in library:
                if clip["name"] not in requested:
                    continue
                folder=out/profile/clip["name"]
                folder.mkdir(parents=True,exist_ok=True)
                for i in range(FRAME_COUNT):
                    scene.frame_set(clip["start"]+i)
                    scene.render.filepath=str(folder/f"frame-{i:03d}.png")
                    started=time.perf_counter()
                    bpy.ops.render.render(write_still=True)
                    record={"profile":profile,"clip":clip["name"],"frame":i,"sceneFrame":clip["start"]+i,"file":f"{profile}/{clip['name']}/frame-{i:03d}.png","seconds":round(time.perf_counter()-started,4),"bytes":Path(scene.render.filepath).stat().st_size}
                    report["renders"].append(record)
                    (out/"manifest.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    report["sourceHashAfter"]=sha(source)
    report["sourcePreserved"]=report["sourceHashAfter"]==original_sha
    report["totalRenderSeconds"]=round(sum(r["seconds"] for r in report["renders"]),4)
    report["visualApproval"]="OWNER_APPROVAL_REQUIRED"
    (out/"manifest.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps({"status":report["status"],"renders":len(report["renders"]),"sourcePreserved":report["sourcePreserved"],"groundAnchor":anchor,"renderSeconds":report["totalRenderSeconds"]}),flush=True)


if __name__=="__main__":
    main()
