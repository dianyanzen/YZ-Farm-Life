---
name: yz-material-shader
description: Use when authoring Blender materials, alpha, lighting, or GLB shaders for YZ Farm Life assets.
---

# YZ Material and Shader

Keep the YZ painted palette and texture readable at game scale. Source-painted illumination may already be present; decide how it interacts with new Blender lighting per component and verify the exported material.

## Workflow

- Classify each source texture as color-only, painted-lighting, transparent/cutout, or mixed; record the choice in the material manifest.
- Separate color input, alpha handling and added specular/roughness response. Keep leaves soft and readable; avoid photoreal gloss, oversaturated neon and extra texture noise that competes with original brushwork.
- Use the least complex shader that represents the source faithfully and survives glTF export. Test transparent edges and backfaces in Blender and after re-import.
- Compare material-only, lit and transparent render passes before changing light strength or color management.

## Acceptance criteria

- Source color and alpha are preserved for the intended components; no opaque rectangle, halo, severe color shift or unintended black/white clipping appears.
- New lighting does not double the source's baked highlights/shadows into a harsh stripe or muddy rear view.
- Materials render from both sides as designed and preserve compatible base color, alpha and roughness data in GLB.
- A render evidence set includes color/material and final-light passes with fixed color management.

## Failure modes and corrections

- **Source looks too glossy or dark:** inspect source-only material, Principled roughness/specular and light contribution separately; correct the offending input, not the source pixels.
- **Baked lighting conflicts with new lights:** reduce directional contrast or use a deliberate source-dominant shader on that component; compare multiple azimuths.
- **Alpha surface becomes opaque in GLB:** test Blender 4.5's `surface_render_method` and glTF-supported alpha path, then simplify the material graph and round-trip again.
- **Double-sided foliage flips or vanishes:** inspect face normals, backface culling and export settings; assign explicit front/back behavior and retest all angles.

## Validation

- Save a material/texture inspection render, alpha-edge close-up and final shaded comparison at 0, 90 and 180 degrees.
- Re-import GLB and inspect base color, alpha mode, texture references and orientation.
- Run a local render with fixed view transform and compare source colors against the master PNG; report metrics as measurements, not visual approval.

## References

- [YZ visual identity](../../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Blender 4.5 Material API](https://docs.blender.org/api/4.5/bpy.types.Material.html), [glTF export API](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html).
- Pilot: `tools/asset-worker-v2/build_banana_tree_v3.py`, `render_banana_tree_v3.py`.
