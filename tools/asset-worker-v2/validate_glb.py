#!/usr/bin/env python3
"""Import the exported GLB into Blender and verify the separate asset groups."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import bpy


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--glb", type=Path, required=True)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args(argv)
    glb = args.glb.resolve()
    if not glb.is_file():
        raise FileNotFoundError(glb)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    names = {obj.name for obj in meshes}
    required = {
        "BANANA_TREE_V2_Pseudostem",
        "BANANA_TREE_V2_Source_Detail_Relief",
        "Leaf_01_Upper_Left",
        "BANANA_TREE_V2_Fruit_1_01",
        "BANANA_TREE_V2_Blossom_Heart",
    }
    missing = sorted(required - names)
    if missing:
        raise RuntimeError(f"GLB import is missing expected mesh groups: {missing}")
    images = [image.name for image in bpy.data.images if image.source == "FILE"]
    materials = [material.name for material in bpy.data.materials]
    if not images:
        raise RuntimeError("GLB imported without its source texture")
    result = {
        "status": "PASS",
        "glb": glb.name,
        "blenderVersion": bpy.app.version_string,
        "meshObjectCount": len(meshes),
        "materialCount": len(materials),
        "imageCount": len(images),
        "sourceReliefImported": "BANANA_TREE_V2_Source_Detail_Relief" in names,
        "pseudostemImported": "BANANA_TREE_V2_Pseudostem" in names,
        "leafMeshImported": "Leaf_01_Upper_Left" in names,
        "bananaFruitImported": "BANANA_TREE_V2_Fruit_1_01" in names,
        "blossomImported": "BANANA_TREE_V2_Blossom_Heart" in names,
        "imageNames": images,
    }
    report_path = args.report.resolve() if args.report else glb.parent / "qa" / "glb-import-report.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    result["reportFile"] = str(report_path)
    print("GLB_IMPORT_QA " + json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
