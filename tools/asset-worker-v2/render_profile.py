#!/usr/bin/env python3
"""Render one or more orthographic CPU turntable frames from a saved Blender master."""
from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector


PROFILES = {
    "preview": {"resolution": 512, "samples": 32, "denoise": False},
    "runtime-hd": {"resolution": 1024, "samples": 64, "denoise": True},
    "master-4k": {"resolution": 4096, "samples": 128, "denoise": True},
}


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile", choices=sorted(PROFILES), required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--angles", default="0")
    parser.add_argument("--threads", type=int, default=0, help="0 means Blender auto")
    parser.add_argument("--denoise", choices=("profile", "on", "off"), default="profile")
    parser.add_argument("--samples", type=int)
    parser.add_argument("--resolution", type=int)
    parser.add_argument("--result-json", type=Path)
    parser.add_argument(
        "--source-front-only",
        "--front-source-detail",
        dest="source_front_only",
        action="store_true",
        help="Use the curved unchanged source relief at 0 degrees, then pure volumetric geometry at other angles.",
    )
    return parser.parse_args(argv)


def camera_at(camera, angle_deg: float, elevation_deg: float = 25.0, distance: float = 9.0):
    target = Vector((0.0, 0.0, 1.47))
    azimuth = math.radians(angle_deg)
    elevation = math.radians(elevation_deg)
    camera.location = (
        target.x + math.sin(azimuth) * distance,
        target.y - math.cos(azimuth) * distance,
        target.z + math.tan(elevation) * distance,
    )
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()


def main():
    args = cli_args()
    profile = dict(PROFILES[args.profile])
    if args.samples is not None:
        profile["samples"] = args.samples
    if args.resolution is not None:
        profile["resolution"] = args.resolution
    if args.denoise == "on":
        profile["denoise"] = True
    elif args.denoise == "off":
        profile["denoise"] = False

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = int(profile["samples"])
    scene.cycles.use_denoising = bool(profile["denoise"])
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.render.threads_mode = "AUTO" if args.threads <= 0 else "FIXED"
    if args.threads > 0:
        scene.render.threads = args.threads
    scene.render.resolution_x = int(profile["resolution"])
    scene.render.resolution_y = int(profile["resolution"])
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    camera = scene.camera
    if camera is None:
        raise RuntimeError("Saved master has no camera")
    output_dir = args.output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    angles = [int(value.strip()) % 360 for value in args.angles.split(",") if value.strip()]
    rows = []
    for angle in angles:
        front_hidden = []
        if args.source_front_only:
            collection_names = (
                ("01_Pseudostem_And_Petioles", "02_Leaves", "03_Fruit_And_Blossom")
                if angle == 0
                else ("00_Source_Texture_Relief",)
            )
            for collection_name in collection_names:
                collection = bpy.data.collections.get(collection_name)
                if collection is not None:
                    for obj in collection.objects:
                        front_hidden.append((obj, obj.hide_render))
                        obj.hide_render = True
        camera_at(camera, angle)
        output = output_dir / f"banana-tree-v2-angle-{angle:03d}.png"
        scene.render.filepath = str(output)
        started = time.perf_counter()
        bpy.ops.render.render(write_still=True)
        elapsed = time.perf_counter() - started
        for obj, prior_state in front_hidden:
            obj.hide_render = prior_state
        rows.append(
            {
                "angleDeg": angle,
                "path": output.name,
                "seconds": round(elapsed, 4),
                "resolution": [scene.render.resolution_x, scene.render.resolution_y],
                "samples": scene.cycles.samples,
                "denoise": scene.cycles.use_denoising,
                "sourceDetailOnly": bool(args.source_front_only and angle == 0),
                "volumetricOnly": bool(args.source_front_only and angle != 0),
                "device": scene.cycles.device,
                "threadsMode": scene.render.threads_mode,
                "threads": scene.render.threads if scene.render.threads_mode == "FIXED" else "auto",
            }
        )
        print(f"RENDER {angle:03d} {elapsed:.4f}s {output}")
    result = {
        "profile": args.profile,
        "resolution": [scene.render.resolution_x, scene.render.resolution_y],
        "samples": scene.cycles.samples,
        "denoise": scene.cycles.use_denoising,
        "device": scene.cycles.device,
        "cameraProjection": camera.data.type,
        "cameraElevationDeg": 25,
        "renderCount": len(rows),
        "renders": rows,
        "totalRenderSeconds": round(sum(row["seconds"] for row in rows), 4),
        "blenderVersion": bpy.app.version_string,
    }
    result_path = args.result_json.resolve() if args.result_json else output_dir / "profile-run.json"
    result_path.parent.mkdir(parents=True, exist_ok=True)
    result_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"PROFILE_RESULT {result_path}")


if __name__ == "__main__":
    main()
