#!/usr/bin/env python3
"""Render a texture-backed UV contact sheet from Blender-exported polygon data."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--cell", type=int, default=224)
    parser.add_argument("--columns", type=int, default=5)
    args = parser.parse_args()
    report = json.loads(args.input.read_text(encoding="utf-8"))
    items = [row for row in report["objects"] if row["uvLayer"] and row["uvPolygons"]]
    pad, label_h = 8, 44
    rows = (len(items)+args.columns-1)//args.columns
    sheet = Image.new("RGB", (args.columns*args.cell, rows*(args.cell+label_h)), (239, 236, 224))
    draw = ImageDraw.Draw(sheet)
    for index, row in enumerate(items):
        col, line = index%args.columns, index//args.columns
        left, top = col*args.cell+pad, line*(args.cell+label_h)+pad
        size = args.cell-pad*2
        tex = next((Image.open(Path(info["path"])).convert("RGBA") for info in row["textureImages"] if Path(info["path"]).is_file()), None)
        if tex is None:
            tile = Image.new("RGBA", (size, size), (248, 247, 240, 255))
        else:
            tex.thumbnail((size, size), Image.Resampling.LANCZOS)
            tile = Image.new("RGBA", (size, size), (248, 247, 240, 255))
            tile.alpha_composite(tex, ((size-tex.width)//2, (size-tex.height)//2))
        uv_draw = ImageDraw.Draw(tile)
        uv_draw.rectangle((0, 0, size-1, size-1), outline=(70, 78, 68, 255), width=1)
        for polygon in row["uvPolygons"]:
            points = [(round(u*(size-1)), round((1-v)*(size-1))) for u, v in polygon]
            if len(points) >= 2:
                uv_draw.line(points+[points[0]], fill=(250, 48, 36, 230), width=1)
        sheet.paste(tile.convert("RGB"), (left, top))
        name = row["name"][:32]
        draw.text((left, top+size+3), name, fill=(34, 39, 31))
        draw.text((left, top+size+19), f"faces {row['faces']} · UV OOB {row['uvOutOfBoundsLoopCount']}", fill=(77, 67, 48))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.output)
    print(f"uvMeshes={len(items)} columns={args.columns} output={args.output.resolve()}")


if __name__ == "__main__":
    main()
