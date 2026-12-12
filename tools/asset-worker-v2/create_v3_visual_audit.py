#!/usr/bin/env python3
"""Build annotated V2 evidence sheets without modifying any source/reference PNG."""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[2]
ASSET_DIR = ROOT / "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree"
V2_IMAGES = ASSET_DIR / "renders/runtime-hd"
SOURCE = ROOT / "game-assets/masters/psl02/candidates/banana-01.png"
V2_GOLDEN = ROOT.parent / "YZ-Visual-Master-Reference-V2/PSL-02-Visual-Master-Reference-V2.png"
V1_REVISED = ROOT.parent / "YZ-Visual-Master-Reference-V1/PSL-02-Visual-Master-Reference-V1-revisi.png"
OUT = ASSET_DIR.parent / "banana-tree-v3/qa/v2-audit"
ANGLES = (0, 45, 90, 135, 180, 225, 270, 315)
BACKGROUND = (22, 31, 25)


def font(size: int):
    try:
        return ImageFont.truetype("arial.ttf", size)
    except OSError:
        return ImageFont.load_default()


def fit(image: Image.Image, size: tuple[int, int]):
    image = image.convert("RGBA")
    image.thumbnail(size, Image.Resampling.LANCZOS)
    return image


def contact_sheet(profile: dict, report: dict) -> Path:
    tile_w, tile_h, header_h, gap = 420, 420, 50, 18
    canvas = Image.new("RGB", (4 * tile_w + 5 * gap, 2 * (tile_h + header_h) + 3 * gap), BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    headline = font(21)
    caption = font(15)
    reviewer_notes = {
        0: "whole-tree curved relief",
        45: "volume surfaces; source texture hidden",
        90: "narrow edge-on leaf fan",
        135: "broad smooth leaf slabs",
        180: "untextured back; leaf slabs",
        225: "rear-quarter, repeated leaf shapes",
        270: "narrow edge-on leaf fan",
        315: "plain procedural leaf sides",
    }
    for index, angle in enumerate(ANGLES):
        row, col = divmod(index, 4)
        x = gap + col * (tile_w + gap)
        y = gap + row * (tile_h + header_h + gap)
        view = report["views"][str(angle)]
        render_meta = next(item for item in profile["renders"] if item["angleDeg"] == angle)
        width_pct = (view["alphaBBoxThreshold8"][2] - view["alphaBBoxThreshold8"][0]) / view["size"][0] * 100
        label = "MASTER RELIEF" if render_meta["sourceDetailOnly"] else "VOLUME ONLY"
        draw.text((x + 2, y), f"{angle:03d}°  ·  {label}", font=headline, fill=(255, 232, 182))
        draw.text((x + 2, y + 26), f"Measured bbox width: {width_pct:.1f}% of canvas", font=caption, fill=(219, 200, 160))
        draw.text((x + 2, y + 42), f"Visual review: {reviewer_notes[angle]}", font=caption, fill=(236, 172, 124))
        path = V2_IMAGES / f"banana-tree-v2-angle-{angle:03d}.png"
        image = fit(Image.open(path), (tile_w, tile_h))
        tile = Image.new("RGBA", (tile_w, tile_h), (42, 54, 44, 255))
        checker = Image.new("RGBA", (tile_w, tile_h), (42, 54, 44, 255))
        pattern = ImageDraw.Draw(checker)
        cell = 20
        for cy in range(0, tile_h, cell):
            for cx in range(0, tile_w, cell):
                if (cx // cell + cy // cell) % 2:
                    pattern.rectangle((cx, cy, cx + cell - 1, cy + cell - 1), fill=(53, 66, 55, 255))
        checker.alpha_composite(image, ((tile_w - image.width) // 2, (tile_h - image.height) // 2))
        canvas.paste(checker.convert("RGB"), (x, y + header_h))
    output = OUT / "v2-turntable-annotated.png"
    output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(output, optimize=True)
    return output


def source_grid() -> Path:
    with Image.open(SOURCE) as original:
        original = original.convert("RGBA")
    scale = 0.62
    grid = original.resize((round(original.width * scale), round(original.height * scale)), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(grid, "RGBA")
    label_font = font(15)
    for x in range(0, original.width + 1, 100):
        sx = round(x * scale)
        draw.line((sx, 0, sx, grid.height), fill=(255, 238, 166, 112), width=1)
        draw.text((sx + 2, 2), str(x), font=label_font, fill=(255, 245, 211, 230), stroke_width=1, stroke_fill=(35, 34, 20, 200))
    for y in range(0, original.height + 1, 100):
        sy = round(y * scale)
        draw.line((0, sy, grid.width, sy), fill=(255, 238, 166, 112), width=1)
        draw.text((2, sy + 2), str(y), font=label_font, fill=(255, 245, 211, 230), stroke_width=1, stroke_fill=(35, 34, 20, 200))
    output = OUT / "source-coordinate-grid.png"
    output.parent.mkdir(parents=True, exist_ok=True)
    grid.save(output, optimize=True)
    return output


def source_detail_crop() -> Path:
    with Image.open(SOURCE) as original:
        crop = original.crop((270, 190, 1040, 900))
    crop = crop.resize((1155, 1065), Image.Resampling.LANCZOS)
    output = OUT / "source-leaf-and-fruit-detail.png"
    output.parent.mkdir(parents=True, exist_ok=True)
    crop.save(output, optimize=True)
    return output


def reference_sheet() -> Path:
    panels = [
        ("Source master banana-01", SOURCE),
        ("Golden V1 revised composition", V1_REVISED),
        ("Golden Visual Reference V2", V2_GOLDEN),
    ]
    panel_w, panel_h, title_h, gap = 560, 350, 42, 18
    canvas = Image.new("RGB", (3 * panel_w + 4 * gap, panel_h + title_h + 2 * gap), BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    for index, (title, path) in enumerate(panels):
        x = gap + index * (panel_w + gap)
        draw.text((x + 3, gap), title, font=font(19), fill=(255, 232, 182))
        with Image.open(path) as opened:
            image = fit(opened, (panel_w, panel_h))
        card = Image.new("RGBA", (panel_w, panel_h), (40, 51, 42, 255))
        card.alpha_composite(image, ((panel_w - image.width) // 2, (panel_h - image.height) // 2))
        canvas.paste(card.convert("RGB"), (x, gap + title_h))
    output = OUT / "source-and-golden-references.png"
    output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(output, optimize=True)
    return output


def main() -> None:
    profile = json.loads((V2_IMAGES / "profile-run.json").read_text(encoding="utf-8"))
    report = json.loads((ASSET_DIR / "qa/visual-comparison-report.json").read_text(encoding="utf-8"))
    outputs = [contact_sheet(profile, report), source_grid(), source_detail_crop(), reference_sheet()]
    result = {
        "schemaVersion": 1,
        "inputImagesUnmodified": True,
        "evidence": [str(path.relative_to(ASSET_DIR.parent)).replace("\\", "/") for path in outputs],
        "measurementSource": "V2 runtime profile-run.json and visual-comparison-report.json",
        "assessmentType": "Measured flags and alpha bounds are machine recorded; foliage/identity captions are subjective reviewer observations.",
    }
    (OUT / "v2-visual-audit.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
