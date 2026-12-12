#!/usr/bin/env python3
"""Report evaluated world-space bounds and origins for a V3 Blender scene."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(argv)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rows = []
    for obj in sorted(bpy.context.scene.objects, key=lambda item: item.name):
        if obj.type not in {"MESH", "CURVE", "SURFACE", "FONT"}:
            continue
        evaluated = obj.evaluated_get(depsgraph)
        corners = [evaluated.matrix_world @ Vector(corner) for corner in evaluated.bound_box]
        if not corners:
            continue
        rows.append({
            "name": obj.name,
            "type": obj.type,
            "component": obj.get("component", "unlabeled"),
            "origin": [round(float(value), 6) for value in obj.matrix_world.translation],
            "boundsMin": [round(min(float(point[i]) for point in corners), 6) for i in range(3)],
            "boundsMax": [round(max(float(point[i]) for point in corners), 6) for i in range(3)],
        })
    result = {"blenderVersion": bpy.app.version_string, "objects": rows}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps({"objects": len(rows), "lowest": sorted(rows, key=lambda row: row["boundsMin"][2])[:8]}, indent=2))


if __name__ == "__main__":
    main()
