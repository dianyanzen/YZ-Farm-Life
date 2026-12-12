#!/usr/bin/env python3
"""Measure same-camera render similarity and save annotated comparison tiles."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from skimage.metrics import structural_similarity


def load_rgba(path: Path):
    image = Image.open(path).convert("RGBA")
    return np.asarray(image, dtype=np.uint8)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference-dir", type=Path, required=True)
    parser.add_argument("--candidate-dir", type=Path, required=True)
    parser.add_argument("--reference-pattern", default="*angle-*.png")
    parser.add_argument("--candidate-pattern", default="*angle-*.png")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--sheet", type=Path, required=True)
    parser.add_argument("--angles", default="0,90,180,270")
    args = parser.parse_args()
    ref_files = {}
    can_files = {}
    for files, target in ((args.reference_dir.glob(args.reference_pattern), ref_files), (args.candidate_dir.glob(args.candidate_pattern), can_files)):
        for path in files:
            match = re.search(r"angle-(\d+)", path.name)
            if match:
                target[int(match.group(1)) % 360] = path
    angles = [int(value.strip()) % 360 for value in args.angles.split(",") if value.strip()]
    rows = []
    cards = []
    for angle in angles:
        if angle not in ref_files or angle not in can_files:
            rows.append({"angleDeg": angle, "status": "MISSING_VIEW"})
            continue
        ref = load_rgba(ref_files[angle])
        candidate = load_rgba(can_files[angle])
        if ref.shape != candidate.shape:
            rows.append({"angleDeg": angle, "status": "DIMENSION_MISMATCH", "referenceShape": ref.shape, "candidateShape": candidate.shape})
            continue
        ref_mask = ref[:, :, 3] > 0
        can_mask = candidate[:, :, 3] > 0
        union = np.logical_or(ref_mask, can_mask).sum()
        intersection = np.logical_and(ref_mask, can_mask).sum()
        iou = float(intersection / union) if union else 1.0
        common = np.logical_and(ref_mask, can_mask)
        mae = float(np.abs(ref[:, :, :3].astype(np.int16) - candidate[:, :, :3].astype(np.int16))[common].mean()) if common.any() else None
        ref_comp = np.where(ref_mask[:, :, None], ref[:, :, :3], np.array([232, 230, 220], dtype=np.uint8))
        can_comp = np.where(can_mask[:, :, None], candidate[:, :, :3], np.array([232, 230, 220], dtype=np.uint8))
        ssim = float(structural_similarity(ref_comp, can_comp, channel_axis=2, data_range=255))
        row = {
            "angleDeg": angle,
            "status": "MEASURED",
            "silhouetteIoU": round(iou, 6),
            "alphaCoverageReferencePercent": round(100 * float(ref_mask.mean()), 6),
            "alphaCoverageCandidatePercent": round(100 * float(can_mask.mean()), 6),
            "commonOpaqueRgbMaeByte": round(mae, 4) if mae is not None else None,
            "compositeRgbSsim": round(ssim, 6),
            "reference": str(ref_files[angle]),
            "candidate": str(can_files[angle]),
        }
        rows.append(row)
        cards.append((angle, ref, candidate, row))
    result = {
        "method": "measured pixel comparison; not an artistic approval score",
        "referenceDir": str(args.reference_dir),
        "candidateDir": str(args.candidate_dir),
        "angles": rows,
        "interpretation": "Silhouette IoU, alpha coverage, opaque-region RGB MAE and composite SSIM quantify image differences only; they do not certify naturalness or identity fidelity.",
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2), encoding="utf-8")
    cell_w, cell_h = 280, 324
    cols = 2
    sheet = Image.new("RGB", (cols * cell_w, max(1, (len(cards) + cols - 1) // cols) * cell_h), (244, 241, 232))
    draw = ImageDraw.Draw(sheet)
    for i, (angle, ref, can, row) in enumerate(cards):
        x, y = (i % cols) * cell_w, (i // cols) * cell_h
        thumb_size = (cell_w - 24, 240)
        tile = Image.new("RGB", (thumb_size[0] * 2 + 12, thumb_size[1]), (232, 230, 220))
        for j, array in enumerate((ref, can)):
            image = Image.fromarray(array, "RGBA")
            image.thumbnail(thumb_size, Image.Resampling.LANCZOS)
            rgba = Image.new("RGBA", thumb_size, (232, 230, 220, 255))
            rgba.alpha_composite(image, ((thumb_size[0] - image.width) // 2, (thumb_size[1] - image.height) // 2))
            tile.paste(rgba.convert("RGB"), (j * (thumb_size[0] + 12), 0))
        sheet.paste(tile, (x + 8, y + 24))
        draw.text((x + 8, y + 6), f"{angle:03d} deg | reference (left) vs candidate (right)", fill=(25, 25, 25))
        draw.text((x + 8, y + 274), f"IoU={row['silhouetteIoU']}  SSIM={row['compositeRgbSsim']}", fill=(25, 25, 25))
        draw.text((x + 8, y + 292), f"opaque RGB MAE={row['commonOpaqueRgbMaeByte']} byte", fill=(25, 25, 25))
    args.sheet.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.sheet)
    print(json.dumps({"angles": len(rows), "measured": sum(row.get("status") == "MEASURED" for row in rows), "report": str(args.output), "sheet": str(args.sheet)}, indent=2))


if __name__ == "__main__":
    main()
