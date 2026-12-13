"""Refresh the measured PSL-02 package section without erasing archived V4 evidence."""
import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MATRIX = ROOT / "docs/3d/ASSET_INTEGRATION_MATRIX.json"
DISPOSITION = ROOT / "docs/game-dev/PSL02_ASSET_DISPOSITION_20261208.json"
PACKAGE = ROOT / "public/game/hd-psl02"
LAB = ROOT / "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def slot(html, key):
    return json.loads(html.split(f"const {key}=", 1)[1].split(";", 1)[0])


def verify(path, expected):
    require(sha(path) == expected, f"Digest mismatch {path}")
    with Image.open(path) as image:
        require(image.format == "PNG" and image.n_frames == 1, str(path))
        image.verify()
        return list(image.size)


def inspect_art(path, digest):
    """Measure full, hash-verified PNGs without assigning a gameplay pivot or collision."""
    pixels = verify(path, digest)
    with Image.open(path) as image:
        require(image.mode in ("RGB", "RGBA"), f"Unexpected color mode {path}")
        image.load()
        if image.mode == "RGBA" or "transparency" in image.info:
            alpha = (image if image.mode == "RGBA" else image.convert("RGBA")).getchannel("A")
            bounds = alpha.point([0] * 32 + [255] * 224).getbbox()
            require(bounds, f"No visible artwork {path}")
            box = list(bounds)
        else:
            box = [0, 0, *pixels]
        return {"mode": image.mode, "boundsAlpha32": box}, pixels


def source_metadata(directory, master):
    asset = master["assetId"]
    geometry, size = inspect_art(directory / master["sourceFile"], master["sourceSHA256"])
    require(size == master["canvasSize"], asset)
    for declared in (master.get("visibleAlphaBoundsThreshold32"), master["qa"].get("alphaBoundsThreshold32")):
        if declared is not None:
            require(geometry["boundsAlpha32"] == declared, f"Source alpha bounds drift {asset}")
    require(master["ownerId"] and master["variant"] and master["provenance"], f"Incomplete identity {asset}")
    result = {"variant": master["variant"], **geometry}
    if "candidateFile" in master:
        candidate, pixels = inspect_art(directory / master["candidateFile"], master["candidateSHA256"])
        result["candidate"] = {"file": master["candidateFile"], "sha256": master["candidateSHA256"],
                               "pixels": pixels, **candidate}
    return result, size


def character():
    directory = PACKAGE / "assets/frames"
    manifest = read(directory / "manifest.json")
    require(manifest["anchor_px"] == [256, 448], "Unexpected A01 pivot")
    frames = manifest["frames"]
    require({p.name for p in directory.glob("*.png")} == {f["file"] for f in frames}, "Unlisted A01 frame")
    require(len({f["sha256"] for f in frames}) == len(frames) == 80, "Duplicate or missing A01 frame")
    groups = defaultdict(list)
    for frame in frames:
        path = directory / frame["file"]
        require(verify(path, frame["sha256"]) == [512, 512], str(path))
        with Image.open(path) as image:
            box = list(image.getchannel("A").getbbox())
        require(box == frame["alpha_bounds"], f"Bounds mismatch {path}")
        groups[frame["clip"], frame["direction"]].append((frame["index"], box))
    results = {}
    for clip, count in [("Idle_9", 4), ("Walking", 8), ("Running", 8)]:
        for direction in ("front", "back", "left", "right"):
            group = sorted(groups[clip, direction])
            require([n for n, box in group] == list(range(count)), f"Gap {clip} {direction}")
            results[f"{clip}/{direction}"] = {
                "heightWorldPx": [round((b-t)*58/331, 2) for _, (_, t, _, b) in group],
                "bottomToPivotWorldPx": [round((448-b)*58/331, 2) for _, (_, _, _, b) in group],
            }
    return {"manifest": "assets/frames/manifest.json", "manifestSha256": sha(directory / "manifest.json"),
            "individualPNGs": len(frames), "pivotPx": manifest["anchor_px"], "clipSeconds": manifest["durations"],
            "limits": "Alpha bounds in frame order. Airborne poses and foot sliding require motion review.",
            "groups": results}


def scenery(html):
    zones = html.split("const sceneryZones=", 1)[1].split(";", 1)[0]
    result = defaultdict(list)
    for name, x, y in re.findall(r'\["([\w-]+)",([\d.]+),([\d.]+)\]', zones):
        result[name].append([round(float(x)*40, 2), round(float(y)*40, 2)])
    require(sum(map(len, result.values())) == 30, "Check scenery schema")
    return result


SURFACES = {
    "grass": "world and westBankCrown", "bank": "D.water and westBankFace",
    "lush": "lushZones", "yard": "yardLandings", "road": "D.roads[0..1]",
    "village-road": "D.roads[2..3]", "shoulder": "D.roads", "water": "D.water",
    "footpath": "core.footpath",
}
FIXTURES = {
    "closed": ("paintIrrigationFixture", "tapPipeEnd", [854, 1030], .019),
    "open": ("paintIrrigationFixture", "tapPipeEnd", [854, 1041], .019),
    "ribbon": ("paintGardenIrrigation", "irrigationSource - [2,0]", None, None),
    "elbow": ("paintRiverSupply", "tankInlet + [4,0]", [955, 835], .008),
    "ripple": ("paintRiverSupply", "riverIntake + [2,0]", [656, 600], "0.0043 +/- 0.00055"),
}


