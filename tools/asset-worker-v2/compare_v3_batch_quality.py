#!/usr/bin/env python3
"""Compare pixels from sequential and parallel V3 Runtime HD render batches."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--single-dir", type=Path, required=True)
    parser.add_argument("--parallel-root", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    parallel_files = {}
    for path in args.parallel_root.glob("parallel-worker-*/frames/banana-tree-v3-angle-*.png"):
        angle = int(re.search(r"angle-(\d+)", path.name).group(1))
        parallel_files[angle] = path
    rows = []
    for single in sorted(args.single_dir.glob("banana-tree-v3-angle-*.png")):
        angle = int(re.search(r"angle-(\d+)", single.name).group(1))
        parallel = parallel_files.get(angle)
        if not parallel:
            raise SystemExit(f"Parallel output missing angle {angle}")
        a = np.asarray(Image.open(single).convert("RGBA"), dtype=np.int16)
        b = np.asarray(Image.open(parallel).convert("RGBA"), dtype=np.int16)
        if a.shape != b.shape:
            raise SystemExit(f"Image shape differs at {angle}: {a.shape} vs {b.shape}")
        diff = np.abs(a-b)
        rows.append({"angleDeg": angle, "dimensions": list(a.shape[1::-1]),
                     "byteIdentical": bool(np.array_equal(a, b)),
                     "meanAbsoluteChannelDifference": round(float(diff.mean()), 6),
                     "maxChannelDifference": int(diff.max()),
                     "differentChannelPercent": round(100*float(np.count_nonzero(diff))/diff.size, 6),
                     "singleSHA256": hashlib.sha256(single.read_bytes()).hexdigest(),
                     "parallelSHA256": hashlib.sha256(parallel.read_bytes()).hexdigest()})
    report = {"anglesCompared": len(rows), "allPixelsIdentical": all(row["byteIdentical"] for row in rows),
              "meanAbsoluteChannelDifference": round(sum(row["meanAbsoluteChannelDifference"] for row in rows)/max(1, len(rows)), 6),
              "angles": rows,
              "method": "RGBA 8-bit decoded pixel arrays; image file hashes recorded independently"}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"anglesCompared": len(rows), "allPixelsIdentical": report["allPixelsIdentical"], "meanAbsoluteChannelDifference": report["meanAbsoluteChannelDifference"]}, indent=2))


if __name__ == "__main__":
    main()
