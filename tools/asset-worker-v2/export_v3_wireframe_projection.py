#!/usr/bin/env python3
"""Export camera-projected evaluated mesh edges for visual topology evidence."""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--angles", default="0,90")
    parser.add_argument("--resolution", type=int, default=768)
    return parser.parse_args(argv)


def camera_at(camera, angle):
    target = Vector((0.0, 0.0, 1.48))
    radians = math.radians(angle)
    distance = 9.0
    elevation = math.radians(25.0)
    camera.location = (math.sin(radians)*distance, -math.cos(radians)*distance,
                       target.z+math.tan(elevation)*distance)
    camera.rotation_euler = (target-camera.location).to_track_quat("-Z", "Y").to_euler()


def category(name):
    lower = name.lower()
    if "leaf" in lower or "vein" in lower:
        return "leaf"
    if "fruit" in lower or "blossom" in lower:
        return "fruit"
    if "trunk" in lower or "stem" in lower or "sheath" in lower:
        return "trunk"
    return "other"


def main():
    args = cli_args()
    if bpy.app.version[:2] != (4, 5):
        raise RuntimeError(f"Expected Blender 4.5, got {bpy.app.version_string}")
    scene = bpy.context.scene
    if not scene.camera:
        raise RuntimeError("Blend scene has no camera")
    scene.render.resolution_x = args.resolution
    scene.render.resolution_y = args.resolution
    scene.render.resolution_percentage = 100
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rows = []
    for angle in [int(value.strip()) % 360 for value in args.angles.split(",") if value.strip()]:
        camera_at(scene.camera, angle)
        bpy.context.view_layer.update()
        edges = []
        visible_objects = 0
        for obj in bpy.data.objects:
            if obj.type not in {"MESH", "CURVE"}:
                continue
            evaluated = obj.evaluated_get(depsgraph)
            mesh = evaluated.to_mesh()
            if mesh is None or not mesh.vertices or not mesh.edges:
                if mesh:
                    evaluated.to_mesh_clear()
                continue
            matrix = evaluated.matrix_world
            projected = []
            for vertex in mesh.vertices:
                point = world_to_camera_view(scene, scene.camera, matrix @ vertex.co)
                projected.append((point.x*args.resolution, (1.0-point.y)*args.resolution, point.z))
            color_category = category(obj.name)
            added = 0
            for edge in mesh.edges:
                a, b = projected[edge.vertices[0]], projected[edge.vertices[1]]
                if a[2] <= 0 or b[2] <= 0:
                    continue
                if not (-args.resolution*0.5 <= a[0] <= args.resolution*1.5 and -args.resolution*0.5 <= a[1] <= args.resolution*1.5 and
                        -args.resolution*0.5 <= b[0] <= args.resolution*1.5 and -args.resolution*0.5 <= b[1] <= args.resolution*1.5):
                    continue
                edges.append([round(a[0], 2), round(a[1], 2), round(b[0], 2), round(b[1], 2), color_category])
                added += 1
            if added:
                visible_objects += 1
            evaluated.to_mesh_clear()
        rows.append({"angleDeg": angle, "edges": edges, "visibleObjects": visible_objects, "edgeSegments": len(edges)})
    report = {"blenderVersion": bpy.app.version_string, "resolution": [args.resolution, args.resolution],
              "camera": {"projection": "ORTHO", "orthoScale": scene.camera.data.ortho_scale, "elevationDeg": 25},
              "views": rows}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, separators=(",", ":")), encoding="utf-8")
    print(json.dumps({"blenderVersion": report["blenderVersion"], "views": [{"angleDeg": row["angleDeg"], "visibleObjects": row["visibleObjects"], "edgeSegments": row["edgeSegments"]} for row in rows]}, indent=2), flush=True)


if __name__ == "__main__":
    main()
