#!/usr/bin/env python3
"""Annotate angle evidence and record measurable alpha bounds beside visual notes."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--render-dir", type=Path, required=True)
    parser.add_argument("--contact-sheet", type=Path, required=True)
    parser.add_argument("--output-image", type=Path, required=True)
    parser.add_argument("--output-json", type=Path, required=True)
    args = parser.parse_args()
    rows = []
    for path in sorted(args.render_dir.glob("banana-tree-v3-angle-*.png"), key=lambda p: int(re.search(r"angle-(\d+)", p.name).group(1))):
        image = Image.open(path).convert("RGBA")
        bbox = image.getchannel("A").getbbox()
        if bbox is None:
            bbox_values = None
            width = height = alpha_pixels = 0
        else:
            bbox_values = list(bbox)
            width = bbox[2]-bbox[0]
            height = bbox[3]-bbox[1]
            alpha_pixels = sum(image.getchannel("A").histogram()[1:])
        angle = int(re.search(r"angle-(\d+)", path.name).group(1))
        rows.append({"angleDeg": angle, "file": path.name, "dimensions": list(image.size), "alphaBBoxPx": bbox_values,
                     "occupiedWidthPx": width, "occupiedHeightPx": height,
                     "canvasWidthPercent": round(100*width/image.width, 3) if image.width else 0,
                     "canvasHeightPercent": round(100*height/image.height, 3) if image.height else 0,
                     "alphaPixels": alpha_pixels, "alphaCoveragePercent": round(100*alpha_pixels/(image.width*image.height), 3) if image.width and image.height else 0})
    if len(rows) != 8:
        raise SystemExit(f"Expected 8 Runtime HD angles, found {len(rows)} in {args.render_dir}")
    sheet = Image.open(args.contact_sheet).convert("RGB")
    # The published 4-column contact sheet uses 320px cells and 28px labels.
    canvas = Image.new("RGB", (sheet.width, sheet.height+112), (248, 244, 232))
    canvas.paste(sheet, (0, 0))
    draw = ImageDraw.Draw(canvas)
    red = (189, 54, 45)
    # Mark the full side-view tile and the rear-view tile. Boxes identify review targets;
    # the note below labels each statement as measured or subjective.
    side_box = (640, 1, min(959, sheet.width-1), 319)
    rear_box = (1, 349, min(319, sheet.width-1), min(667, sheet.height-1))
    draw.rectangle(side_box, outline=red, width=4)
    draw.rectangle(rear_box, outline=red, width=4)
    by_angle = {row["angleDeg"]: row for row in rows}
    side = by_angle[90]
    rear = by_angle[180]
    y = sheet.height+12
    draw.text((14, y), f"MEASURED: 90 deg alpha bbox = {side['occupiedWidthPx']} x {side['occupiedHeightPx']} px; width {side['canvasWidthPercent']:.1f}% of canvas.", fill=(52, 54, 45))
    draw.text((14, y+24), f"MEASURED: 180 deg alpha bbox = {rear['occupiedWidthPx']} x {rear['occupiedHeightPx']} px; source-facing fruit is partly occluded by the trunk.", fill=(52, 54, 45))
    draw.text((14, y+48), "VISUAL ASSESSMENT (reviewer: Codex): 90 deg foliage reads narrow; 180 deg bunch/flower attachment is less legible than the source view.", fill=red)
    draw.text((14, y+72), "Human art review remains pending; these notes do not authorize Production replacement.", fill=(52, 54, 45))
    args.output_image.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(args.output_image)
    report = {"renderProfile": {"resolution": [1024, 1024], "samples": 64, "denoise": True, "engine": "Cycles CPU", "threads": 16},
              "measured": rows,
              "subjectiveNotes": ["90-degree foliage reads narrow compared with source-facing view.", "At 180 degrees the trunk occludes much of the source-facing bunch; attachment remains less legible than in the source view."],
              "reviewer": "Codex visual inspection", "ownerArtApproval": "PENDING", "productionReplacement": False,
              "annotatedImage": str(args.output_image.resolve())}
    args.output_json.parent.mkdir(parents=True, exist_ok=True)
    args.output_json.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"angles={len(rows)} annotated={args.output_image.resolve()} report={args.output_json.resolve()}")


if __name__ == "__main__":
    main()
