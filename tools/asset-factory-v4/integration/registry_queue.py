"""Hash-checked, incremental local Docker registry admission and rollback.

Asset bytes use immutable content-addressed paths. Activation changes one small
registry pointer atomically. No production tree or unrelated package file is
modified or deleted.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import tempfile

from PIL import Image

SUBTREE = Path("lab/asset-factory-v4/runtime-registry")


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def bytes_sha(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def confined(root: Path, relative: str) -> Path:
    posix = PurePosixPath(relative)
    if posix.is_absolute() or ".." in posix.parts or ":" in relative or "\\" in relative:
        raise ValueError(f"Invalid relative path: {relative}")
    target = (root / relative).resolve()
    if not target.is_relative_to(root.resolve()):
        raise ValueError(f"Path escaped allowed root: {relative}")
    return target


def atomic_write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".staged-", delete=False) as f:
        temporary = Path(f.name)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    try:
        os.replace(temporary, path)
    finally:
        if temporary.exists():
            temporary.unlink()


def package_target(package: Path) -> Path:
    identity = json.loads((package / "build-identity.json").read_text(encoding="utf-8-sig"))
    if identity.get("scope") != "LOCAL_DOCKER_ONLY":
        raise ValueError("Package requires a LOCAL_DOCKER_ONLY build identity")
    return confined(package, SUBTREE.as_posix())


def validate_registry(registry: dict) -> None:
    if registry.get("schemaVersion") != 1 or not isinstance(registry.get("assets"), list):
        raise ValueError("Unsupported registry schema")
    seen = set()
    for asset in registry["assets"]:
        ident = asset["assetId"]
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79}", ident) or ident in seen:
            raise ValueError("Invalid or duplicate assetId")
        seen.add(ident)
        digest = asset["sourceSha256"]
        if not re.fullmatch(r"[a-f0-9]{64}", digest):
            raise ValueError("Invalid source SHA-256")
        delivery = asset["delivery"]
        required = f"assets/{ident}/{digest[:16]}/frame-000.png"
        if delivery["path"] != required or delivery["sha256"] != digest:
            raise ValueError("Delivery path/hash must be content-addressed")
        if asset.get("ownerApproved") is not False:
            raise ValueError("Experimental admission must not claim owner approval")
        if asset.get("classification") not in {"FAST_TRACK", "QUICK_REPAIR", "STYLE_CONVERSION", "ANIMATION_UPGRADE", "FULL_PRODUCTION", "REJECTED"}:
            raise ValueError("Unknown classification")
        if asset["classification"] == "REJECTED":
            raise ValueError("Rejected assets cannot enter the registry")
        match = asset["match"]
        if match.get("location") != "field" or not isinstance(match.get("legacyAsset"), str):
            raise ValueError("Pilot registry currently admits explicit field prop matches only")
        for key in ("x", "y"):
            if not isinstance(match.get(key), (int, float)) or not 0 <= match[key] <= (640 if key == "x" else 320):
                raise ValueError("Match coordinate outside field bounds")
        display = delivery["displaySizeLogical"]
        if not 0 < display["width"] <= 256 or not 0 < display["height"] <= 256:
            raise ValueError("Invalid pilot display size")
        if delivery["origin"] != {"x": 0.5, "y": 1}:
            raise ValueError("Static pilot requires a fixed center-bottom origin")
        if asset["spatial"]["collisionPolicy"] != "existing" or asset["spatial"]["depthPolicy"] != "ground-y":
            raise ValueError("Admission must retain model collision and foot-depth policy")


def apply(registry_path: Path, source_root: Path, package: Path) -> dict:
    raw = registry_path.read_bytes()
    registry = json.loads(raw.decode("utf-8-sig"))
    validate_registry(registry)
    target = package_target(package)
    staged = []
    for asset in registry["assets"]:
        source = confined(source_root, asset["sourcePath"])
        if sha(source) != asset["sourceSha256"]:
            raise ValueError(f"Source SHA-256 changed: {asset['assetId']}")
        with Image.open(source) as image:
            image.load()
            if image.format != "PNG" or image.size != (asset["delivery"]["frameWidth"], asset["delivery"]["frameHeight"]):
                raise ValueError(f"Source format/dimensions mismatch: {asset['assetId']}")
            if image.convert("RGBA").getchannel("A").getbbox() is None:
                raise ValueError(f"Empty alpha: {asset['assetId']}")
        destination = confined(target, asset["delivery"]["path"])
        staged.append((asset, source, destination))
    # Complete all source checks before any write. Previously active immutable
    # assets remain present even if a later staging operation fails.
    cached, copied = [], []
    for asset, source, destination in staged:
        if destination.exists():
            if sha(destination) != asset["sourceSha256"]:
                raise ValueError("Immutable package asset has unexpected bytes")
            cached.append(asset["assetId"])
        else:
            atomic_write(destination, source.read_bytes())
            if sha(destination) != asset["sourceSha256"]:
                raise ValueError("Staged bytes failed checksum")
            copied.append(asset["assetId"])
    active = target / "registry.json"
    previous = None
    if active.exists():
        old = active.read_bytes()
        previous = bytes_sha(old)
        atomic_write(target / "lastgood" / f"{previous}.json", old)
    atomic_write(active, raw)
    return {"status": "TECHNICAL_PASS_RUNTIME_REVIEW_REQUIRED", "registrySha256": sha(active),
            "previousRegistrySha256": previous, "copied": copied, "cached": cached,
            "scope": "LOCAL_DOCKER_ONLY", "ownerApproved": False}


def rollback(package: Path, digest: str) -> dict:
    if not re.fullmatch(r"[a-f0-9]{64}", digest):
        raise ValueError("Invalid snapshot SHA-256")
    target = package_target(package)
    snapshot = target / "lastgood" / f"{digest}.json"
    if sha(snapshot) != digest:
        raise ValueError("Rollback snapshot checksum mismatch")
    registry = json.loads(snapshot.read_text(encoding="utf-8-sig"))
    validate_registry(registry)
    for asset in registry["assets"]:
        if sha(confined(target, asset["delivery"]["path"])) != asset["sourceSha256"]:
            raise ValueError("Rollback asset bytes missing or changed")
    atomic_write(target / "registry.json", snapshot.read_bytes())
    return {"status": "ROLLED_BACK_LOCAL_DOCKER_REGISTRY", "registrySha256": digest}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("apply", "rollback"))
    parser.add_argument("--registry", type=Path)
    parser.add_argument("--source-root", type=Path)
    parser.add_argument("--package-root", type=Path, required=True)
    parser.add_argument("--snapshot")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    if args.action == "apply":
        if not args.registry or not args.source_root:
            parser.error("apply requires --registry and --source-root")
        result = apply(args.registry, args.source_root, args.package_root)
    else:
        result = rollback(args.package_root, args.snapshot)
    value = json.dumps(result, indent=2) + "\n"
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(value, encoding="utf-8")
    print(value)
