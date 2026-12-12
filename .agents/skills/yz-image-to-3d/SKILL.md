---
name: yz-image-to-3d
description: Use when reconstructing a YZ Farm Life static 3D asset from one or more source images while preserving its visual identity.
---

# YZ Image to 3D

Convert a visual reference into a component-based candidate model. A single image does not reveal the back or hidden depth; mark inferred surfaces and do not present them as observed facts. Never use a whole-tree billboard or whole-asset relief as the primary visible geometry.

## Workflow

1. Record source SHA-256, dimensions, alpha bounds, palette and recognizable details. Make a coordinate grid and detail crops without editing the master.
2. Segment visible components into separate masks and label gaps, overlaps, occlusion and inferred regions. Save an annotated segmentation view and coverage report.
3. Block out real volume for trunks, fruit and round parts; use curved, deformable mesh surfaces for broad foliage. Model separate stems, sheaths, veins and other visible parts.
4. Map each source island only to its matching component, verify scale and camera registration, then render 0/45/90/135 degrees before expanding to all views.
5. Correct the source segmentation or geometry for any duplicated silhouette, detached component, stretching or side/rear panel. Preserve each iteration and reason.

## Acceptance criteria

- Source master hash is unchanged and every opaque pixel is assigned to a component or declared in an explicit unassigned mask.
- Visible source components have named geometry; unknown backside geometry is tagged as inferred.
- The chosen main components have depth and distinct silhouettes in side/rear views; no single 2D cutout supplies the whole asset.
- Same-camera renders preserve the source's key silhouette, identity, palette and details without duplicate source patches.

## Failure modes and corrections

- **Single-view projection becomes a slab:** stop detail work; replace large relief with a closed/curved component volume and keep only secondary mapped surfaces.
- **Mask halos or gaps:** compare segmentation overlay and alpha edge at native scale; adjust the affected mask, then recalculate coverage and rerender.
- **Duplicated parts:** toggle the textured source island and modeled volume separately; use one authored appearance per surface and remove only the redundant candidate representation.
- **Unseen surfaces look falsely certain:** retain a source-view/inference note and use a conservative style consistent with the visible reference.

## Validation

- Run `tools/asset-worker-v2/prepare_banana_tree_v3.py` for the banana reference; inspect `qa/v3-segmentation-annotated.png`, unassigned mask and segmentation JSON.
- Run the Blender build and render; inspect front, 45-degree, side and rear images, not only the source-facing render.
- Verify source SHA before/after, component list, alpha, scale and pivot in the build manifest.

## References

- [Asset fidelity standard](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md), [Technical Artist Workflow](../../../docs/3d/TECHNICAL_ARTIST_WORKFLOW.md).
- [Blender 4.5 Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [UV unwrapping manual](https://docs.blender.org/manual/en/4.5/modeling/meshes/editing/uv.html).
- Current pilot scripts: `tools/asset-worker-v2/prepare_banana_tree_v3.py`, `build_banana_tree_v3.py`, `render_banana_tree_v3.py`.