def measure(html, masters, lab):
    world = slot(html, "D")
    require(world == slot(lab, "D"), "Packaged scene differs from Lab")
    objects = {o[0]: o[2:] for o in world["objects"]}
    placements = scenery(html)
    solid = set(json.loads(html.split("const SOLID_SCENERY=new Set(", 1)[1].split(");", 1)[0]))
    actual = {}
    for key in ("codexCandidateRows", "codexSurfaceRows", "irrigationAssetRows"):
        lab_rows = {row["id"]: row for row in slot(lab, key)}
        for r in slot(html, key):
            asset = r.get("assetId", r["id"])
            if asset in ("tank-stand-01", "water-tank-01"):
                continue
            require(asset in masters and asset not in actual, asset)
            owner = r.get("owner", r["id"])
            folder = "irrigation" if key == "irrigationAssetRows" else "codex"
            file = f"assets/{folder}/" + r["file"]
            item = actual[asset] = {"slot": owner, "file": file, "sha256": r["sha256"],
                                    "pixels": verify(PACKAGE / file, r["sha256"])}
            if folder == "irrigation":
                master = masters[asset]
                require(r["sourceSHA256"] == master.get("candidateSHA256", master["sourceSHA256"]), asset)
                consumer, origin, pivot, scale = FIXTURES[owner]
                item.update(kind="fixture", consumer=consumer, origin=origin, pivotPx=pivot, internalScale=scale,
                            sourceCanvas=r["canvas"], state=owner)
                if "candidateFile" in master:
                    item.update(derivative=master["candidateFile"], derivativeSHA256=master["candidateSHA256"])
                continue
            raw = lab_rows[r["id"]]
            require(raw["owner"] == owner and raw["file"] == r["file"], f"Binding drift {asset}")
            master = masters[asset]
            verify(LAB.parent / file, raw["sha256"])
            require(item["pixels"] == r["canvas"], f"Packaged size drift {asset}")
            if key == "codexSurfaceRows":
                require(raw["sha256"] == master["candidateSHA256"], asset)
                item.update(derivative=master["candidateFile"], derivativeSHA256=master["candidateSHA256"])
                item.update(kind="surface", consumer="artMaterial", mask=SURFACES[owner], periodWorldPx=r["period"]*2)
                if owner == "footpath" and "paintFarmTrail(ctx)" not in html:
                    item["withheld"] = "No trail draw call"
                continue
            require(raw["sha256"] == master["sourceSHA256"], asset)
            l, t, right, b = r["bounds"]
            k = min(r["maxW"]/(right-l), r["maxH"]/(b-t))*2
            item.update(visibleWorldPx=[round((right-l)*k, 2), round((b-t)*k, 2)],
                        pivotPx=[(l+right)/2, b])
            if owner.startswith("ambient-"):
                item.update(kind="ambient", consumer="paintAmbientFauna", path="ambientActorPositions(t)")
                if f'id==="{owner}"||!visibleAmbient' in html:
                    item["withheld"] = "Explicit renderer exclusion"
            elif owner in placements:
                item.update(kind="scenery", consumer="paintReviewProp", anchorsWorldPx=placements[owner],
                            collision="solid lower alpha" if owner in solid else "none")
                if len(placements[owner]) > 1:
                    item["issue"] = "Repeated owner. Needs independent per-instance artwork."
            else:
                parent, ratio = {"home-pot": ("home", .93), "shed-woodpile": ("shed", .13)}.get(owner, (owner, .5))
                x, y, w, h, role = objects[parent]
                item.update(kind="object", consumer="drawReviewProp", role=role, footprintTiles=[x, y, w, h],
                            anchorsWorldPx=[[round((x+w*ratio)*40, 2), (y+h)*40-4]], depthWorldPx=(y+h)*40)
                if parent != owner:
                    item.update(attachedTo=parent, collision="parent footprint only")
                elif role == "building":
                    item["collision"] = "building box"
    return actual


def classify(asset, runtime):
    if runtime:
        if "withheld" in runtime or "issue" in runtime:
            return "NEEDS_REPAIR"
        return "QA_CANDIDATE"
    family = asset.split("-")[0]
    if family == "INT":
        return "INTERIOR"
    if family in ("ANI", "FX", "TLS"):
        return "FUTURE_FEATURE"
    if asset in ("LST-04", "LST-04-v2", "PSL02-WO-407", "PSL02-WO-408"):
        return "ALTERNATIVE"
    return "NEEDS_METADATA"


