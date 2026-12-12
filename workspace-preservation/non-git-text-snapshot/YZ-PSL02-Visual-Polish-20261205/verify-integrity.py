"""Verify a PSL-02 review bundle against its preserved input."""
import argparse
import hashlib
import json
from pathlib import Path
import re


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inventory(root):
    return {p.relative_to(root).as_posix(): digest(p.read_bytes())
            for p in root.rglob("*") if p.is_file()}


def check(baseline, review):
    before, after = inventory(baseline), inventory(review)
    entry = "lab/psl02/index.html"
    asset_dir = "lab/psl02/assets/procedural/"
    replacements = {"material-road.png", "material-water.png"}
    additions = {"faucet.png", "tank.png", "tree1.png", "tree2.png", "tree3.png", "tree4.png", "material-bridge.png",
                 "nursery.png", "compost.png", "shed-woodpile.png", "home-pot.png"}
    assert len(before) == 445
    assert not before.keys() - after.keys()
    assert after.keys() - before.keys() == {asset_dir + name for name in additions}
    assert {p for p in before if before[p] != after[p]} == {entry, *(asset_dir + name for name in replacements)}
    core = re.compile(rb"const core=\(function core\(\)\{.*?\}\)\(\);", re.S)
    original_core = core.search((baseline / entry).read_bytes()).group()
    output = (review / entry).read_bytes()
    assert original_core == core.search(output).group()
    rows = json.loads(re.search(rb'const rows=(\[\{"file":[^\n]+?\]);if\(rows\.length!==', output).group(1))
    assert len(rows) == len({row["sha256"] for row in rows}) == 352
    assert all(after[asset_dir + row["file"]] == row["sha256"] for row in rows)
    extras = [row for row in rows if row["file"] in additions]
    expected_owners = {"faucet": "faucet", "tank": "tank", "tree1": "tree1", "tree2": "tree2",
                       "tree3": "tree3", "tree4": "tree4", "material-bridge": "deck",
                       "nursery": "nursery", "compost": "compost", "shed-woodpile": "shed-woodpile", "home-pot": "home-pot"}
    assert {Path(row["file"]).stem: row["owner"] for row in extras} == expected_owners
    return {
        "status": "PACKAGE_INTEGRITY_PASS",
        "source_revision": "6f5648245aa960ab388d63bb03d5067c23e4a3d2",
        "baseline_files": len(before),
        "candidate_files": len(after),
        "unchanged_files": len(before) - len(replacements) - 1,
        "runtime_manifest_rows": len(rows),
        "runtime_html_sha256": after[entry],
        "core_sha256": digest(original_core),
        "replaced_assets": sorted(replacements),
        "additional_assets": sorted(extras, key=lambda row: row["file"]),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("baseline", type=Path)
    parser.add_argument("review", type=Path)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    result = check(args.baseline, args.review)
    with args.evidence.open("x", encoding="utf-8") as stream:
        json.dump(result, stream, indent=2)
        stream.write("\n")
    print(json.dumps({"status": result["status"], "files": result["candidate_files"], "evidence": str(args.evidence)}))

