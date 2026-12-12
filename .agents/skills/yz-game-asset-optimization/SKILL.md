---
name: yz-game-asset-optimization
description: Use when preparing YZ Farm Life Blender models and textures for lightweight local Tester or game-engine delivery.
---

# YZ Game Asset Optimization

Keep the designed silhouette and texture detail at the actual game display size. Measure before optimizing. Do not invent polygon or file-size budgets; derive them from the real runtime and preserve the full-quality master.

## Workflow

- Record mesh/object counts, vertices/faces, materials, texture dimensions/bytes, UV maps, GLB size, visible bounds, scale, pivot and transparent render cost.
- Find duplicate surfaces and unnecessary modifiers before decimation. Prefer removing redundant geometry and simplifying hidden internal details over reducing visible silhouette loops.
- Keep `.blend` master and delivery `.glb` separate. Apply destructive modifier changes only to a delivery copy and keep a reversible source.
- Re-import GLB, compare it in Tester at the measured gameplay zoom and check scene/package limits from the consumer build.

## Acceptance criteria

- Any limit is linked to a measured runtime or confirmed consumer requirement; no unverified budget is presented as a rule.
- No visible clipping, silhouette loss, UV loss, alpha loss, abnormal scale or shifted ground pivot occurs after optimization/export.
- GLB import retains the intended named components, material appearance and independent rotation.
- Candidate file size and geometry are measured before/after; the size reduction does not trade away permanent quality.

## Failure modes and corrections

- **Decimation damages leaf edges or fruit contours:** restore the master geometry, protect silhouette boundaries and optimize hidden/internal surfaces first.
- **GLB loses materials/textures:** inspect export options and shader compatibility, then round-trip with simpler supported materials.
- **Object is too small/large in Tester:** measure against 20-pixel tile and character bounds; adjust asset scale/aspect-proportional framing in the candidate only.
- **Optimization hides a fidelity defect:** return to the master/previous candidate and fix construction before optimizing.

## Validation

- Save before/after geometry and file-size metrics, GLB import report and same-zoom Tester comparison.
- Check material/UV references, node/object inventory, ground anchor and intended bounding box after import.
- Confirm the original master and previous candidate hashes match their manifests.

## References

- [World scale](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [Asset fidelity](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Blender 4.5 glTF export](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html), [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).
- Pilot: `tools/asset-worker-v2/build_banana_tree_v3.py`; inspect output with `tools/asset-worker-v2/inspect_blend.py` and local GLB import tools.
