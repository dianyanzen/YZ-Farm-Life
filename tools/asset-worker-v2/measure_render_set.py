#!/usr/bin/env python3
"""Measure alpha bounds and coverage in an asset render directory."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from PIL import Image


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--pattern", default="banana-tree-v3-angle-*.png")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    rows = []
    for path in sorted(args.input_dir.glob(args.pattern)):
        match = re.search(r"angle-(\d+)", path.name)
        image = Image.open(path).convert("RGBA")
        alpha = image.getchannel("A")
        bbox = alpha.getbbox()
        alpha_count = image.width * image.height - alpha.histogram()[0]
        row = {
            "angleDeg": int(match.group(1)) if match else None,
            "file": path.name,
            "resolution": list(image.size),
            "alphaBoundsPx": list(bbox) if bbox else None,
            "occupiedWidthPx": bbox[2] - bbox[0] if bbox else 0,
            "occupiedHeightPx": bbox[3] - bbox[1] if bbox else 0,
            "alphaPixels": alpha_count,
            "alphaCoveragePercent": round(100 * alpha_count / (image.width * image.height), 6),
        }
        rows.append(row)
    result = {"inputDir": str(args.input_dir), "count": len(rows), "renders": rows}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps({"count": len(rows), "renders": rows}, indent=2))


if __name__ == "__main__":
    main()
