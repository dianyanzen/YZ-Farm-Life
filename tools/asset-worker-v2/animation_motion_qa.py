#!/usr/bin/env python3
"""Measure animated banana renders against frame 1 and save an evidence sheet."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from skimage.metrics import structural_similarity


def read(path):
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--renders-root", type=Path, required=True)
    ap.add_argument("--frames", default="1,7,13,19")
    ap.add_argument("--prefix", default="banana-tree-v3-1-frame")
    ap.add_argument("--folder-prefix", default="animation-frame")
    ap.add_argument("--static-reference", type=Path, required=True)
    ap.add_argument("--output", type=Path, required=True)
    ap.add_argument("--sheet", type=Path, required=True)
    args = ap.parse_args()
    frames = [int(v) for v in args.frames.split(",") if v.strip()]
    paths = {frame: args.renders_root / f"{args.folder_prefix}-{frame}" / f"{args.prefix}-{frame}-angle-000.png" for frame in frames}
    arrays = {frame: read(path) for frame, path in paths.items()}
    reference = read(args.static_reference)
    reference_composite = np.where(reference[:, :, 3, None] > 0, reference[:, :, :3], np.array([232, 230, 220], dtype=np.uint8))
    baseline = arrays[frames[0]]
    baseline_mask = baseline[:, :, 3] > 0
    rows = []
    for frame in frames:
        image = arrays[frame]
        mask = image[:, :, 3] > 0
        common = mask & baseline_mask
        composite = np.where(mask[:, :, None], image[:, :, :3], np.array([232, 230, 220], dtype=np.uint8))
        ref_iou = float((mask & (reference[:, :, 3] > 0)).sum() / max(1, (mask | (reference[:, :, 3] > 0)).sum()))
        row = {
            "frame": frame,
            "path": str(paths[frame]),
            "resolution": list(image.shape[1::-1]),
            "alphaPixels": int(mask.sum()),
            "silhouetteIoUToFrame1": 1.0 if frame == frames[0] else round(float((mask & baseline_mask).sum() / max(1, (mask | baseline_mask).sum())), 6),
            "silhouetteIoUToPreRigStaticFrame1": round(ref_iou, 6),
            "opaqueRgbMaeToFrame1": 0.0 if frame == frames[0] else round(float(np.abs(image[:, :, :3].astype(np.int16) - baseline[:, :, :3].astype(np.int16))[common].mean()), 4) if common.any() else None,
            "rgbSsimToFrame1": round(float(structural_similarity(
                np.where(baseline_mask[:, :, None], baseline[:, :, :3], np.array([232, 230, 220], dtype=np.uint8)),
                composite, channel_axis=2, data_range=255)), 6),
            "changedCompositePixelPercentToFrame1": round(100 * float(np.any(composite != np.where(baseline_mask[:, :, None], baseline[:, :, :3], np.array([232, 230, 220], dtype=np.uint8)), axis=2).mean()), 4),
        }
        rows.append(row)
    report = {
        "method": "same-camera pixel/alpha comparison; not an artistic approval",
        "staticReference": str(args.static_reference),
        "frames": rows,
        "motionEvidence": "A measurable change across frames indicates evaluated object motion; naturalness still requires visual review.",
        "rig": "six separate source-anchored frond roots; 2.0-2.5 degree cycle; frame range 1-24 at 12 fps",
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2), encoding="utf-8")
    cell = 300
    sheet = Image.new("RGB", (cell * len(frames), cell + 56), (240, 238, 230))
    draw = ImageDraw.Draw(sheet)
    for index, (frame, row) in enumerate(zip(frames, rows)):
        image = Image.fromarray(arrays[frame], "RGBA")
        image.thumbnail((cell - 8, cell - 8), Image.Resampling.LANCZOS)
        tile = Image.new("RGBA", (cell - 8, cell - 8), (244, 241, 232, 255))
        tile.alpha_composite(image, ((tile.width - image.width) // 2, (tile.height - image.height) // 2))
        sheet.paste(tile.convert("RGB"), (index * cell + 4, 4))
        draw.text((index * cell + 8, cell), f"Frame {frame} | SSIM {row['rgbSsimToFrame1']}", fill=(25, 25, 25))
        draw.text((index * cell + 8, cell + 20), f"changed pixels {row['changedCompositePixelPercentToFrame1']}%", fill=(25, 25, 25))
    args.sheet.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.sheet)
    print(json.dumps({"frames": len(rows), "report": str(args.output), "sheet": str(args.sheet)}, indent=2))


if __name__ == "__main__":
    main()
