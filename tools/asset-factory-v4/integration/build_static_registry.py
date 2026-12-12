"""Adapt reviewed existing-instance contracts to the Docker-only registry."""
import argparse
import json
from pathlib import Path

from registry_queue import atomic_write, validate_registry

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("contracts", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
contracts = json.loads(args.contracts.read_text(encoding="utf-8-sig"))
assets = []
for candidate in contracts["candidates"]:
    ident, digest = candidate["assetId"], candidate["sourceSha256"]
    width, height = candidate["sourceCanvas"]
    scale_x, scale_y = candidate["worldScale"]
    selector = candidate["placementSelector"]
    assets.append({
        "assetId": ident, "category": candidate["assetCategory"],
        "sourcePath": candidate["sourceFile"], "sourceSha256": digest,
        "status": "TECHNICAL_PASS_RUNTIME_REGISTRY_REVIEW_REQUIRED",
        "classification": "FAST_TRACK", "ownerApproved": False,
        "baselineUsage": "ALREADY_USED_IN_LEGACY_NOT_NEW_VISUAL_IMPROVEMENT",
        "match": {"legacyAsset": selector["asset"], "x": selector["x"], "y": selector["y"], "location": "field"},
        "delivery": {"path": f"assets/{ident}/{digest[:16]}/frame-000.png", "sha256": digest,
                     "frameWidth": width, "frameHeight": height, "origin": {"x": 0.5, "y": 1},
                     "displaySizeLogical": {"width": round(width * scale_x, 8), "height": round(height * scale_y, 8)}},
        "spatial": {"collisionPolicy": "existing", "depthPolicy": "ground-y", "expectedDepth": candidate["depth"],
                    "depthAnchor": candidate["depthAnchor"], "groundAnchor": candidate["groundAnchor"],
                    "geometryPolicy": candidate["geometryPolicy"]},
        "animation": {"status": "NOT_APPLICABLE", "reason": "Static existing decoration; no whole-PNG deformation"},
        "evidence": {"sourceCommit": contracts["sourceCommit"],
                     "technicalQa": "source hash, dimensions and instance contract recorded",
                     "runtimeIntegration": "PENDING_ACTUAL_DOCKER_CAPTURE", "visualApproval": "OWNER_APPROVAL_REQUIRED"},
    })
registry = {"schemaVersion": 1, "scope": "LOCAL_DOCKER_ONLY", "ownerApproved": False,
            "purpose": "Two existing Legacy instances exercise generic admission; identical source bytes do not establish visual improvement.",
            "assets": assets}
validate_registry(registry)
atomic_write(args.output, (json.dumps(registry, indent=2) + "\n").encode("utf-8"))
print(json.dumps({"status": "REGISTRY_CONTRACT_VALID", "assets": len(assets)}))
