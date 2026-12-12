#!/usr/bin/env python3
"""Clean-scene Blender 4.5 GLB round-trip and structural validation for Banana V3."""
from __future__ import annotations

import argparse
import json
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--glb", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    return parser.parse_args(argv)


def parse_glb_json(path: Path):
    with path.open("rb") as handle:
        header = handle.read(12)
        if len(header) != 12 or header[:4] != b"glTF":
            raise RuntimeError("Not a binary glTF (GLB)")
        version, length = struct.unpack_from("<II", header, 4)
        if version != 2 or length != path.stat().st_size:
            raise RuntimeError(f"Invalid GLB header: version={version}, headerBytes={length}")
        chunk_length, chunk_type = struct.unpack("<II", handle.read(8))
        if chunk_type != 0x4E4F534A:
            raise RuntimeError("GLB first chunk is not JSON")
        return json.loads(handle.read(chunk_length).decode("utf-8").rstrip(" \t\r\n\x00"))


def main():
    args = cli_args()
    if bpy.app.version[:2] != (4, 5):
        raise RuntimeError(f"Expected Blender 4.5, got {bpy.app.version_string}")
    glb = args.glb.resolve()
    glb_doc = parse_glb_json(glb)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    objects = [obj for obj in bpy.context.scene.objects]
    meshes = [obj for obj in objects if obj.type == "MESH"]
    materials = list(bpy.data.materials)
    images = list(bpy.data.images)
    if not meshes:
        raise RuntimeError("GLB imported no mesh objects")
    minimum = Vector((float("inf"),)*3)
    maximum = Vector((float("-inf"),)*3)
    mesh_rows = []
    missing_uv = []
    triangle_total = 0
    for obj in meshes:
        mesh = obj.data
        triangle_total += sum(max(0, len(poly.vertices)-2) for poly in mesh.polygons)
        has_texture = any(mat and mat.use_nodes and any(node.type == "TEX_IMAGE" and node.image for node in mat.node_tree.nodes) for mat in mesh.materials)
        if not mesh.uv_layers and has_texture:
            missing_uv.append(obj.name)
        for corner in obj.bound_box:
            point = obj.matrix_world @ Vector(corner)
            minimum = Vector((min(minimum[i], point[i]) for i in range(3)))
            maximum = Vector((max(maximum[i], point[i]) for i in range(3)))
        mesh_rows.append({"name": obj.name, "vertices": len(mesh.vertices), "faces": len(mesh.polygons),
                          "triangles": sum(max(0, len(poly.vertices)-2) for poly in mesh.polygons),
                          "uvLayers": [layer.name for layer in mesh.uv_layers],
                          "materials": [mat.name if mat else None for mat in mesh.materials]})
    dimensions = [round(float(maximum[i]-minimum[i]), 6) for i in range(3)]
    material_rows = []
    for mat in materials:
        referenced = []
        if mat.use_nodes:
            referenced = [node.image.name for node in mat.node_tree.nodes if node.type == "TEX_IMAGE" and node.image]
        material_rows.append({"name": mat.name, "useNodes": mat.use_nodes, "imageNodes": referenced})
    json_doc = glb_doc
    image_definitions = json_doc.get("images", [])
    textures = json_doc.get("textures", [])
    mesh_defs = json_doc.get("meshes", [])
    nodes = json_doc.get("nodes", [])
    checks = {
        "glbVersion2": json_doc.get("asset", {}).get("version") == "2.0",
        "meshObjectsImported": len(meshes) > 0,
        "allTexturedMeshesHaveUV": len(missing_uv) == 0,
        "embeddedImageResources": bool(image_definitions) and all("uri" not in image for image in image_definitions),
        "textureDefinitionsPresent": len(textures) > 0,
        "groundPivotWithinOneCm": abs(minimum.z) <= 0.01,
        "expectedThreeUnitHeight": abs(dimensions[2]-3.0) <= 0.03,
    }
    report = {
        "status": "PASS" if all(checks.values()) else "FAIL_REVIEW_CHECKS",
        "blenderVersion": bpy.app.version_string,
        "cpuOnly": True,
        "glb": str(glb),
        "glbBytes": glb.stat().st_size,
        "glbJson": {"nodes": len(nodes), "meshes": len(mesh_defs), "materials": len(json_doc.get("materials", [])), "textures": len(textures), "images": len(image_definitions), "buffers": json_doc.get("buffers", [])},
        "roundTrip": {"objectCount": len(objects), "meshObjects": len(meshes), "triangles": triangle_total,
                      "boundsMin": [round(float(v), 6) for v in minimum], "boundsMax": [round(float(v), 6) for v in maximum],
                      "dimensions": dimensions, "materialsImported": len(materials), "imagesImported": len(images),
                      "missingUVObjects": missing_uv, "meshInventory": mesh_rows, "materialInventory": material_rows},
        "checks": checks,
        "limitations": ["Successful GLB round-trip checks interchange structure, not artistic approval.", "Visual skin/material comparisons remain separately recorded."]
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"status": report["status"], "checks": checks, "roundTrip": {key: report["roundTrip"][key] for key in ("meshObjects", "triangles", "dimensions", "materialsImported", "imagesImported")}}, indent=2), flush=True)
    if not all(checks.values()):
        raise RuntimeError("One or more GLB structure checks did not pass")


if __name__ == "__main__":
    main()
