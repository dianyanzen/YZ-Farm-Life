"""Validate exported sprite bytes and metadata without granting art approval."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


def validate(manifest_path: Path) -> dict:
    root = manifest_path.resolve().parent
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    width, height = manifest["frameWidth"], manifest["frameHeight"]
    anchor = manifest["anchorPixels"]
    failures: list[str] = []
    palette = {tuple(rgb) for rgb in manifest["palette"]["colors"]}
    checked_frames = 0
    checked_sheets = 0

    def inside(relative: str) -> Path:
        candidate = (root / relative).resolve()
        if not candidate.is_relative_to(root):
            raise ValueError(f"Asset path escapes the sprite root: {relative}")
        return candidate

    if not (0 <= anchor["x"] <= width and 0 <= anchor["y"] <= height):
        failures.append("Ground anchor is outside the frame")
    for method, clips in manifest["methods"].items():
        for clip, record in clips.items():
            tag = f"{method}/{clip}"
            if record["frameCount"] != len(record["frames"]):
                failures.append(f"{tag}: frame count disagrees with metadata")
            if record["frameRate"] <= 0 or abs(record["durationSeconds"] - record["frameCount"] / record["frameRate"]) > 1e-8:
                failures.append(f"{tag}: invalid duration or frame rate")
            sheet_path = inside(record["sheet"])
            sheet_bytes = sheet_path.read_bytes()
            if hashlib.sha256(sheet_bytes).hexdigest() != record["sheetSha256"]:
                failures.append(f"{tag}: sheet SHA-256 mismatch")
            sheet = np.asarray(Image.open(sheet_path).convert("RGBA"))
            if sheet.shape[:2] != (height, width * record["frameCount"]):
                failures.append(f"{tag}: sheet dimensions mismatch")
                continue
            checked_sheets += 1
            for i, frame in enumerate(record["frameIntegrity"]):
                path = inside(frame["file"])
                if hashlib.sha256(path.read_bytes()).hexdigest() != frame["sha256"]:
                    failures.append(f"{tag}/{i}: frame SHA-256 mismatch")
                with Image.open(path) as im:
                    if im.mode != "RGBA" or im.size != (width, height):
                        failures.append(f"{tag}/{i}: RGBA/frame dimensions mismatch")
                        continue
                    array = np.asarray(im)
                alpha = array[:, :, 3]
                if not set(np.unique(alpha)).issubset({0, 255}):
                    failures.append(f"{tag}/{i}: partial alpha remains")
                if np.any(array[alpha == 0, :3]):
                    failures.append(f"{tag}/{i}: nonzero RGB in transparent pixels")
                opaque = alpha == 255
                if not opaque.any():
                    failures.append(f"{tag}/{i}: empty frame")
                used = {tuple(rgb) for rgb in np.unique(array[opaque, :3], axis=0)}
                if not used.issubset(palette):
                    failures.append(f"{tag}/{i}: pixels outside fixed palette")
                if not np.array_equal(array, sheet[:, i * width:(i + 1) * width]):
                    failures.append(f"{tag}/{i}: sheet cell does not match independent frame bytes")
                if np.any(alpha[[0, -1], :]) or np.any(alpha[:, [0, -1]]):
                    failures.append(f"{tag}/{i}: frame touches edge")
                checked_frames += 1
    selected = manifest["selectedMethod"]
    if manifest["clips"] != manifest["methods"][selected]:
        failures.append("Selected clips disagree with the selected method")
    return {"schemaVersion": 1,
            "status": "TECHNICAL_PASS_VISUAL_REVIEW_REQUIRED" if not failures else "FAIL",
            "manifestSha256": hashlib.sha256(manifest_path.read_bytes()).hexdigest(),
            "checkedFrames": checked_frames, "checkedSheets": checked_sheets,
            "failures": failures,
            "limitations": ["Byte, palette and framing checks do not approve artistic quality or natural motion.",
                            "Independent source PNGs remain the canonical per-frame files; optional sheets are Tester diagnostics."]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    result = validate(args.manifest)
    rendered = json.dumps(result, indent=2) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered, encoding="utf-8")
    print(rendered)
    raise SystemExit(0 if not result["failures"] else 1)
