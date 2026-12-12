#!/usr/bin/env python3
"""Rasterize projected Blender mesh edges as per-angle Tester wireframe previews."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


COLORS = {"leaf": (49, 142, 59), "fruit": (202, 139, 25), "trunk": (118, 75, 42), "other": (67, 79, 67)}


def image_for(view, size):
    image = Image.new("RGB", (size, size), (250, 249, 242))
    draw = ImageDraw.Draw(image)
    for x in range(0, size, 32):
        draw.line((x, 0, x, size), fill=(231, 230, 224), width=1)
    for y in range(0, size, 32):
        draw.line((0, y, size, y), fill=(231, 230, 224), width=1)
    for x0, y0, x1, y1, category in view["edges"]:
        draw.line((x0, y0, x1, y1), fill=COLORS.get(category, COLORS["other"]), width=1)
    return image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", type=Path, required=True)
    ap.add_argument("--output-dir", type=Path, required=True)
    ap.add_argument("--prefix", default="banana-tree-v3-1-wireframe")
    ap.add_argument("--columns", type=int, default=4)
    args = ap.parse_args()
    report = json.loads(args.input.read_text(encoding="utf-8"))
    width, height = report["resolution"]
    if width != height:
        raise ValueError("Wireframe preview currently expects square projections")
    args.output_dir.mkdir(parents=True, exist_ok=True)
    tile_h = height + 34
    rows = (len(report["views"]) + args.columns - 1) // args.columns
    sheet = Image.new("RGB", (args.columns * width, rows * tile_h), (246, 244, 235))
    manifest = {"sourceProjection": str(args.input.resolve()), "camera": report["camera"], "views": []}
    for index, view in enumerate(report["views"]):
        angle = int(view["angleDeg"])
        name = f"{args.prefix}-angle-{angle:03d}.png"
        path = args.output_dir / name
        image = image_for(view, width)
        image.save(path)
        x = (index % args.columns) * width
        y = (index // args.columns) * tile_h
        sheet.paste(image, (x, y))
        ImageDraw.Draw(sheet).text((x + 8, y + height + 10), f"{angle:03d}° · {view['visibleObjects']} objects · {view['edgeSegments']:,} edges", fill=(43, 48, 41))
        manifest["views"].append({"angleDeg": angle, "image": name, "visibleObjects": view["visibleObjects"], "edgeSegments": view["edgeSegments"]})
    sheet_path = args.output_dir / f"{args.prefix}-contact.png"
    sheet.save(sheet_path)
    manifest["contactSheet"] = sheet_path.name
    (args.output_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({"views": len(manifest["views"]), "contactSheet": str(sheet_path.resolve())}, indent=2))


if __name__ == "__main__":
    main()
