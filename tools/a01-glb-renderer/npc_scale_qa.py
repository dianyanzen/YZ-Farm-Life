"""Read-only source measurement for the five legacy NPC motion candidate packs."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from PIL import Image

OWNERS = ("A03", "A04", "C01", "C07", "C08")
DIRECTIONS = ("down", "left", "right", "up")
CATALOG = "game-assets/catalog/npc-motion-candidates.json"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def interval(rows):
    # Necessary nominal bbox range, not an exact rasterization or anatomy test.
    low = max((29 if r["frame_index"] == 1 else 28) / r["height"] for r in rows)
    high = min(min((30 if r["frame_index"] == 1 else 31) / r["height"],
                   20.5 / r["width"]) for r in rows)
    return low, high


def audit(root):
    root = root.resolve()
    catalog = json.loads((root / CATALOG).read_bytes())
    candidates = catalog["candidates"]
    expected = {f"motion:{a}/basic/{d}/frame-{i:02}": (a, d, i)
                for a in OWNERS for d in DIRECTIONS for i in range(3)}
    by_id = {r["assetId"]: r for r in candidates}
    require(len(candidates) == len(by_id) == 60 and set(by_id) == set(expected),
            "Unexpected NPC inventory")
    groups = {a: [] for a in OWNERS}
    hashes = set()
    for asset_id, (actor, direction, index) in expected.items():
        row = by_id[asset_id]
        require(row["ownerId"] == "legacy:" + actor and row["action"] == "basic"
                and row["direction"] == direction and row["frameIndex"] == index
                and row["targetCanvasSize"] == [24, 32] and row["footAnchor"] == [12, 30]
                and row["runtimeApproved"] is False, "Metadata mismatch: " + asset_id)
        path = row["sourcePath"]
        require(re.fullmatch(
            rf"game-assets/candidates/characters/npc-motion/{actor}/basic/{direction}/frame-{index:02}-[a-f0-9]{{16}}\.png",
            path) is not None, "Unexpected source path: " + asset_id)
        file = root / path
        require(file.resolve().is_relative_to(root) and file.stat().st_size <= 32*1024*1024,
                "Source outside bounds: " + asset_id)
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        require(digest == row["sha256"] and path.endswith(digest[:16] + ".png")
                and digest not in hashes, "Source hash or ownership mismatch: " + asset_id)
        hashes.add(digest)
        with Image.open(file) as im:
            require(im.format == "PNG" and max(im.size) <= 4096 and "A" in im.getbands()
                    and list(im.size) == row["sourceCanvasSize"], "PNG contract: " + asset_id)
            bounds = im.getchannel("A").point(lambda x: 255 if x > 50 else 0).getbbox()
            require(bounds is not None and list(bounds) == row["sourceAlphaBounds"],
                    "Alpha measurement drift: " + asset_id)
        w, h = bounds[2]-bounds[0], bounds[3]-bounds[1]
        scale = row["scale"]
        require(math.isfinite(scale) and math.isclose(scale, 29/h, rel_tol=1e-10),
                "Historical scale changed: " + asset_id)
        groups[actor].append({"asset_id": asset_id, "source": path, "sha256": digest,
                              "frame_index": index, "alpha_bounds": list(bounds),
                              "width": w, "height": h, "historical_scale": scale})
    owners = []
    for actor, rows in groups.items():
        lo, hi = interval(rows)
        scales = [r["historical_scale"] for r in rows]
        owners.append({"owner_id": actor, "frames": len(rows),
                       "historical_scale_min": min(scales), "historical_scale_max": max(scales),
                       "historical_scale_ratio": max(scales)/min(scales),
                       "nominal_scale_interval": [lo, hi],
                       "nominal_uniform_scale_feasible": lo <= hi,
                       "status": "REVIEW_REQUIRED" if lo <= hi else "BLOCKED_NOMINAL_BBOX_CONFLICT",
                       "records": rows})
    return {"status": "SOURCE_MEASUREMENTS_VERIFIED_REVIEW_REQUIRED", "frames": len(hashes),
            "owners": owners, "runtime_approved": 0, "visual_qa": "NOT_RUN",
            "limitations": ["Historical QA export bytes not assessed.",
                            "Nominal bbox interval is not a rasterized or anatomical verdict.",
                            "Owner-specific standing height and landmarks need visual calibration.",
                            "No candidate, registry, runtime or release mutation."]}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("root", type=Path)
    p.add_argument("report", type=Path)
    args = p.parse_args()
    root = args.root.resolve()
    report = args.report.resolve()
    require(not report.is_relative_to(root), "Report must be outside repository")
    result = audit(root)
    with report.open("x", encoding="utf-8") as f:
        json.dump(result, f, indent=2, allow_nan=False)
        f.write("\n")
    print("Verified source frames:", result["frames"])
    for owner in result["owners"]:
        print(owner["owner_id"], owner["status"], "historical ratio:",
              round(owner["historical_scale_ratio"], 3))
    print("No runtime approval.")


if __name__ == "__main__":
    main()
