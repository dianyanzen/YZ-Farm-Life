#!/usr/bin/env python3
"""Add a small, reversible, geometry-backed frond wind loop to the V3.1 pilot."""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


PETIOLE_BY_LEAF = {
    "leaf_left_upper": "UpperLeft",
    "leaf_upper_center": "Upright",
    "leaf_upper_right": "UpperRight",
    "leaf_right_middle": "RightMiddle",
    "leaf_low_left": "LowLeft",
    "leaf_small_low_left": "SmallLowLeft",
}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--output-blend", type=Path, required=True)
    ap.add_argument("--output-glb", type=Path, required=True)
    ap.add_argument("--report", type=Path, required=True)
    return ap.parse_args(argv)


def world_vertices(obj):
    if obj.type != "MESH":
        return []
    matrix = obj.matrix_world
    return [matrix @ vertex.co for vertex in obj.data.vertices]


def base_anchor(blade):
    points = world_vertices(blade)
    if not points:
        raise RuntimeError(f"Leaf blade has no vertices: {blade.name}")
    # The source crown is centered near the vertical pseudostem. Selecting the
    # nearest 0.5% in radial distance makes the pivot follow the actual mesh.
    scored = sorted((math.hypot(point.x, point.y), point) for point in points)
    count = max(5, min(32, int(len(scored) * 0.005)))
    anchor = sum((point for _, point in scored[:count]), Vector()) / count
    return anchor


def key_loop(root, phase, amplitude):
    root.rotation_mode = "XYZ"
    samples = ((1, 0.0), (7, 1.0), (13, 0.0), (19, -1.0), (25, 0.0))
    for frame, wave in samples:
        root.rotation_euler.x = math.sin(phase) * amplitude * wave
        root.rotation_euler.y = math.cos(phase) * amplitude * wave
        root.rotation_euler.z = math.sin(phase * 0.7) * amplitude * 0.20 * wave
        root.keyframe_insert(data_path="rotation_euler", frame=frame, group="YZ natural leaf sway")
    action = root.animation_data.action if root.animation_data else None
    if action:
        for curve in action.fcurves:
            for point in curve.keyframe_points:
                point.interpolation = "BEZIER"
            curve.modifiers.new("CYCLES")


def parent_preserve_world(obj, root):
    world = obj.matrix_world.copy()
    obj.parent = root
    obj.matrix_parent_inverse = root.matrix_world.inverted()
    obj.matrix_world = world
    bpy.context.view_layer.update()
    # The anchor must already be linked and updated before its inverse is used;
    # retaining the world matrix also preserves the source ground pivot scale.


def export(glb_path):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type not in {"CAMERA", "LIGHT"}:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_yup=True,
        export_animations=True,
    )


def main():
    args = parse_args()
    scene = bpy.context.scene
    mapping = []
    missing = []
    for index, (leaf_key, petiole_key) in enumerate(PETIOLE_BY_LEAF.items()):
        blade = bpy.data.objects.get(f"V3_Textured_{leaf_key}")
        vein = bpy.data.objects.get(f"V3_LeafMidrib_{leaf_key}")
        petiole = bpy.data.objects.get(f"V3_Petiole_{petiole_key}")
        if blade is None or vein is None or petiole is None:
            missing.append({"leaf": leaf_key, "blade": bool(blade), "vein": bool(vein), "petiole": bool(petiole)})
            continue
        root_name = f"V31_WindRoot_{leaf_key}"
        if bpy.data.objects.get(root_name):
            raise RuntimeError(f"Refusing to duplicate existing wind rig: {root_name}")
        anchor = base_anchor(blade)
        root = bpy.data.objects.new(root_name, None)
        root.empty_display_type = "SPHERE"
        root.empty_display_size = 0.06
        root.location = anchor
        root["component"] = leaf_key
        root["motionType"] = "small cyclic frond rotation at measured blade attachment"
        root["maxAmplitudeDegrees"] = 2.0 + (index % 3) * 0.25
        bpy.context.scene.collection.objects.link(root)
        bpy.context.view_layer.update()
        for member in (blade, vein, petiole):
            parent_preserve_world(member, root)
        phase = index * (2.0 * math.pi / len(PETIOLE_BY_LEAF))
        amplitude = math.radians(float(root["maxAmplitudeDegrees"]))
        key_loop(root, phase, amplitude)
        mapping.append({
            "root": root.name,
            "blade": blade.name,
            "vein": vein.name,
            "petiole": petiole.name,
            "anchorWorld": [round(v, 6) for v in anchor],
            "maxAmplitudeDegrees": round(math.degrees(amplitude), 3),
            "motionFrames": [1, 7, 13, 19, 25],
            "members": [blade.name, vein.name, petiole.name],
        })
    if missing:
        raise RuntimeError("Incomplete leaf groups: " + json.dumps(missing))
    if len(mapping) != 6:
        raise RuntimeError(f"Expected 6 independently keyed frond groups, got {len(mapping)}")
    scene.frame_start = 1
    scene.frame_end = 24
    scene.render.fps = 12
    scene.frame_set(1)
    scene["animationArchitecture"] = "six independently named frond roots; source-anchored; 24-frame cyclic wind loop"
    scene["animationReviewRequired"] = True
    args.output_blend.parent.mkdir(parents=True, exist_ok=True)
    args.output_glb.parent.mkdir(parents=True, exist_ok=True)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output_blend))
    export(args.output_glb)
    result = {
        "status": "BUILT_REVIEW_CANDIDATE",
        "blenderVersion": bpy.app.version_string,
        "cpuOnlySceneRender": scene.render.engine == "CYCLES" and scene.cycles.device == "CPU",
        "animationReviewRequired": True,
        "loopFrames": [1, 24],
        "keyFrames": [1, 7, 13, 19, 25],
        "fps": scene.render.fps,
        "frondGroups": mapping,
        "blend": str(args.output_blend.resolve()),
        "glb": str(args.output_glb.resolve()),
        "glbAnimationExportRequested": True,
        "visualApproval": "PENDING_OWNER_REVIEW",
    }
    args.report.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
