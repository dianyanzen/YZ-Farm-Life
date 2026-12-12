#!/usr/bin/env python3
"""Rasterize projected Blender topology edges as labeled QA evidence."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


COLORS = {"leaf": (49, 142, 59, 255), "fruit": (202, 139, 25, 255), "trunk": (118, 75, 42, 255), "other": (67, 79, 67, 255)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    report = json.loads(args.input.read_text(encoding="utf-8"))
    width, height = report["resolution"]
    panel_height = height+50
    canvas = Image.new("RGB", (width*len(report["views"]), panel_height), (246, 244, 235))
    for index, view in enumerate(report["views"]):
        image = Image.new("RGBA", (width, height), (252, 251, 246, 255))
        draw = ImageDraw.Draw(image)
        for x in range(0, width, 32):
            draw.line((x, 0, x, height), fill=(231, 230, 224, 255), width=1)
        for y in range(0, height, 32):
            draw.line((0, y, width, y), fill=(231, 230, 224, 255), width=1)
        for x0, y0, x1, y1, category in view["edges"]:
            draw.line((x0, y0, x1, y1), fill=COLORS.get(category, COLORS["other"]), width=1)
        canvas.paste(image.convert("RGB"), (index*width, 0))
        label = ImageDraw.Draw(canvas)
        label.text((index*width+14, height+13), f"{view['angleDeg']:03d} deg | objects {view['visibleObjects']} | edge segments {view['edgeSegments']}", fill=(43, 48, 41))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(args.output)
    print(f"views={len(report['views'])} output={args.output.resolve()}")


if __name__ == "__main__":
    main()
