#!/usr/bin/env python3
"""Create a deterministic seamless material derivative without altering its source.

The image-gen or painted master remains untouched. This utility blends only a
small opposing-edge strip, preserving the original art in the tile interior.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def blend_opposite_edges(pixels: np.ndarray, axis: int, width: int) -> np.ndarray:
    source = np.moveaxis(pixels, axis, 0).copy()
    result = source.copy()
    length = source.shape[0]
    if width < 1 or width * 4 > length:
        raise ValueError("blend width must be positive and at most one quarter of each dimension")

    for distance in range(width):
        left = source[distance].astype(np.float32)
        right = source[length - 1 - distance].astype(np.float32)
        average = (left + right) * 0.5
        weight = distance / width
        result[distance] = np.rint(average * (1 - weight) + left * weight)
        result[length - 1 - distance] = np.rint(average * (1 - weight) + right * weight)

    # Make the opposite boundary pixels byte-identical for exact wrap continuity.
    shared = np.rint(
        (source[0].astype(np.float32) + source[-1].astype(np.float32)) * 0.5
    )
    result[0] = shared
    result[-1] = shared
    return np.moveaxis(result, 0, axis).clip(0, 255).astype(np.uint8)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Original artwork; never modified")
    parser.add_argument("output", type=Path, help="Separate seamless derivative path")
    parser.add_argument("--blend-px", type=int, default=64)
    args = parser.parse_args()

    with Image.open(args.source) as opened:
        image = opened.copy()
    if image.mode not in {"RGB", "RGBA"}:
        raise ValueError(f"expected RGB or RGBA source, got {image.mode}")
    if args.blend_px * 4 > min(image.size):
        raise ValueError("blend width exceeds one quarter of the smaller image dimension")

    pixels = np.asarray(image, dtype=np.uint8)
    pixels = blend_opposite_edges(pixels, axis=1, width=args.blend_px)
    pixels = blend_opposite_edges(pixels, axis=0, width=args.blend_px)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(pixels, mode=image.mode).save(args.output, format="PNG", optimize=True)


if __name__ == "__main__":
    main()
