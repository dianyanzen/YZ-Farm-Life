#!/usr/bin/env python3
"""Render candidate .blend files through one CPU camera/light rig for fair comparison."""
from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidate", required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--angles", default="0,45,90,135,180,225,270,315")
    parser.add_argument("--threads", type=int, default=8)
    parser.add_argument("--resolution", type=int, default=512)
    parser.add_argument("--samples", type=int, default=32)
    parser.add_argument("--result-json", type=Path, required=True)
    return parser.parse_args(argv)


def camera_at(camera, angle):
    target = Vector((0.0, 0.0, 1.48))
    radians = math.radians(angle)
    distance = 9.0
    elevation = math.radians(25.0)
    camera.location = (math.sin(radians)*distance, -math.cos(radians)*distance,
                       target.z + math.tan(elevation)*distance)
    camera.rotation_euler = (target-camera.location).to_track_quat("-Z", "Y").to_euler()


def fixed_rig(scene):
    for obj in list(bpy.data.objects):
        if obj.type in {"CAMERA", "LIGHT"}:
            bpy.data.objects.remove(obj, do_unlink=True)
    camera_data = bpy.data.cameras.new("Comparison_Orthographic_25deg")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 3.84
    camera = bpy.data.objects.new("Comparison_Orthographic_25deg", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    for name, location, power, size, color in [
        ("QA_Key", (-3.6, -4.5, 6.5), 550, 4.0, (1.0, 0.82, 0.58)),
        ("QA_Fill", (3.8, -3.0, 4.0), 260, 3.5, (0.78, 0.92, 0.58)),
        ("QA_Rim", (0.0, 3.0, 5.0), 380, 3.0, (1.0, 0.74, 0.40)),
    ]:
        data = bpy.data.lights.new(name, "AREA")
        data.energy = power
        data.shape = "DISK"
        data.size = size
        data.color = color
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (Vector((0.0, 0.0, 1.4))-obj.location).to_track_quat("-Z", "Y").to_euler()
    if scene.world is None:
        scene.world = bpy.data.worlds.new("Comparison_World")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.14, 0.17, 0.11, 1.0)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.22
    return camera


def main():
    args = cli_args()
    if bpy.app.version[:2] != (4, 5):
        raise RuntimeError(f"Expected Blender 4.5, got {bpy.app.version_string}")
    scene = bpy.context.scene
    camera = fixed_rig(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = args.threads
    scene.render.resolution_x = args.resolution
    scene.render.resolution_y = args.resolution
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    out = args.output_dir.resolve()
    out.mkdir(parents=True, exist_ok=True)
    angles = [int(value.strip()) % 360 for value in args.angles.split(",") if value.strip()]
    rows = []
    for angle in angles:
        camera_at(camera, angle)
        path = out / f"{args.candidate}-angle-{angle:03d}.png"
        scene.render.filepath = str(path)
        started = time.perf_counter()
        bpy.ops.render.render(write_still=True)
        rows.append({"angleDeg": angle, "path": str(path), "seconds": round(time.perf_counter()-started, 4)})
    report = {"candidate": args.candidate, "blenderVersion": bpy.app.version_string,
              "cpuOnly": scene.cycles.device == "CPU", "engine": scene.render.engine,
              "resolution": [args.resolution, args.resolution], "samples": args.samples,
              "denoise": False, "threads": args.threads,
              "camera": {"projection": "ORTHO", "orthoScale": 3.84, "elevationDeg": 25.0, "target": [0, 0, 1.48]},
              "lighting": "fixed three-area-light YZ QA rig; fixed world strength 0.22",
              "angles": rows, "totalRenderSeconds": round(sum(row["seconds"] for row in rows), 4)}
    args.result_json.parent.mkdir(parents=True, exist_ok=True)
    args.result_json.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    main()
