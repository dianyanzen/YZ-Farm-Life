#!/usr/bin/env python3
"""Validate and register one built-in image-generation candidate PNG."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, type=Path)
    ap.add_argument("--action", required=True)
    ap.add_argument("--direction", required=True, choices=("down", "left", "right", "up"))
    ap.add_argument("--frame", required=True, type=int)
    ap.add_argument("--pose", required=True)
    ap.add_argument("--references", required=True, nargs="+")
    args = ap.parse_args()
    source = args.source.resolve(strict=True)
    rel = Path("game-assets/candidates/characters/A01-v2/high-resolution") / args.action / args.direction / f"frame-{args.frame:02}.png"
    target = ROOT / rel
    if target.exists():
        raise SystemExit(f"Refusing to overwrite existing candidate: {target}")
    im = Image.open(source)
    im.verify()
    im = Image.open(source).convert("RGBA")
    if im.width * 4 != im.height * 3:
        raise SystemExit(f"Expected 3:4 portrait master, got {im.size}")
    pixels = im.load()
    cleared_alpha_one = 0
    zeroed_transparent_rgb = 0
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = pixels[x, y]
            if a <= 1 and (r or g or b or a):
                pixels[x, y] = (0, 0, 0, 0)
                cleared_alpha_one += a == 1
                zeroed_transparent_rgb += 1
    alpha = im.getchannel("A")
    bounds = alpha.point(lambda value: 255 if value > 1 else 0).getbbox()
    if not bounds:
        raise SystemExit("Candidate has no visible subject")
    target.parent.mkdir(parents=True, exist_ok=True)
    im.save(target, format="PNG", optimize=False, compress_level=9)
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    metadata = {
        "assetId": f"motion:A01/{args.action}/{args.direction}/frame-{args.frame:02}",
        "ownerId": "A01", "sourceFile": rel.as_posix(), "action": args.action,
        "direction": args.direction, "frameIndex": args.frame, "pose": args.pose,
        "canvasSize": list(im.size), "format": "PNG RGBA",
        "alphaBoundsThresholdGreaterThanOne": list(bounds), "sourceSHA256": digest,
        "referenceFiles": args.references, "provenance": "Built-in image generation; one individual pose; no crop or mirror.",
        "technicalCleanup": {"alphaOnePixelsCleared": cleared_alpha_one,
                             "fullyTransparentRGBPixelsNormalized": zeroed_transparent_rgb},
        "runtimeCanvas": [24, 32] if args.action == "basic" else [32, 40],
        "footAnchor": [12, 30] if args.action == "basic" else [16, 36],
        "qaStatus": "CANDIDATE_VISUAL_AND_RUNTIME_QA_REQUIRED", "runtimeApproval": False,
    }
    Path(str(target) + ".metadata.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    main()
