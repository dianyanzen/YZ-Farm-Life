#!/usr/bin/env python3
"""Export per-mesh UV polygons and linked source images from a Banana V3 blend."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import bpy


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--texture-dir", type=Path)
    return parser.parse_args(argv)


def main():
    args = cli_args()
    if bpy.app.version[:2] != (4, 5):
        raise RuntimeError(f"Expected Blender 4.5, got {bpy.app.version_string}")
    rows = []
    texture_dir = (args.texture_dir or (args.output.parent / "uv-textures")).resolve()
    texture_dir.mkdir(parents=True, exist_ok=True)

    def image_path(image):
        source_path = Path(bpy.path.abspath(image.filepath))
        if source_path.is_file():
            return str(source_path)
        filename = Path(image.filepath).name or image.name
        filename = re.sub(r"[^A-Za-z0-9_.-]+", "_", filename)
        if Path(filename).suffix.lower() not in {".png", ".jpg", ".jpeg", ".tif", ".tiff"}:
            filename = f"{Path(filename).stem}.png"
        exported = texture_dir / filename
        packed = image.packed_file
        if packed:
            data = bytes(packed.data)
            if data.startswith(b"\x89PNG\r\n\x1a\n"):
                exported.write_bytes(data)
            else:
                old_path, old_format = image.filepath_raw, image.file_format
                try:
                    image.file_format = "PNG"
                    image.filepath_raw = str(exported)
                    image.save()
                finally:
                    image.filepath_raw, image.file_format = old_path, old_format
        elif image.has_data:
            old_path, old_format = image.filepath_raw, image.file_format
            try:
                image.file_format = "PNG"
                image.filepath_raw = str(exported)
                image.save()
            finally:
                image.filepath_raw, image.file_format = old_path, old_format
        return str(exported) if exported.is_file() else str(source_path)

    for obj in sorted(bpy.data.objects, key=lambda item: item.name):
        if obj.type != "MESH":
            continue
        mesh = obj.data
        layer = mesh.uv_layers.active
        texture_rows = []
        for material in mesh.materials:
            if not material or not material.use_nodes:
                continue
            for node in material.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image:
                    image = node.image
                    texture_rows.append({"material": material.name, "image": image.name,
                                         "path": image_path(image), "dimensions": list(image.size),
                                         "packed": bool(image.packed_file)})
        polygons = []
        if layer:
            for poly in mesh.polygons:
                coords = [[round(float(layer.data[loop_index].uv.x), 7), round(float(layer.data[loop_index].uv.y), 7)] for loop_index in poly.loop_indices]
                polygons.append(coords)
        flat = [uv for polygon in polygons for uv in polygon]
        if flat:
            bounds = [min(uv[0] for uv in flat), min(uv[1] for uv in flat), max(uv[0] for uv in flat), max(uv[1] for uv in flat)]
            out_of_bounds = sum(1 for u, v in flat if u < -1e-6 or u > 1.000001 or v < -1e-6 or v > 1.000001)
        else:
            bounds = None
            out_of_bounds = 0
        rows.append({"name": obj.name, "component": obj.get("component", "unlabeled"),
                     "vertices": len(mesh.vertices), "faces": len(mesh.polygons),
                     "uvLayer": layer.name if layer else None, "uvBounds": bounds,
                     "uvLoopCount": len(flat), "uvOutOfBoundsLoopCount": out_of_bounds,
                     "textureImages": texture_rows, "uvPolygons": polygons})
    report = {"blenderVersion": bpy.app.version_string, "meshObjects": len(rows),
              "meshesWithUV": sum(row["uvLayer"] is not None for row in rows),
              "uvOutOfBoundsLoopCount": sum(row["uvOutOfBoundsLoopCount"] for row in rows), "objects": rows}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, separators=(",", ":")), encoding="utf-8")
    print(json.dumps({k: report[k] for k in ("blenderVersion", "meshObjects", "meshesWithUV", "uvOutOfBoundsLoopCount")}, indent=2), flush=True)


if __name__ == "__main__":
    main()
