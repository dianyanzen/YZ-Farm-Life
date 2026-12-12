---
name: yz-uv-texturing
description: Use when mapping or reconstructing YZ Farm Life source textures, inspecting UVs, or fixing texture stretch on a Blender asset.
---

# YZ UV and Texturing

Preserve the original individual asset's painted texture and map it to the matching component. Keep the master image immutable. Do not make an atlas or combine separate YZ runtime assets.

## Workflow

1. Confirm image dimensions, color mode, alpha channel and source hash. Segment each component into its own candidate texture without modifying the source file.
2. Build geometry before final UV adjustment. Give every textured mesh an explicit named UV layer. For component crops, map UVs to the correct source island and retain image orientation/aspect.
3. Inspect UV outlines over the source image and a checker. Measure UV bounds, edge orientation, distortion, overlap and wasted transparent area.
4. Fix stretching through component topology, seams or UV coordinates; preserve per-component source pixels and record any reconstructed region.

## Acceptance criteria

- Every textured mesh has one active UV map with finite coordinates; all intended coordinates lie in [0,1] unless tiling is explicitly intended.
- UVs align to the owning source component; no unrelated pixels, visible crop edges or accidental mirrored/rotated texture appear.
- Checker and native-scale render show no severe local stretch or unexpected overlap; intentional symmetry/overlap is named in the report.
- Separate runtime assets remain separate files; no packed sprite sheet or shared cross-asset atlas is introduced.

## Failure modes and corrections

- **Texture stretches at a curved part:** inspect checker density and mesh edge layout; add longitudinal/cross-section loops or revise projection instead of distorting the source.
- **Texture looks duplicated:** trace the material and UV map to one surface; hide overlapping source crop meshes while reviewing the modeled object.
- **Alpha crop creates a rectangle/halo:** use the actual component alpha, pad only the derived crop edge, and verify `CLIP`/alpha behavior in render and GLB.
- **Material orientation flips on the back:** inspect normals/backface behavior, then use a separate back material or deliberate mapping; do not flip the whole object to hide it.

## Validation

- Run source-mask preparation and verify per-component coverage against the unchanged master.
- Save UV wireframe and checker evidence for every source-mapped component; inspect it alongside textured front/side/rear renders.
- Export GLB, re-import, and compare its UV/texture orientation and alpha against the `.blend` render.

## References

- [Asset fidelity](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Blender 4.5 Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [UV operators](https://docs.blender.org/manual/en/4.5/modeling/meshes/editing/uv.html), [UV unwrapping](https://docs.blender.org/manual/en/4.5/modeling/meshes/uv/unwrapping/).
- Pilot: `tools/asset-worker-v2/prepare_banana_tree_v3.py`, `build_banana_tree_v3.py`, and `inspect_blend.py`.
