---
name: yz-geometry-nodes
description: Use for deterministic Blender 4.5 Geometry Nodes systems that produce or modify YZ game asset geometry.
---

# YZ Geometry Nodes

Use Geometry Nodes when its procedural controls improve repeatability or iteration. Prefer explicit meshes and named source components when the asset has a fixed authored silhouette. A node graph is not a visual-quality shortcut.

## Workflow

1. Define the inputs, outputs, seed policy, expected bounds and geometry budget before creating a node tree.
2. Create `GeometryNodeTree`; use Blender 4.5's `node_group.interface.new_socket(...)` for interface sockets. Connect a complete Geometry input/output path before adding optional controls.
3. Separate geometry generation, transforms, material assignment and instances into labeled frames/nodes. Expose only controls artists need.
4. Make all randomness deterministic with a stored seed. Record the seed and parameter values in the object and manifest.
5. Validate evaluated bounds, component count and repeatability at minimum, nominal and maximum inputs. Decide whether to preserve instances or realize them based on target-runtime/export needs.
6. Inspect the evaluated mesh and GLB round-trip. Do not assume a node graph, simulation feature or attribute survives interchange.

## Acceptance criteria

- No disconnected required geometry path; named and typed group sockets have documented defaults and limits.
- Two evaluations with identical input and seed produce the same bounds and geometry hash; changed seed affects only intended randomized features.
- Minimum/nominal/maximum inputs stay inside the target bounds and triangle/material budget.
- Exported geometry contains the expected components and attributes after re-import; unsupported node-only behavior is baked or explicitly excluded.

## Failure modes and correction

- **Blender 5.x socket examples fail in 4.5:** check the 4.5 API and use `GeometryNodeTree.interface.new_socket`; run the smallest node-creation smoke before building the full graph.
- **Random output changes between reruns:** wire an explicit integer Seed socket and store it in the manifest.
- **Export is empty or loses instances:** inspect evaluated depsgraph output, realize instances only at the export boundary if required, then re-import the GLB.
- **Graph is difficult to art-direct:** replace hidden constants with named bounded inputs; split a monolithic graph into reusable groups.

## Validation test

Run the Geometry Nodes fixture in `tools/asset-worker-v2/skill_smoke_blender45.py`. It creates a 4.5 interface, evaluates a deterministic instance graph twice, checks bounds and verifies an evaluated-mesh export. Node API smoke is not art approval.

## References

- [Blender 4.5 GeometryNodeTree API](https://docs.blender.org/api/4.5/bpy.types.GeometryNodeTree.html), [Nodes API](https://docs.blender.org/api/4.5/bpy.types.NodeTree.html), [Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html).
- [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md), [Technical Artist Workflow](../../../docs/3d/TECHNICAL_ARTIST_WORKFLOW.md).