def audit():
    prior = read(DISPOSITION)
    source = ROOT / prior["sourceManifest"]
    catalog = read(source)["assets"]
    masters = {a["assetId"]: a for a in catalog}
    require(len(catalog) == len(masters) == len(prior["assets"]) == 251, "Check intake denominator")
    require({r["assetId"] for r in prior["assets"]} == set(masters), "Intake identity mismatch")
    digests = [m[k] for m in catalog for k in ("sourceSHA256", "candidateSHA256") if k in m]
    require(len(digests) == len(set(digests)), "Duplicate master or candidate bytes")
    require(all(("candidateSHA256" in m) == ("candidateFile" in m) for m in catalog), "Incomplete derivative")
    html = (PACKAGE / "index.html").read_text(encoding="utf-8")
    lab = LAB.read_text(encoding="utf-8")
    actual = measure(html, masters, lab)
    rows = []
    for row in prior["assets"]:
        asset = row["assetId"]
        m = masters[asset]
        require(row["sourceSHA256"] == m["sourceSHA256"] and row["sourceFile"] == m["sourceFile"], asset)
        require(row["ownerId"] == m["ownerId"], f"Owner drift {asset}")
        metadata, size = source_metadata(source.parent, m)
        slot_info = actual.get(asset)
        if slot_info and "derivative" in slot_info:
            candidate = metadata["candidate"]
            require((slot_info["derivative"], slot_info["derivativeSHA256"]) ==
                    (candidate["file"], candidate["sha256"]), f"Unverified derivative {asset}")
        rows.append({"assetId": asset, "owner": m["ownerId"], "function": m["name"],
                     "source": m["sourceFile"], "sha256": m["sourceSHA256"], "pixels": size, "art": metadata,
                     "class": classify(asset, slot_info), "runtime": slot_info})
    return {
        "scope": "Package inspection only. QA_CANDIDATE indicates technical use, not visual acceptance.",
        "sourceManifestLfSha256": hashlib.sha256(source.read_bytes().replace(b"\r\n", b"\n")).hexdigest(),
        "artMeasurements": {"masters": len(masters), "candidates": len(digests) - len(masters),
                            "boundsAlpha32": "Source pixels with alpha >= 32, left/top inclusive and right/bottom exclusive. Bounds do not define pivots or footprints.",
                            "limits": "Candidate files are independent of runtime admission. NEEDS_METADATA still requires a verified placement contract."},
        "sourceManifest": prior["sourceManifest"], "labSha256": sha(LAB),
        "runtime": "public/game/hd-psl02/index.html", "runtimeSha256": sha(PACKAGE / "index.html"),
        "packageSourceSha": read(PACKAGE / "runtime-source-manifest.json")["sourceSha"],
        "sameSceneryAnchorsAsLab": scenery(lab) == scenery(html),
        "inventory": dict(Counter(row["class"] for row in rows)),
        "unboundClasses": ["NEEDS_METADATA", "INTERIOR", "FUTURE_FEATURE", "ALTERNATIVE", "NOT_RELEVANT"],
        "controller": "scripts/game-assets/audit-psl02-integration.py",
        "packageBindings": len(actual), "drawEligible": sum("withheld" not in r for r in actual.values()),
        "defaults": {
            "units": "40 world px per tile, 2 world px per internal unit. Source paths relative to manifest. Runtime files relative to package.",
            "object": "Authored orientation. Base aligned, depth sorted, lower-alpha collision unless overridden. Static.",
            "scenery": "Authored orientation. Anchor Y sets draw depth. Lower-alpha collision only where marked. Static.",
            "surface": "Ground layer. Tile repeat follows named mask. No independent solid footprint.",
            "fixture": "Anchor expressions in internal units. Faucet and tank use object footprints. Ground effects are passable.",
            "ambient": "Above scenery. No footprint. Camera-culled translation, reduced motion supported.",
            "evidence": "Verified PNG and SHA-256. Binding and placement come from renderer declarations. Per-instance in-game visual and functional acceptance pending.",
            "unbound": "No verified package placement, size, orientation, collision, layer or state. See provisional scale and visual triage in docs/game-dev/PSL02_ASSET_DISPOSITION_20261208.json.",
        },
        "A01": character(), "assets": rows,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    matrix = read(MATRIX)
    require(matrix["schemaVersion"] == 2, "Review ledger schema before regenerating")
    package = audit()
    rows = {row.pop("assetId"): row for row in package.pop("assets")}
    intake = [row for row in matrix["assets"] if row["intakeRow"] is not None]
    require(len(intake) == len(rows) and {r["assetId"] for r in intake} == set(rows), "Ledger drift")
    for entry in intake:
        current = rows[entry["assetId"]]
        current["intakePathMatch"] = current["source"] == entry["sourceFile"]
        history = [binding["sha256"] for binding in entry["runtime"]]
        if history:
            hashes = {current["sha256"]}
            if current["runtime"]:
                hashes.add(current["runtime"].get("derivativeSHA256"))
            current["priorLoadMatchesMasterOrDerivative"] = all(h in hashes for h in history)
        entry["hdPackage"] = current
    matrix["hdPackageAudit"] = package
    data = json.dumps(matrix, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(MATRIX.read_text(encoding="utf-8") == data, "Stale package matrix")
    else:
        MATRIX.write_text(data, encoding="utf-8", newline="\n")
    print(matrix["hdPackageAudit"]["inventory"])
