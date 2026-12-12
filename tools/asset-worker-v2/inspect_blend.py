#!/usr/bin/env python3
"""Read-only inspection of a saved Banana Tree Blender master."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    report_path = Path(argv[0]).resolve() if argv else None
    scene = bpy.context.scene
    objects = list(scene.objects)
    meshes = [obj for obj in objects if obj.type == "MESH"]
    rows = []
    for obj in meshes:
        bbox = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
        minimum = [min(point[axis] for point in bbox) for axis in range(3)]
        maximum = [max(point[axis] for point in bbox) for axis in range(3)]
        rows.append({
            "name": obj.name,
            "collections": [collection.name for collection in obj.users_collection],
            "vertices": len(obj.data.vertices),
            "polygons": len(obj.data.polygons),
            "boundsWorld": [[round(value, 4) for value in minimum], [round(value, 4) for value in maximum]],
            "hideRender": obj.hide_render,
            "role": obj.get("role") or obj.get("part"),
        })
    materials = []
    for material in bpy.data.materials:
        links = []
        if material.use_nodes and material.node_tree:
            for link in material.node_tree.links:
                if link.from_node.type == "TEX_IMAGE":
                    links.append({"image": link.from_node.image.name if link.from_node.image else None,
                                  "output": link.from_socket.name,
                                  "input": f"{link.to_node.name}.{link.to_socket.name}"})
        materials.append({"name": material.name, "imageLinks": links})
    camera = scene.camera
    result = {
        "status": "INSPECTED_READ_ONLY",
        "blendFile": bpy.data.filepath,
        "blenderVersion": bpy.app.version_string,
        "objectCount": len(objects),
        "meshObjectCount": len(meshes),
        "meshVertexCount": sum(len(obj.data.vertices) for obj in meshes),
        "meshPolygonCount": sum(len(obj.data.polygons) for obj in meshes),
        "collections": [collection.name for collection in bpy.data.collections],
        "meshObjects": rows,
        "materials": materials,
        "images": [{"name": image.name, "size": list(image.size), "packed": image.packed_file is not None}
                   for image in bpy.data.images],
        "camera": {
            "name": camera.name,
            "projection": camera.data.type,
            "orthoScale": camera.data.ortho_scale,
            "location": [round(value, 4) for value in camera.location],
        } if camera else None,
    }
    if report_path:
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: value for key, value in result.items() if key != "meshObjects"}, indent=2))


if __name__ == "__main__":
    main()
