#!/usr/bin/env python3
"""Inventory YZ Farm Life HD master candidates and local Visual Master references.

Read-only with respect to source assets. Writes a JSON audit report only.
Requires Pillow on the host Python; no network or AI service is used.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from PIL import Image

IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff"}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def image_metadata(path: Path) -> dict[str, Any]:
    with Image.open(path) as image:
        image.load()
        rgba = image.convert("RGBA")
        alpha = rgba.getchannel("A")
        threshold = alpha.point(lambda value: 255 if value >= 32 else 0)
        histogram = alpha.histogram()
        total = image.width * image.height
        return {
            "width": image.width,
            "height": image.height,
            "mode": image.mode,
            "alpha_bbox_threshold_32": list(threshold.getbbox()) if threshold.getbbox() else None,
            "alpha_coverage_threshold_32": round(sum(histogram[32:]) / total, 6) if total else 0.0,
            "partial_alpha_pixels": sum(histogram[1:255]),
            "alpha_min_max": list(alpha.getextrema()),
        }


def iter_files(root: Path):
    for folder, directory_names, file_names in os.walk(root, followlinks=False):
        directory_names[:] = sorted(
            name for name in directory_names if not (Path(folder) / name).is_symlink()
        )
        for name in sorted(file_names):
            path = Path(folder) / name
            if not path.is_symlink() and path.is_file():
                yield path


def scan_root(name: str, scope: str, root: Path) -> dict[str, Any]:
    if not root.exists():
        return {"name": name, "scope": scope, "root": str(root), "exists": False, "files": []}

    rows: list[dict[str, Any]] = []
    extensions: Counter[str] = Counter()
    dimensions: Counter[str] = Counter()
    modes: Counter[str] = Counter()
    hashes: dict[str, list[str]] = defaultdict(list)
    total_bytes = 0

    for path in iter_files(root):
        relative = path.relative_to(root).as_posix()
        size = path.stat().st_size
        total_bytes += size
        suffix = path.suffix.lower()
        extensions[suffix or "(none)"] += 1
        digest = sha256_file(path)
        row: dict[str, Any] = {
            "path": relative,
            "bytes": size,
            "sha256": digest,
            "kind": "image" if suffix in IMAGE_SUFFIXES else "file",
        }
        if suffix in IMAGE_SUFFIXES:
            try:
                metadata = image_metadata(path)
                row.update(metadata)
                dimensions[f"{metadata['width']}x{metadata['height']}"] += 1
                modes[metadata["mode"]] += 1
            except Exception as error:
                row["decode_error"] = f"{type(error).__name__}: {error}"
        hashes[digest].append(relative)
        rows.append(row)

    duplicates = [
        {"sha256": digest, "paths": sorted(paths)}
        for digest, paths in sorted(hashes.items())
        if len(paths) > 1
    ]
    image_rows = [row for row in rows if row["kind"] == "image"]
    return {
        "name": name,
        "scope": scope,
        "root": str(root),
        "exists": True,
        "summary": {
            "file_count": len(rows),
            "image_count": len(image_rows),
            "total_bytes": total_bytes,
            "unique_sha256_count": len(hashes),
            "duplicate_group_count": len(duplicates),
            "extensions": dict(sorted(extensions.items())),
            "image_dimensions": dict(sorted(dimensions.items())),
            "image_modes": dict(sorted(modes.items())),
            "decode_error_count": sum("decode_error" in row for row in image_rows),
        },
        "duplicates": duplicates,
        "files": rows,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    parser.add_argument("--repo-root", type=Path)
    args = parser.parse_args()

    repo = (args.repo_root or Path(__file__).resolve().parents[2]).resolve()
    workspace = repo.parent
    roots = [
        ("repo-hd-masters", "Tracked individual master assets", repo / "game-assets" / "masters"),
        (
            "psl02-hd-production-master-candidates",
            "Isolated individual HD candidates; not runtime-approved",
            repo / "game-assets" / "candidates" / "environments" / "psl02" / "production-masters",
        ),
        (
            "visual-master-reference-v1",
            "Composition and scale authority; reference only",
            workspace / "YZ-Visual-Master-Reference-V1",
        ),
        (
            "visual-master-reference-v2",
            "Owner visual review pending; one-view target and local pilot package",
            workspace / "YZ-Visual-Master-Reference-V2",
        ),
    ]
    scans = [scan_root(name, scope, root) for name, scope, root in roots]
    report = {
        "schemaVersion": 1,
        "title": "YZ Asset Worker V2 local asset inventory",
        "generatedBy": "tools/asset-worker-v2/audit_inventory.py",
        "processing": "local CPU; read-only source scan; no AI or network calls",
        "sourceMutation": False,
        "pilotSelection": {
            "assetId": "PSL02-BANANA-01",
            "sourceFile": "game-assets/masters/psl02/candidates/banana-01.png",
            "reason": (
                "Highest-detail standalone banana plant among reviewed candidates; "
                "transparent 1312x1199 RGBA master includes leaves, pseudostem, "
                "banana bunch, and blossom."
            ),
            "notSelected": [
                {
                    "path": "public/game/assets/tiles/farm-kit/landmark/pohon-pisang.png",
                    "reason": "56x54 runtime sprite; useful identity comparison, too small for the HD reconstruction pilot.",
                },
                {
                    "path": "game-assets/yz-farm-life/aset/tanaman/pisang.png",
                    "reason": "128x40 growth-stage strip, not a single banana tree asset.",
                },
            ],
            "visualAlternates": [
                {
                    "path": "YZ-Visual-Master-Reference-V2/Playable-Lab/lab/psl02/assets/procedural/yard-banana.png",
                    "reason": "256x256 yard vegetation candidate; useful style/placement reference, but not the fruiting banana-plant source selected for the pilot.",
                }
            ],
        },
        "roots": scans,
    }
    output = args.output or (
        repo / "experiments" / "pasirluyu-hd-vertical-slice" / "tester-lab"
        / "lab" / "asset-worker-v2" / "banana-tree" / "qa" / "source-inventory.json"
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for root in scans:
        summary = root.get("summary", {})
        print(
            f"{root['name']}: exists={root['exists']} files={summary.get('file_count', 0)} "
            f"images={summary.get('image_count', 0)} bytes={summary.get('total_bytes', 0)} "
            f"duplicates={summary.get('duplicate_group_count', 0)} "
            f"decode_errors={summary.get('decode_error_count', 0)}"
        )
    print(f"Report: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
