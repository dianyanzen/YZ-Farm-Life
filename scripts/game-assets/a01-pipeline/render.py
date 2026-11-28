#!/usr/bin/env python3
"""Deterministic, one-file-per-pose A01 pixel sprite pilot.

This produces review candidates from hand-authored geometry. It never reads/crops
master pixels and never mirrors a rendered direction. See README for limitations.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "game-assets/candidates/characters/A01-v2/basic"
PREVIEW = ROOT / "docs/game-dev/evidence/A01-v2-pilot-preview.png"
SIZE = (24, 32)
ANCHOR = (12, 30)
PALETTE = {
    "ink": "#251e28", "ink_soft": "#39303a", "hair": "#201d27",
    "hair_lit": "#49404f", "skin_shadow": "#b96645", "skin": "#e99a68",
    "skin_light": "#ffc28a", "shirt_shadow": "#b59a70", "shirt": "#e9d4aa",
    "shirt_light": "#fff0ce", "navy_shadow": "#252947", "navy": "#39436b",
    "navy_light": "#535c82", "brass": "#d4a44e", "brown_dark": "#513429",
    "brown": "#80533c", "brown_light": "#a36d4b", "boot": "#55372f",
    "boot_light": "#9c6952", "white": "#fff3d7", "eye": "#55372e",
}
MASTER_ROOT = ROOT / "game-assets/masters/characters/A01/identity-v2"


def rgb(name: str) -> tuple[int, int, int, int]:
    value = PALETTE[name].lstrip("#")
    return tuple(int(value[i:i+2], 16) for i in (0, 2, 4)) + (255,)  # type: ignore[return-value]


class Painter:
    def __init__(self) -> None:
        self.im = Image.new("RGBA", SIZE, (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def p(self, xy: tuple[int, int], color: str) -> None:
        self.d.point(xy, fill=rgb(color))

    def r(self, box: tuple[int, int, int, int], color: str) -> None:
        self.d.rectangle(box, fill=rgb(color))

    def poly(self, pts: list[tuple[int, int]], color: str) -> None:
        self.d.polygon(pts, fill=rgb(color))

    def line(self, pts: list[tuple[int, int]], color: str) -> None:
        self.d.line(pts, fill=rgb(color), width=1)

    def ellipse(self, box: tuple[int, int, int, int], color: str) -> None:
        self.d.ellipse(box, fill=rgb(color))


def draw_front(p: Painter, pose: str) -> None:
    # Shoes and separated cargo legs establish a 29 px standing silhouette.
    stride = -1 if pose == "left-step" else 1 if pose == "right-step" else 0
    p.poly([(6,24),(11,24),(11,27),(12+stride,28),(12+stride,29),(5+stride,29),(4+stride,28),(5,27)], "ink")
    p.poly([(13,24),(18,24),(19,27),(20-stride,28),(20-stride,29),(13-stride,29),(12-stride,28)], "ink")
    p.poly([(6,25),(10,25),(10,27),(11+stride,28),(11+stride,28),(5+stride,28),(5,27)], "boot")
    p.poly([(14,25),(17,25),(18,27),(19-stride,28),(13-stride,28),(13,27)], "boot")
    p.line([(6,27),(9,27)], "boot_light"); p.line([(14,27),(17,27)], "boot_light")
    p.poly([(6,16),(11,16),(12,18),(11,27),(9,28),(6,27),(5,22)], "ink")
    p.poly([(13,16),(18,16),(19,22),(18,27),(15,28),(13,27),(12,18)], "ink")
    p.poly([(7,17),(11,17),(11,25),(9,26),(7,25)], "brown")
    p.poly([(14,17),(17,17),(17,25),(15,26),(14,25)], "brown")
    p.r((7,20,9,22), "brown_light"); p.r((15,20,17,22), "brown_light")
    p.p((8,20), "brown_dark"); p.p((16,20), "brown_dark")
    p.r((8,24,9,25), "brown_dark"); p.r((15,24,16,25), "brown_dark")

    # Rolled sleeves, forearms, utility vest, and buttoned cream shirt.
    armshift = stride
    p.poly([(5,10),(7,10),(8,13),(7,18),(6+armshift,20),(4+armshift,19),(4,15)], "ink")
    p.poly([(17,10),(19,10),(20,15),(20-armshift,19),(18-armshift,20),(17,18)], "ink")
    p.poly([(5,11),(7,11),(7,16),(6+armshift,18),(5+armshift,18)], "shirt")
    p.poly([(18,11),(19,11),(19-armshift,18),(18-armshift,18),(17,16)], "shirt")
    p.r((5,15,7,16), "shirt_shadow"); p.r((17,15,19,16), "shirt_shadow")
    p.poly([(6,17),(8,17),(8,22),(7,25),(5,24),(5+armshift,21)], "ink")
    p.poly([(16,17),(18,17),(19-armshift,21),(18,24),(16,25),(15,22)], "ink")
    p.poly([(6,18),(7,18),(7,22),(6,23)], "skin")
    p.poly([(17,18),(18,18),(18,23),(17,22)], "skin")
    p.poly([(7,9),(17,9),(18,13),(17,18),(18,24),(14,25),(13,20),(11,20),(10,25),(6,24),(7,18),(6,13)], "ink")
    p.poly([(8,10),(16,10),(17,14),(16,18),(17,23),(14,24),(13,18),(11,18),(10,24),(7,23),(8,18),(7,14)], "shirt")
    p.poly([(9,10),(15,10),(16,14),(15,16),(13,14),(11,14),(9,16),(8,14)], "shirt_light")
    p.poly([(11,11),(13,11),(13,19),(12,20),(11,19)], "shirt_shadow")
    p.poly([(6,11),(9,10),(10,13),(9,17),(8,23),(7,23),(8,16),(7,14)], "navy")
    p.poly([(15,10),(18,11),(17,14),(16,16),(17,23),(16,24),(15,17),(14,13)], "navy")
    p.poly([(7,17),(10,16),(10,20),(8,20),(8,19),(7,19)], "navy_shadow")
    p.poly([(14,16),(17,17),(17,19),(16,19),(16,20),(14,20)], "navy_shadow")
    p.p((8,18), "brass"); p.p((16,18), "brass")
    p.p((12,15), "brown"); p.p((12,18), "brown")

    # Left-hip satchel. Strap descends from the character's anatomical right shoulder.
    p.line([(15,10),(14,12),(13,14),(12,16),(11,18),(10,20)], "brown_dark")
    p.line([(15,10),(14,12),(13,14),(12,16),(11,18),(10,20)], "brown")
    p.poly([(4,19),(7,18),(9,20),(9,24),(8,25),(4,24),(3,22)], "ink")
    p.poly([(5,20),(7,19),(8,20),(8,23),(7,24),(4,23),(4,21)], "brown")
    p.poly([(5,20),(8,20),(8,21),(5,21)], "brown_light")
    p.p((6,22), "brass")

    # Neck, face, ears, brows, eyes, nose and fine moustache/stubble.
    p.r((10,7,14,10), "ink"); p.r((11,8,13,10), "skin")
    p.poly([(8,3),(16,3),(17,6),(16,9),(14,11),(10,11),(8,9),(7,6)], "ink")
    p.poly([(9,4),(15,4),(16,6),(15,9),(13,10),(10,10),(8,8),(8,6)], "skin")
    p.p((8,7), "skin_light"); p.p((15,7), "skin_shadow")
    p.line([(9,6),(11,6)], "hair"); p.line([(13,6),(15,6)], "hair")
    p.p((10,7), "white"); p.p((14,7), "white")
    p.p((10,8), "eye"); p.p((14,8), "eye")
    p.p((12,8), "skin_light")
    p.p((10,9), "ink_soft"); p.p((11,9), "skin_shadow"); p.p((13,9), "skin_shadow")
    p.r((9,2,15,4), "ink"); p.poly([(8,4),(9,2),(13,1),(16,2),(17,4),(16,5),(14,4),(12,5),(10,4)], "ink")
    p.line([(9,3),(11,2),(14,2)], "hair_lit")


def draw_profile(p: Painter, direction: str, pose: str) -> None:
    # Explicit left/right geometry; no pixel mirroring. Anatomical left hip bag is
    # visible only in the left-facing view and occluded in the right-facing view.
    facing = -1 if direction == "left" else 1
    step = -1 if pose == "left-step" else 1 if pose == "right-step" else 0
    near = 12 + facing
    far = 12 - facing
    # Boots and split cargo silhouette, feet remain on y=29.
    p.poly([(8,25),(12,25),(13+step,27),(14+step,28),(14+step,29),(7+step,29),(6+step,28)], "ink")
    p.poly([(11,25),(15,25),(16-step,27),(17-step,28),(17-step,29),(11-step,29),(10-step,28)], "ink")
    p.poly([(8,26),(11,26),(12+step,27),(13+step,28),(7+step,28)], "boot")
    p.poly([(12,26),(14,26),(15-step,27),(16-step,28),(11-step,28)], "boot")
    p.p((9,27), "boot_light"); p.p((13,27), "boot_light")
    p.poly([(9,17),(14,17),(15,19),(14,27),(11,28),(9,26)], "ink")
    p.poly([(10,18),(13,18),(14,20),(13,26),(11,27),(10,25)], "brown")
    p.r((10,21,12,22), "brown_light"); p.p((11,21), "brown_dark")
    p.r((11,24,12,25), "brown_dark")
    # Side-facing arms, rolled cuff and hand.
    p.poly([(9,10),(13,10),(15,13),(14,17),(15,20),(13,21),(11,19),(11,16)], "ink")
    p.poly([(10,11),(13,11),(14,14),(13,16),(11,16)], "shirt")
    p.r((11,15,14,16), "shirt_shadow")
    p.poly([(12,17),(14,17),(15,19),(14,21),(12,20)], "skin")
    # Shirt torso and vest profile; shoulder/waist taper rather than a box.
    p.poly([(9,9),(14,9),(16,12),(15,18),(16,24),(10,25),(9,19),(8,13)], "ink")
    p.poly([(10,10),(13,10),(15,12),(14,17),(15,23),(11,24),(10,18),(9,13)], "shirt")
    p.poly([(10,10),(13,10),(14,12),(12,13),(10,12)], "shirt_light")
    p.poly([(11,12),(13,12),(13,20),(12,21),(11,19)], "shirt_shadow")
    p.poly([(8,11),(10,10),(11,12),(10,17),(11,23),(9,24),(8,18)], "navy_shadow")
    p.poly([(13,10),(15,11),(15,17),(14,22),(15,24),(13,24),(12,18),(13,14)], "navy")
    p.p((13,16), "brass")
    # Far shoulder strap is visible, but the far-hip satchel is occluded in right view.
    p.line([(14,10),(13,12),(12,14),(12,16)], "brown_dark")
    p.line([(14,10),(13,12),(12,14),(12,16)], "brown")
    if direction == "left":
        p.poly([(9,19),(12,19),(13,21),(12,24),(8,24),(8,21)], "ink")
        p.poly([(9,20),(12,20),(12,23),(9,23)], "brown")
        p.p((10,21), "brass")
    # Neck and clear one-eye profile, nose projects forward, swept dark hair.
    p.r((10,7,13,11), "ink"); p.r((11,8,12,10), "skin")
    p.poly([(10,3),(14,3),(16,5),(16,7),(15,9),(13,11),(10,10),(9,8),(9,5)], "ink")
    p.poly([(11,4),(14,4),(15,6),(15,8),(13,10),(11,9),(10,7),(10,5)], "skin")
    if direction == "right":
        p.poly([(14,6),(17,7),(15,8),(14,8)], "skin_light")
        p.p((14,7), "white"); p.p((14,8), "eye")
        p.p((13,9), "skin_shadow"); p.p((12,9), "ink_soft")
        p.poly([(9,5),(10,2),(13,1),(16,3),(17,5),(15,4),(13,4),(11,5)], "ink")
        p.line([(11,3),(13,2),(15,3)], "hair_lit")
    else:
        p.poly([(7,7),(10,6),(10,8),(9,8)], "skin_light")
        p.p((10,7), "white"); p.p((10,8), "eye")
        p.p((11,9), "skin_shadow"); p.p((12,9), "ink_soft")
        p.poly([(7,5),(8,3),(11,1),(14,2),(15,5),(12,4),(10,5),(9,6)], "ink")
        p.line([(9,3),(11,2),(13,3)], "hair_lit")


def render(direction: str, pose: str) -> Image.Image:
    p = Painter()
    if direction == "down":
        draw_front(p, pose)
    elif direction in ("left", "right"):
        draw_profile(p, direction, pose)
    else:
        # Rear view: same body scale and outfit, with hair/back vest and strap.
        draw_front(p, pose)
        d = p.d
        # Opaque rear-facing head/hair replaces facial pixels with hand-authored geometry.
        d.rectangle((8, 2, 16, 10), fill=rgb("ink"))
        d.polygon([(8,6),(8,4),(10,2),(14,1),(17,4),(17,7),(15,9),(14,10),(10,10)], fill=rgb("hair"))
        d.line([(9,5),(11,3),(14,3),(16,5)], fill=rgb("hair_lit"), width=1)
        d.rectangle((10,8,14,10), fill=rgb("skin"))
        d.polygon([(8,11),(10,10),(11,13),(12,14),(13,13),(14,10),(16,11),(15,17),(16,24),(13,25),(12,19),(11,25),(8,24),(9,17)], fill=rgb("ink"))
        d.polygon([(9,12),(11,12),(12,15),(13,12),(15,12),(14,18),(15,23),(13,24),(12,18),(11,24),(9,23),(10,18)], fill=rgb("navy"))
        d.line([(15,11),(14,13),(13,15),(12,17),(11,19)], fill=rgb("brown"), width=1)
    return p.im


def metrics(im: Image.Image) -> dict[str, object]:
    alpha = im.getchannel("A")
    bounds = alpha.getbbox()
    colors = im.getcolors(maxcolors=1_000_000) or []
    return {"alphaBounds": list(bounds) if bounds else None,
            "visibleHeight": bounds[3] - bounds[1] if bounds else 0,
            "paletteColorCount": len(colors), "transparentCorners": all(
                alpha.getpixel(pt) == 0 for pt in ((0,0),(23,0),(0,31),(23,31)))}


def audit_masters() -> list[dict[str, object]]:
    paths = sorted(MASTER_ROOT.rglob("*.png"))
    if len(paths) != 15:
        raise SystemExit(f"FAIL: expected 15 A01 master PNGs, found {len(paths)}")
    result = []
    for path in paths:
        im = Image.open(path)
        im.verify()
        im = Image.open(path); im.load()
        if im.mode != "RGBA":
            raise SystemExit(f"FAIL: master is not RGBA: {path}")
        bbox = im.getchannel("A").getbbox()
        result.append({"path": path.relative_to(ROOT).as_posix(),
                       "size": list(im.size), "mode": im.mode,
                       "alphaBounds": list(bbox) if bbox else None,
                       "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                       "visualQA": "NOT_PERFORMED_BY_RENDERER"})
    return result


def build_preview(images: list[tuple[str, Image.Image]]) -> None:
    # Review-only visual aid; never used by the game or treated as an asset source.
    scale = 12
    sheet = Image.new("RGBA", (4 * (24*scale+24) + 24, 32*scale + 70), (40, 42, 54, 255))
    d = ImageDraw.Draw(sheet)
    for i, (name, im) in enumerate(images):
        x = 24 + i*(24*scale+24)
        d.text((x, 12), f"{name} 24x32", fill=(245,235,210,255))
        enlarged = im.resize((24*scale, 32*scale), Image.Resampling.NEAREST)
        sheet.alpha_composite(enlarged, (x, 38))
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(PREVIEW, optimize=False)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="verify deterministic hashes of existing pilot outputs")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    records = []
    preview_items = []
    expected_outputs: dict[str, bytes] = {}
    for direction in ("down", "left", "right", "up"):
        im = render(direction, "neutral")
        path = OUT / direction / "frame-01.png"
        path.parent.mkdir(parents=True, exist_ok=True)
        encoded_png = io.BytesIO()
        im.save(encoded_png, format="PNG", optimize=False, compress_level=9)
        generated_bytes = encoded_png.getvalue()
        expected_outputs[direction] = generated_bytes
        if not args.check:
            path.write_bytes(generated_bytes)
        rec = {"assetId": f"motion:A01/basic/{direction}/frame-01",
               "ownerId": "A01", "sourceFile": path.relative_to(ROOT).as_posix(),
               "runtimeFile": f"public/game/assets/characters/motion/A01/basic/{direction}/frame-01.png",
               "action": "basic", "direction": direction, "frameIndex": 1,
               "pose": "neutral", "canvasSize": list(SIZE), "footAnchor": list(ANCHOR),
               **metrics(im), "sha256": hashlib.sha256(generated_bytes).hexdigest(),
               "qaStatus": "TECHNICAL_CANDIDATE_VISUAL_REVIEW_REQUIRED",
               "runtimeApproval": False,
               "provenance": "Deterministic hand-authored Pillow pixel geometry; no master pixels copied or cropped."}
        records.append(rec); preview_items.append((direction, im))
    manifest = {"schemaVersion": 1, "generator": "scripts/game-assets/a01-pipeline/render.py",
                "status": "ISOLATED_VISUAL_CANDIDATE", "canvasSize": list(SIZE),
                "footAnchor": list(ANCHOR), "palette": PALETTE,
                "referenceMasterAudit": audit_masters(), "frames": records}
    mp = OUT / "manifest.json"
    encoded = json.dumps(manifest, indent=2) + "\n"
    if args.check:
        if not mp.exists() or mp.read_text(encoding="utf-8") != encoded:
            raise SystemExit("FAIL: manifest is not reproducible; run without --check")
        for rec in records:
            path = ROOT / rec["sourceFile"]
            im = Image.open(path); im.load()
            if im.mode != "RGBA" or im.size != SIZE:
                raise SystemExit(f"FAIL: invalid PNG contract: {path}")
            if path.read_bytes() != expected_outputs[rec["direction"]]:
                raise SystemExit(f"FAIL: output differs from deterministic render: {path}")
            m = metrics(im)
            if not m["transparentCorners"] or m["visibleHeight"] != 29 or m["alphaBounds"][3] != ANCHOR[1]:
                raise SystemExit(f"FAIL: scale/anchor contract: {path} {m}")
        if len({r["sha256"] for r in records}) != len(records):
            raise SystemExit("FAIL: duplicate frame hashes")
        print("PASS: 4 unique RGBA frames; 24x32; 29px alpha height; exclusive foot anchor y=30; manifest hashes reproducible")
        return
    mp.write_text(encoded, encoding="utf-8")
    build_preview(preview_items)
    print(json.dumps({"frames": [{"path": r["sourceFile"], "sha256": r["sha256"],
                                  "alphaBounds": r["alphaBounds"], "height": r["visibleHeight"],
                                  "colors": r["paletteColorCount"]} for r in records],
                      "preview": PREVIEW.relative_to(ROOT).as_posix()}, indent=2))


if __name__ == "__main__":
    main()
