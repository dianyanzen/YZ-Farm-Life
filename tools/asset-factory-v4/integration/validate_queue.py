"""Exercise real static source admissions, cache, rollback and rejection paths."""
import argparse
import copy
import json
from pathlib import Path
import tempfile

from registry_queue import apply, rollback, sha

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--registry", type=Path, required=True)
parser.add_argument("--source-root", type=Path, required=True)
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()
results = []
with tempfile.TemporaryDirectory(prefix="yz-registry-validation-") as folder:
    base = Path(folder)
    package = base / "package"
    package.mkdir()
    (package / "build-identity.json").write_text(json.dumps({"scope": "LOCAL_DOCKER_ONLY"}))
    sentinel = package / "unrelated-sentinel.txt"
    sentinel.write_text("retain unrelated package bytes")
    sentinel_hash = sha(sentinel)
    first = apply(args.registry, args.source_root, package)
    assert len(first["copied"]) == 2
    second = apply(args.registry, args.source_root, package)
    assert len(second["cached"]) == 2 and not second["copied"]
    results.extend(["two actual Legacy source PNGs admitted with verified hash/dimensions",
                    "second admission reuses hash-verified immutable bytes"])
    current = package / "lab/asset-factory-v4/runtime-registry/registry.json"
    baseline_hash = sha(current)
    variant = json.loads(args.registry.read_text())
    variant["validationRevision"] = 2
    candidate = base / "candidate.json"
    candidate.write_text(json.dumps(variant))
    apply(candidate, args.source_root, package)
    assert sha(current) != baseline_hash
    rollback(package, baseline_hash)
    assert sha(current) == baseline_hash
    results.append("atomic registry activation and checksum-validated lastgood rollback")
    for name, mutate in [
        ("source traversal rejected", lambda item: item.update(sourcePath="../escape.png")),
        ("source hash mismatch rejected", lambda item: item.update(sourceSha256="0" * 64)),
        ("destination traversal rejected", lambda item: item["delivery"].update(path="../escape.png")),
        ("false owner approval rejected", lambda item: item.update(ownerApproved=True)),
        ("new physics policy rejected", lambda item: item["spatial"].update(collisionPolicy="image-bounds")),
    ]:
        invalid = copy.deepcopy(json.loads(args.registry.read_text()))
        mutate(invalid["assets"][0])
        candidate.write_text(json.dumps(invalid))
        try:
            apply(candidate, args.source_root, package)
        except (ValueError, FileNotFoundError):
            results.append(name)
        else:
            raise AssertionError(name)
        assert sha(current) == baseline_hash
    (package / "build-identity.json").write_text(json.dumps({"scope": "PRODUCTION"}))
    try:
        apply(args.registry, args.source_root, package)
    except ValueError:
        results.append("non-Docker package rejected")
    else:
        raise AssertionError("Production target accepted")
    assert sha(sentinel) == sentinel_hash
    results.append("unrelated sentinel and active registry preserved across rejection")
report = {"status": "TECHNICAL_PASS_RUNTIME_REVIEW_REQUIRED", "realSourceAssets": 2,
          "checks": results, "ownerApproved": False,
          "limitations": "Temporary package validation does not establish actual Phaser playback or visual approval."}
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps(report, indent=2))
