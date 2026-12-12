"""Compile fixed-camera Blender frames into deterministic Tester sprite candidates.

No source frame is cropped, shifted, independently scaled, or overwritten. The
same source-derived palette is used for both rendering methods and every clip.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

CLIPS = ("idle", "breeze", "wind", "strong-wind", "rain")
METHODS = ("native", "supersampled")


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")


def source_palette(source: Path, colors: int) -> tuple[Image.Image, list[list[int]]]:
    rgba = np.asarray(Image.open(source).convert("RGBA"))
    pixels = rgba[rgba[:, :, 3] >= 192, :3]
    if len(pixels) == 0:
        raise ValueError("Palette source has no opaque pixels")
    # Bounded deterministic sample, without including transparent black.
    step = max(1, len(pixels) // 100000)
    sample = Image.fromarray(pixels[::step].reshape((-1, 1, 3)), "RGB")
    reduced = sample.quantize(colors=colors, method=Image.Quantize.MEDIANCUT,
                              dither=Image.Dither.NONE)
    palette = reduced.getpalette()
    colors_rgb = [palette[i:i + 3] for i in range(0, colors * 3, 3)]
    # Duplicate a used color for all unused slots so quantization can never
    # accidentally select Pillow's otherwise black unused palette entries.
    full = colors_rgb + [colors_rgb[-1]] * (256 - len(colors_rgb))
    palette_image = Image.new("P", (1, 1))
    palette_image.putpalette([v for rgb in full for v in rgb])
    return palette_image, colors_rgb


def resize_premultiplied(image: Image.Image, size: tuple[int, int]) -> np.ndarray:
    rgba = np.asarray(image.convert("RGBA"), dtype=np.float32) / 255.0
    if image.size == size:
        return rgba
    alpha = rgba[:, :, 3]
    out_alpha = np.asarray(Image.fromarray(alpha, "F").resize(size, Image.Resampling.LANCZOS))
    channels = []
    for channel in range(3):
        premult = rgba[:, :, channel] * alpha
        down = np.asarray(Image.fromarray(premult, "F").resize(size, Image.Resampling.LANCZOS))
        channels.append(np.divide(down, out_alpha, out=np.zeros_like(down),
                                  where=out_alpha > 1e-6))
    return np.clip(np.dstack((*channels, out_alpha)), 0, 1)


def clean_single_pixel_noise(rgb: np.ndarray, opaque: np.ndarray) -> tuple[np.ndarray, int]:
    """Merge only fully surrounded singleton colors; never alter alpha edges."""
    out = rgb.copy()
    count = 0
    for y in range(1, rgb.shape[0] - 1):
        for x in range(1, rgb.shape[1] - 1):
            neighbors = [(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)]
            if not opaque[y, x] or not all(opaque[a, b] for a, b in neighbors):
                continue
            values = [tuple(rgb[a, b]) for a, b in neighbors]
            center = tuple(rgb[y, x])
            if center in values:
                continue
            winner = max(sorted(set(values)), key=values.count)
            if values.count(winner) >= 3:
                out[y, x] = winner
                count += 1
    return out, count


def compile_frame(path: Path, size: tuple[int, int], palette: Image.Image,
                  alpha_threshold: int, cluster_cleanup: bool) -> tuple[Image.Image, int]:
    image = Image.open(path).convert("RGBA")
    ratio = image.width / image.height
    if abs(ratio - size[0] / size[1]) > 1e-9:
        raise ValueError(f"Wrong aspect ratio: {path}")
    rgba = resize_premultiplied(image, size)
    opaque = rgba[:, :, 3] * 255 >= alpha_threshold
    rgb = np.rint(rgba[:, :, :3] * 255).astype(np.uint8)
    quantized = np.asarray(Image.fromarray(rgb, "RGB").quantize(
        palette=palette, dither=Image.Dither.NONE).convert("RGB")).copy()
    cleaned = 0
    if cluster_cleanup:
        quantized, cleaned = clean_single_pixel_noise(quantized, opaque)
    quantized[~opaque] = 0
    result = np.dstack((quantized, opaque.astype(np.uint8) * 255))
    return Image.fromarray(result, "RGBA"), cleaned


def frame_metrics(image: Image.Image, anchor: tuple[float, float]) -> dict[str, Any]:
    array = np.asarray(image)
    mask = array[:, :, 3] > 0
    yy, xx = np.where(mask)
    if len(xx) == 0:
        raise ValueError("Compiled frame is empty")
    # A measured projected lower-trunk band; this detects contact-area movement
    # without assuming every lowest alpha pixel is the geometric ground point.
    ay = int(round(anchor[1]))
    ax = int(round(anchor[0]))
    band = mask[max(0, ay - 6):min(mask.shape[0], ay + 2),
                max(0, ax - 5):min(mask.shape[1], ax + 6)]
    by, bx = np.where(band)
    return {
        "alphaBounds": [int(xx.min()), int(yy.min()), int(xx.max() + 1), int(yy.max() + 1)],
        "opaquePixels": int(mask.sum()),
        "colors": len(np.unique(array[mask, :3], axis=0)),
        "touchesFrameEdge": bool(xx.min() == 0 or yy.min() == 0 or
                                  xx.max() == mask.shape[1] - 1 or yy.max() == mask.shape[0] - 1),
        "lowerTrunkBandOpaquePixels": int(band.sum()),
        "lowerTrunkBandCentroid": [float(bx.mean()), float(by.mean())] if len(bx) else None,
    }


def delta(a: np.ndarray, b: np.ndarray) -> dict[str, Any]:
    ma, mb = a[:, :, 3] > 0, b[:, :, 3] > 0
    union = ma | mb
    intersection = ma & mb
    changed = np.any(a != b, axis=2) & union
    rgb_delta = np.abs(a[:, :, :3].astype(float) - b[:, :, :3].astype(float))
    return {
        "silhouetteIoU": float(intersection.sum() / union.sum()) if union.any() else 1,
        "changedOpaqueFraction": float(changed.sum() / union.sum()) if union.any() else 0,
        "meanRgbDifferenceOnOverlap": float(rgb_delta[intersection].mean()) if intersection.any() else None,
        "changedPixels": int(changed.sum()),
    }


def temporal_metrics(images: list[Image.Image], metrics: list[dict[str, Any]]) -> dict[str, Any]:
    arrays = [np.asarray(image) for image in images]
    transitions = [delta(arrays[i], arrays[(i + 1) % len(arrays)]) for i in range(len(arrays))]
    silhouette_changes = [1 - x["silhouetteIoU"] for x in transitions]
    changed = [x["changedOpaqueFraction"] for x in transitions]
    centroids = [m["lowerTrunkBandCentroid"] for m in metrics]
    valid_centroids = np.array([x for x in centroids if x is not None])
    drift = float(np.linalg.norm(valid_centroids - valid_centroids[0], axis=1).max()) if len(valid_centroids) else None
    return {
        "frameCount": len(images),
        "distinctFrameHashes": len({hashlib.sha256(x.tobytes()).hexdigest() for x in arrays}),
        "meanChangedOpaqueFraction": float(np.mean(changed)),
        "maximumChangedOpaqueFraction": float(np.max(changed)),
        "meanSilhouetteChange": float(np.mean(silhouette_changes)),
        "maximumSilhouetteChange": float(np.max(silhouette_changes)),
        "loopSeam": transitions[-1],
        "loopSeamToMeanChangeRatio": float(changed[-1] / np.mean(changed)) if np.mean(changed) else 0,
        "lowerTrunkBandCentroidDriftPx": drift,
        "anyEdgeClipping": any(m["touchesFrameEdge"] for m in metrics),
        "adjacentTransitionsIncludingSeam": transitions,
        "interpretation": "Raster changes can reflect intended motion and quantization; numerical values do not establish naturalness. Lower-trunk band is an image-space observation, not a mesh contact proof.",
    }


def contact_sheet(images: list[Image.Image], title: str, size: tuple[int, int], path: Path) -> None:
    scale, columns = 3, 8
    cellw, cellh = size[0] * scale + 12, size[1] * scale + 24
    rows = (len(images) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * cellw, rows * cellh + 28), (48, 61, 48))
    draw = ImageDraw.Draw(sheet)
    draw.text((8, 6), title, fill=(245, 240, 220))
    for i, frame in enumerate(images):
        x, y = i % columns * cellw + 6, i // columns * cellh + 28
        large = frame.resize((size[0] * scale, size[1] * scale), Image.Resampling.NEAREST)
        sheet.paste(large, (x, y), large)
        draw.text((x, y + size[1] * scale + 3), f"frame {i:03d}", fill=(245, 240, 220))
    sheet.save(path, optimize=True)


def method_animation(rendered: dict, clips: list[str], size: tuple[int, int],
                     fps: float, path: Path) -> None:
    """A diagnostic playback on a fixed background; never a runtime texture."""
    if not all(method in rendered for method in METHODS):
        return
    scale = 3
    cellw, cellh = size[0] * scale + 12, size[1] * scale + 24
    sequence = []
    for frame in range(len(rendered["native"][clips[0]])):
        canvas = Image.new("RGB", (len(clips) * cellw, 2 * cellh + 28), (48, 61, 48))
        draw = ImageDraw.Draw(canvas)
        draw.text((8, 7), "Native (top) versus supersampled (bottom) / fixed palette / candidate", fill=(245, 240, 220))
        for row, method in enumerate(METHODS):
            for col, clip in enumerate(clips):
                x, y = col * cellw + 6, row * cellh + 28
                sprite = rendered[method][clip][frame].resize((size[0] * scale, size[1] * scale),
                                                            Image.Resampling.NEAREST)
                canvas.paste(sprite, (x, y), sprite)
                draw.text((x, y + size[1] * scale + 3), f"{clip} / {frame:03d}", fill=(245, 240, 220))
        sequence.append(canvas)
    # GIF is only a visual aid; independent RGBA PNGs retain exact bytes.
    sequence[0].save(path, save_all=True, append_images=sequence[1:], loop=0,
                     duration=round(1000 / fps), optimize=False, disposal=2)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True, help="raw root: native/clip/frame-NNN.png")
    parser.add_argument("--source", type=Path, required=True, help="immutable source PNG palette reference")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--width", type=int, default=64)
    parser.add_argument("--height", type=int, default=80)
    parser.add_argument("--anchor-x", type=float, default=32)
    parser.add_argument("--anchor-y", type=float, default=72)
    parser.add_argument("--fps", type=float, default=12)
    parser.add_argument("--frames", type=int, default=24)
    parser.add_argument("--colors", type=int, default=48)
    parser.add_argument("--alpha-threshold", type=int, default=128)
    parser.add_argument("--select", choices=METHODS, default="supersampled")
    parser.add_argument("--methods", default=",".join(METHODS),
                        help="Comma-separated complete input profiles to compile")
    parser.add_argument("--no-cluster-cleanup", action="store_true")
    parser.add_argument("--clips", default=",".join(CLIPS))
    return parser.parse_args()


def run(args: argparse.Namespace) -> dict[str, Any]:
    if not 2 <= args.colors <= 256:
        raise ValueError("Palette size must be 2..256")
    if args.input.resolve() == args.output.resolve():
        raise ValueError("Output must not overwrite input")
    palette, colors_rgb = source_palette(args.source, args.colors)
    args.output.mkdir(parents=True, exist_ok=True)
    size = (args.width, args.height)
    anchor = (args.anchor_x, args.anchor_y)
    source_before = digest(args.source)
    clips = args.clips.split(",")
    methods = args.methods.split(",")
    if args.select not in methods or any(method not in METHODS for method in methods):
        raise ValueError("Selected profile must exist in the supported method list")
    method_records: dict[str, dict[str, Any]] = {}
    rendered: dict[str, dict[str, list[Image.Image]]] = {}
    for method in methods:
        records = {}
        rendered[method] = {}
        for clip in clips:
            inputs = sorted((args.input / method / clip).glob("frame-*.png"))
            expected = [f"frame-{i:03d}.png" for i in range(args.frames)]
            if [x.name for x in inputs] != expected:
                raise ValueError(f"{method}/{clip}: expected exact {args.frames}-frame inventory; found {len(inputs)}")
            outdir = args.output / method / clip
            outdir.mkdir(parents=True, exist_ok=True)
            images, frames, metrics = [], [], []
            for i, path in enumerate(inputs):
                image, changed = compile_frame(path, size, palette, args.alpha_threshold,
                                               not args.no_cluster_cleanup)
                output = outdir / f"frame-{i:03d}.png"
                image.save(output, optimize=True)
                measured = frame_metrics(image, anchor)
                measured["singletonColorsMerged"] = changed
                metrics.append(measured)
                images.append(image)
                frames.append({"file": output.relative_to(args.output).as_posix(),
                               "sha256": digest(output), "sourceSha256": digest(path)})
            rendered[method][clip] = images
            sheet = Image.new("RGBA", (args.width * args.frames, args.height), (0, 0, 0, 0))
            for i, frame in enumerate(images):
                sheet.paste(frame, (i * args.width, 0))
            sheet_path = outdir / "sheet.png"
            sheet.save(sheet_path, optimize=True)
            contact_sheet(images, f"{method} / {clip} / fixed source palette / candidate", size,
                          outdir / "contact.png")
            records[clip] = {
                "frameRate": args.fps, "frameCount": args.frames,
                "durationSeconds": args.frames / args.fps, "repeat": -1,
                "frames": [x["file"] for x in frames], "frameIntegrity": frames,
                "sheet": sheet_path.relative_to(args.output).as_posix(),
                "sheetSha256": digest(sheet_path),
                "frameMetrics": metrics, "temporalQa": temporal_metrics(images, metrics),
            }
        method_records[method] = records

    comparison = {}
    for clip in clips:
        comparison[clip] = {
            "nativeVersusSupersampled": [delta(np.asarray(a), np.asarray(b)) for a, b in
                                        zip(rendered["native"][clip], rendered["supersampled"][clip])]
                                       if all(method in rendered for method in METHODS) else None,
            "selection": args.select,
            "selectionStatus": "CANDIDATE_REQUIRES_RUNTIME_VISUAL_REVIEW",
        }
    method_animation(rendered, clips, size, args.fps, args.output / "method-comparison.gif")
    selected_base = method_records[args.select][clips[0]]["frameMetrics"][0]["alphaBounds"]
    logical_scale = 36.18 / (selected_base[3] - selected_base[1])
    clipped = [f"{method}/{clip}" for method in methods for clip in clips
               if method_records[method][clip]["temporalQa"]["anyEdgeClipping"]]
    result = {
        "schemaVersion": 1, "assetId": "banana-tree-v3-1",
        "status": "FAIL_FRAME_CLIPPING" if clipped else "TECHNICAL_PASS_VISUAL_REVIEW_REQUIRED",
        "animationEvidence": "STATIC_FRAME_ONLY_NOT_MOTION_VALIDATION" if args.frames == 1
                             else "RENDERED_LOOP_FRAMES_REQUIRING_MOTION_REVIEW",
        "frameWidth": args.width, "frameHeight": args.height,
        "anchorPixels": {"x": args.anchor_x, "y": args.anchor_y},
        "visibleBounds": selected_base,
        "origin": {"x": args.anchor_x / args.width, "y": args.anchor_y / args.height},
        "logicalVisibleHeightReference": 36.18,
        "logicalScaleReference": logical_scale,
        "logicalScaleCalibrationFrame": f"{args.select}/{clips[0]}/frame-000.png",
        "displaySizeLogical": {"width": args.width * logical_scale,
                               "height": args.height * logical_scale},
        "technicalChecks": {"exactFrameInventory": True, "allFramesNonempty": True,
                            "fixedAspectAndFrameDimensions": True,
                            "binaryAlphaAndTransparentRgbZero": True,
                            "clippedClipMethods": clipped},
        "selectedMethod": args.select,
        "clips": method_records[args.select], "methods": method_records,
        "palette": {"sourceSha256": source_before, "colorCount": args.colors,
                    "colors": colors_rgb, "dither": False, "fixedAcrossClipsAndMethods": True},
        "processing": {"fixedFrameDimensions": True, "perFrameCropOrOffset": False,
                       "alphaThreshold": args.alpha_threshold, "binaryAlpha": True,
                       "transparentRgbZero": True, "resize": "premultiplied-alpha Lanczos to fixed frame",
                       "singletonColorCleanup": not args.no_cluster_cleanup},
        "methodComparison": comparison,
        "rawRenderManifestSha256": digest(args.input / "manifest.json")
                                   if (args.input / "manifest.json").is_file() else None,
        "sourceIntegrity": "MATCH" if digest(args.source) == source_before else "FAIL",
        "limitations": [
            "Palette reduction, alpha cleanup and clustering are deterministic candidate processing; these operations do not certify pixel-art style or owner approval.",
            "Contact sheets and optional spritesheets are Tester diagnostics/packing under the explicit V4 compiler request; individual source/runtime frames are retained.",
            "Game-scale matching must use one scale per clip family; do not crop, rescale or shift per frame.",
        ],
    }
    save_json(args.output / "manifest.json", result)
    save_json(args.output / "palette.json", result["palette"])
    save_json(args.output / "method-comparison.json", comparison)
    return result


if __name__ == "__main__":
    result = run(parse_args())
    print(json.dumps({"status": result["status"], "methods": list(result["methods"]),
                      "clips": list(result["clips"]), "sourceIntegrity": result["sourceIntegrity"]}))
