#!/usr/bin/env python3
"""Measure evaluated V3 mesh health, including beveled curves and modifiers."""
from __future__ import annotations

import argparse
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    return parser.parse_args(argv)


def component_count(mesh):
    adjacency = [[] for _ in mesh.vertices]
    for edge in mesh.edges:
        a, b = edge.vertices
        adjacency[a].append(b)
        adjacency[b].append(a)
    seen = set()
    count = 0
    for start in range(len(adjacency)):
        if start in seen:
            continue
        count += 1
        stack = [start]
        seen.add(start)
        while stack:
            current = stack.pop()
            for neighbor in adjacency[current]:
                if neighbor not in seen:
                    seen.add(neighbor)
                    stack.append(neighbor)
    return count


def main():
    args = cli_args()
    if bpy.app.version[:2] != (4, 5):
        raise RuntimeError(f"Expected Blender 4.5, got {bpy.app.version_string}")
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rows = []
    totals = defaultdict(int)
    for obj in sorted(bpy.context.scene.objects, key=lambda item: item.name):
        if obj.type not in {"MESH", "CURVE"}:
            continue
        raw_boundary = raw_over_shared = 0
        if obj.type == "MESH":
            raw_bm = bmesh.new()
            raw_bm.from_mesh(obj.data)
            raw_boundary = sum(edge.is_boundary for edge in raw_bm.edges)
            raw_over_shared = sum(len(edge.link_faces) > 2 for edge in raw_bm.edges)
            raw_bm.free()
        evaluated = obj.evaluated_get(depsgraph)
        mesh = bpy.data.meshes.new_from_object(
            evaluated, preserve_all_data_layers=True, depsgraph=depsgraph
        )
        if not mesh:
            continue
        mesh.calc_loop_triangles()
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.normal_update()
        boundary = sum(edge.is_boundary for edge in bm.edges)
        non_manifold = sum(not edge.is_manifold for edge in bm.edges)
        wire = sum(edge.is_wire for edge in bm.edges)
        over_shared_edges = [edge for edge in bm.edges if len(edge.link_faces) > 2]
        non_manifold_samples = [
            {
                "faceUseCount": len(edge.link_faces),
                "vertices": [[round(float(value), 6) for value in vertex.co] for vertex in edge.verts],
                "faceMaterialIndices": [face.material_index for face in edge.link_faces],
            }
            for edge in over_shared_edges[:12]
        ]
        degenerate_faces = sum(face.calc_area() <= 1e-10 for face in bm.faces)
        zero_length_edges = sum(edge.calc_length() <= 1e-8 for edge in bm.edges)
        signed_volume = 0.0
        if bm.faces and all(edge.is_manifold for edge in bm.edges):
            for tri in mesh.loop_triangles:
                a, b, c = (mesh.vertices[index].co for index in tri.vertices)
                signed_volume += a.dot(b.cross(c)) / 6.0
        row = {
            "name": obj.name,
            "sourceType": obj.type,
            "component": obj.get("component", "unlabeled"),
            "volumetricTag": bool(obj.get("volumetric") or obj.get("curvedVolumetric")),
            "vertices": len(mesh.vertices),
            "edges": len(mesh.edges),
            "faces": len(mesh.polygons),
            "triangles": len(mesh.loop_triangles),
            "connectedComponents": component_count(mesh),
            "boundaryEdges": boundary,
            "nonManifoldEdges": non_manifold,
            "overSharedEdgeCount": len(over_shared_edges),
            "rawBoundaryEdges": raw_boundary,
            "rawOverSharedEdgeCount": raw_over_shared,
            "nonManifoldSamples": non_manifold_samples,
            "wireEdges": wire,
            "degenerateFaces": degenerate_faces,
            "zeroLengthEdges": zero_length_edges,
            "signedVolume": round(float(signed_volume), 9),
            "uvLayers": [layer.name for layer in mesh.uv_layers],
            "materialSlots": len(mesh.materials),
        }
        rows.append(row)
        for key in ("vertices", "edges", "faces", "triangles", "boundaryEdges", "nonManifoldEdges", "overSharedEdgeCount", "degenerateFaces", "zeroLengthEdges"):
            totals[key] += row[key]
        bm.free()
        bpy.data.meshes.remove(mesh)
    issue_rows = [row for row in rows if row["degenerateFaces"] or row["zeroLengthEdges"] or row["wireEdges"] or row["overSharedEdgeCount"]]
    volume_rows = [row for row in rows if row["volumetricTag"]]
    volume_failures = [row["name"] for row in volume_rows if row["boundaryEdges"] or row["overSharedEdgeCount"] or row["signedVolume"] <= 0.0]
    expected_open_edges = sum(row["boundaryEdges"] for row in rows if not row["volumetricTag"])
    report = {
        "status": "PASS_CLOSED_VOLUMES_NO_DEGENERACY" if not issue_rows and not volume_failures else "FAIL_TOPOLOGY_REVIEW",
        "blenderVersion": bpy.app.version_string,
        "evaluatedObjects": len(rows),
        "totals": dict(totals),
        "interpretation": {
            "openLeafSurfaces": "boundary edges expected on separate curved leaf surfaces; this is not a volume failure",
            "openCurveEnds": "beveled petiole and vein curves are intentionally capped/open at component ends; not tagged as closed volumes",
            "nonManifoldEdges": "the total includes expected boundary edges on non-volume surfaces; volumetric objects are separately required to have zero boundary and over-shared edges",
            "signedVolume": "computed only for closed manifold objects; every tagged volume must have positive outward signed volume",
        },
        "volumetricClosure": {
            "taggedClosedVolumes": len(volume_rows),
            "closedPositiveVolumeCount": len(volume_rows)-len(volume_failures),
            "failedObjects": volume_failures,
            "expectedBoundaryEdgesOnNonVolumes": expected_open_edges,
        },
        "objects": rows,
        "objectsWithDegeneracyOrWireEdges": issue_rows,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"status": report["status"], "evaluatedObjects": len(rows), "totals": dict(totals),
                      "volumetricClosure": report["volumetricClosure"],
                      "objectsWithDegeneracyOrWireEdges": len(issue_rows)}, indent=2), flush=True)


if __name__ == "__main__":
    main()
