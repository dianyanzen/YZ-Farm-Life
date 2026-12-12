#!/usr/bin/env python3
"""Make a fixed-canvas before/after sheet for a V3.1 geometry pass."""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size: int):
    for name in ("arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def checker(size: int) -> Image.Image:
    image = Image.new("RGB", (size, size), (239, 239, 239))
    draw = ImageDraw.Draw(image)
    tile = 24
    for y in range(0, size, tile):
        for x in range(0, size, tile):
            if (x // tile + y // tile) % 2:
                draw.rectangle((x, y, x + tile - 1, y + tile - 1), fill=(210, 210, 210))
    return image


def composite(path: Path, size: int) -> Image.Image:
    source = Image.open(path).convert("RGBA")
    if source.size != (size, size):
        source.thumbnail((size, size), Image.Resampling.LANCZOS)
    canvas = checker(size).convert("RGBA")
    canvas.alpha_composite(source, ((size - source.width) // 2, (size - source.height) // 2))
    return canvas.convert("RGB")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--before-dir", type=Path, required=True)
    parser.add_argument("--after-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--angles", default="0,45,90,135,180,225,270,315")
    parser.add_argument("--cell", type=int, default=512)
    parser.add_argument("--before-label", default="V3 baseline")
    parser.add_argument("--after-label", default="V3.1 candidate")
    parser.add_argument("--before-prefix", default="banana-tree-v3-angle-")
    parser.add_argument("--after-prefix", default="banana-tree-v3-angle-")
    args = parser.parse_args()
    angles = [int(value) for value in args.angles.split(",")]
    gap, header, label_h = 8, 36, 32
    width = len(angles) * args.cell + (len(angles) + 1) * gap
    height = 2 * (header + args.cell + label_h + gap) + gap
    sheet = Image.new("RGB", (width, height), (246, 243, 232))
    draw = ImageDraw.Draw(sheet)
    title_font = font(20)
    label_font = font(15)
    draw.text((gap, gap), args.before_label, fill=(30, 35, 29), font=title_font)
    draw.text((gap, header + args.cell + label_h + 2 * gap), args.after_label, fill=(30, 35, 29), font=title_font)
    for row, (folder, prefix) in enumerate(((args.before_dir, args.before_prefix), (args.after_dir, args.after_prefix))):
        y = gap + row * (header + args.cell + label_h + gap) + header
        for col, angle in enumerate(angles):
            suffix = f"{angle:03d}"
            path = folder / f"{prefix}{suffix}.png"
            if not path.is_file():
                raise FileNotFoundError(path)
            x = gap + col * (args.cell + gap)
            sheet.paste(composite(path, args.cell), (x, y))
            draw.text((x + 5, y + args.cell + 4), f"{angle:03d}°", fill=(35, 38, 30), font=label_font)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.output)
    print(f"angles={len(angles)} output={args.output}")


if __name__ == "__main__":
    main()
