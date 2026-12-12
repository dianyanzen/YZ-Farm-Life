#!/usr/bin/env python3
"""Create one isolated decimated Banana Tree candidate from the immutable V3.1 master."""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

import bpy


def args_from_cli():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--tier", required=True)
    ap.add_argument("--ratio", type=float, required=True)
    ap.add_argument("--target-low", type=int, required=True)
    ap.add_argument("--target-high", type=int, required=True)
    ap.add_argument("--output-blend", type=Path, required=True)
    ap.add_argument("--output-glb", type=Path, required=True)
    ap.add_argument("--manifest", type=Path, required=True)
    return ap.parse_args(argv)


def digest_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def mesh_triangles(obj, depsgraph):
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    if mesh is None:
        return 0
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    evaluated.to_mesh_clear()
    return count


def scene_triangles():
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rows = []
    for obj in sorted(bpy.context.scene.objects, key=lambda item: item.name):
        if obj.type not in {"MESH", "CURVE"}:
            continue
        rows.append({"name": obj.name, "triangles": mesh_triangles(obj, depsgraph),
                     "component": obj.get("component", "unlabeled")})
    return rows


def convert_beveled_curves():
    curves = [obj for obj in bpy.context.scene.objects if obj.type == "CURVE"]
    if not curves:
        return 0
    bpy.ops.object.select_all(action="DESELECT")
    for obj in curves:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = curves[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.select_all(action="DESELECT")
    return len(curves)


def main():
    args = args_from_cli()
    if bpy.app.version[:2] != (4, 5):
        raise RuntimeError(f"Expected Blender 4.5, got {bpy.app.version_string}")
    if not (0.0 < args.ratio <= 1.0):
        raise ValueError("ratio must be in (0, 1]")
    source = Path(bpy.data.filepath).resolve()
    if not source.is_file():
        raise RuntimeError("Input blend must be saved before generating a LOD")
    source_hash = digest_file(source)
    before = scene_triangles()
    before_total = sum(item["triangles"] for item in before)
    converted_curves = convert_beveled_curves()
    bpy.context.view_layer.update()

    applied = []
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH":
            continue
        # Keep each object independent and retain component names/parent transforms.
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        modifier = obj.modifiers.new(name=f"EXPERIMENTAL_{args.tier}_Decimate", type="DECIMATE")
        modifier.decimate_type = "COLLAPSE"
        modifier.ratio = args.ratio
        try:
            modifier.delimit = {"MATERIAL", "SEAM", "SHARP", "UV"}
        except (AttributeError, TypeError):
            pass
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        applied.append(obj.name)

    bpy.context.view_layer.update()
    after = scene_triangles()
    after_total = sum(item["triangles"] for item in after)
    args.output_blend.parent.mkdir(parents=True, exist_ok=True)
    args.output_glb.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output_blend))

    bpy.ops.object.select_all(action="DESELECT")
    exportables = [obj for obj in bpy.context.scene.objects if obj.type in {"MESH", "EMPTY", "ARMATURE"}]
    for obj in exportables:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = next((obj for obj in exportables if obj.type == "MESH"), None)
    bpy.ops.export_scene.gltf(
        filepath=str(args.output_glb), export_format="GLB", use_selection=True,
        export_apply=True, export_texcoords=True, export_normals=True,
        export_materials="EXPORT", export_animations=True,
        export_frame_range=True, export_force_sampling=True,
        export_cameras=False, export_lights=False, export_yup=True,
    )

    manifest = {
        "status": "GENERATED_EXPERIMENTAL_CANDIDATE",
        "visualAcceptance": "NOT_REVIEWED",
        "tier": args.tier,
        "blenderVersion": bpy.app.version_string,
        "sourceBlend": str(source),
        "sourceBlendSha256": source_hash,
        "sourceTriangles": before_total,
        "targetTriangleRange": [args.target_low, args.target_high],
        "configuredDecimateRatio": args.ratio,
        "convertedBeveledCurveObjects": converted_curves,
        "decimatedMeshObjects": len(applied),
        "trianglesAfter": after_total,
        "withinTargetTriangleRange": args.target_low <= after_total <= args.target_high,
        "outputBlend": str(args.output_blend.resolve()),
        "outputGlb": str(args.output_glb.resolve()),
        "outputBlendSha256": digest_file(args.output_blend),
        "outputGlbSha256": digest_file(args.output_glb),
        "objectsBefore": before,
        "objectsAfter": after,
        "limitations": [
            "Triangle budget status is not visual acceptance.",
            "Inspect same-camera preview renders, silhouettes, UVs, GLB and game-size readability before retaining this LOD.",
            "The immutable V3.1 source master was opened read-only; all edits were saved to a separate output file.",
        ],
    }
    args.manifest.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({key: manifest[key] for key in ("status", "tier", "sourceTriangles", "trianglesAfter", "withinTargetTriangleRange", "outputGlbSha256")}, indent=2), flush=True)


if __name__ == "__main__":
    main()
