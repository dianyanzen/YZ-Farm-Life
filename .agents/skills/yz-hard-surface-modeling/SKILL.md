---
name: yz-hard-surface-modeling
description: Use for props, tools, furniture, buildings, fixtures and other rigid YZ game assets built with Blender 4.5.17.
---

# YZ Hard Surface Modeling

Build rigid readable game assets from measured references. Confirm the asset's function, footprint, player-relative scale, assembly seams and collision implications before detail work. Keep source art unchanged and label inferred backs or hidden faces.

## Workflow

1. Record source dimensions, front axis, ground/pivot, major silhouette, module boundaries and smallest visible feature.
2. Block out primary masses with applied object scale before bevels. Compare front, side, rear and game-camera views against the same reference scale.
3. Add bevels as explicit geometry/modifiers sized from measured edge widths. Keep a bevel smaller than half the narrowest adjacent feature. Add supporting loops only where silhouette or shading needs them.
4. Keep moving/replaceable components separate. Use stable names, collection hierarchy, origin and collision proxy; avoid hidden intersections at visible seams.
5. Make normals explicit and use a weighted-normal modifier only after bevel and scale validation. Inspect flat, matcap/clay and material renders.
6. UV unwrap each asset or material region intentionally; test checker stretch and texel density. Export a clean GLB and re-import it.

## Acceptance criteria

- Front/side/rear silhouette and footprint match their measured targets within a documented tolerance; pivot rests on the intended ground plane within 0.01 world units.
- No unintentional non-manifold boundary, zero-area face, negative scale or bevel clipping. Every intended open boundary is documented.
- Bevel width does not consume more than 50% of the smallest adjacent feature. Weighted normals do not create visible pinching in the clay turntable.
- Object/part names, origin, collision representation, material slots and export hierarchy are stable in the re-imported GLB.
- Output draw cost is recorded: mesh objects, vertices, triangles, materials and texture dimensions.

## Failure modes and correction

- **Bevels self-intersect or swallow detail:** apply scale, reduce width using measured feature size, enable clamp overlap, then inspect wireframe and silhouette.
- **Flat shading facets or weighted-normal pinches:** inspect base topology and face angles; add supporting geometry or keep explicit flat shading only on planar faces.
- **Seams open in rotation:** check object origins and mating surfaces in an animated assembly/turntable; correct transforms before increasing detail.
- **GLB differs from Blender:** remove unsupported node dependencies, inspect export selection and re-import under Blender 4.5.17 before delivery.

## Validation test

Run the hard-surface fixture in `tools/asset-worker-v2/skill_smoke_blender45.py`. It creates a measured bevel test block, checks applied scale, bevel limits, face/triangle counts and GLB round-trip. Record Blender version and test output; the fixture is API evidence, not artistic approval.

## References

- [World scale and proportion](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [art direction](../../../docs/game-dev/ART_DIRECTION.md), [asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Blender 4.5 Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [Object API](https://docs.blender.org/api/4.5/bpy.types.Object.html), [glTF exporter](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html).
