#!/usr/bin/env python3
"""Create source/V2/pre-skill/skilled image evidence in a common angle grid."""
from __future__ import annotations

import argparse
import math
from pathlib import Path

from PIL import Image, ImageDraw


ANGLES = (0, 45, 90, 135, 180, 225, 270, 315)


def fit_alpha(image: Image.Image, box: tuple[int, int], scale_to_height: int | None = None) -> Image.Image:
    image = image.convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    if bbox is None:
        return Image.new("RGBA", box, (0, 0, 0, 0))
    cut = image.crop(bbox)
    target_h = min(box[1], scale_to_height or box[1])
    factor = min(target_h/cut.height, box[0]/cut.width)
    size = (max(1, round(cut.width*factor)), max(1, round(cut.height*factor)))
    cut = cut.resize(size, Image.Resampling.LANCZOS)
    fitted = Image.new("RGBA", box, (0, 0, 0, 0))
    fitted.alpha_composite(cut, ((box[0]-size[0])//2, (box[1]-size[1])//2))
    return fitted


def preserve_render_frame(image: Image.Image, box: tuple[int, int]) -> Image.Image:
    """Resize the full transparent camera frame without normalizing alpha bounds."""
    image = image.convert("RGBA")
    image.thumbnail(box, Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", box, (0, 0, 0, 0))
    frame.alpha_composite(image, ((box[0]-image.width)//2, (box[1]-image.height)//2))
    return frame


def place_source_at_review_scale(image: Image.Image, box: tuple[int, int]) -> Image.Image:
    """Show the static source at the same camera-frame scale as a 3-unit asset."""
    image = image.convert("RGBA")
    pixels_per_world_unit = box[1] / 3.84
    pixels_per_source_pixel = pixels_per_world_unit * 3.0 / 1186.0
    size = (round(image.width*pixels_per_source_pixel), round(image.height*pixels_per_source_pixel))
    image = image.resize(size, Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", box, (0, 0, 0, 0))
    camera_elevation = math.radians(25.0)
    projected_ground_y = round(box[1] * (0.5 + 1.48*math.cos(camera_elevation)/3.84))
    source_base_y = round(1186.0*pixels_per_source_pixel)
    top = max(0, min(box[1]-image.height, projected_ground_y-source_base_y))
    frame.alpha_composite(image, ((box[0]-image.width)//2, top))
    return frame


def checker(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, cell: int = 12):
    for yy in range(y, y+h, cell):
        for xx in range(x, x+w, cell):
            if ((xx-x)//cell + (yy-y)//cell) % 2:
                draw.rectangle((xx, yy, min(xx+cell-1, x+w-1), min(yy+cell-1, y+h-1)), fill=(217, 215, 207))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--comparison-root", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--cell", type=int, default=208)
    args = parser.parse_args()
    w, h = args.cell, args.cell+30
    row_names = ("Original master PNG", "Asset Worker V2", "V3 baseline before skills", "V3 with project skills")
    label_w = 236
    sheet = Image.new("RGB", (label_w+len(ANGLES)*w, len(row_names)*h+48), (239, 235, 222))
    draw = ImageDraw.Draw(sheet)
    draw.text((12, 12), "Same 25° ortho camera, light rig and full render frame for 3D candidates; source PNG shown at 3-unit equivalent scale.", fill=(37, 43, 34))
    source = Image.open(args.source).convert("RGBA")
    for row, name in enumerate(row_names):
        top = 48 + row*h
        for col, angle in enumerate(ANGLES):
            x = label_w+col*w
            tile = Image.new("RGB", (w, h), (242, 240, 231))
            tile_draw = ImageDraw.Draw(tile)
            checker(tile_draw, 4, 3, w-8, h-34)
            if row == 0:
                if col == 0:
                    image = place_source_at_review_scale(source, (w-20, h-48))
                else:
                    image = None
            else:
                candidate = ("v2", "v3-pre-skill", "v3-skilled")[row-1]
                path = args.comparison_root/candidate/f"{candidate}-angle-{angle:03d}.png"
                image = preserve_render_frame(Image.open(path), (w-20, h-48))
            if image is not None:
                tile.paste(image, ((w-image.width)//2, 3+(h-34-image.height)//2), image)
            draw_tile = ImageDraw.Draw(tile)
            draw_tile.text((8, h-25), f"{angle:03d}°", fill=(22, 24, 20))
            sheet.paste(tile, (x, top))
        draw.text((12, top+8), name, fill=(32, 43, 30))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.output)
    print(f"rows={len(row_names)} angles={len(ANGLES)} size={sheet.width}x{sheet.height} output={args.output.resolve()}")


if __name__ == "__main__":
    main()
