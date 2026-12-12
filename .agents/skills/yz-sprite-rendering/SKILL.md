---
name: yz-sprite-rendering
description: Use when producing transparent YZ Farm Life sprite renders, turntables, orthographic previews, or runtime/master image sets from Blender.
---

# YZ Sprite Rendering

Render a repeatable comparison set. The 25-degree orthographic camera is a Golden Visual Reference review candidate; the actual game camera must be measured in Tester before it is called a runtime camera.

## Workflow

- Fix target, orthographic scale, elevation, lighting, view transform, alpha and output dimensions in a manifest before rendering.
- Render a 36-angle Preview turntable (0–350 degrees, 10-degree step) with a stable ground pivot and transparent RGBA.
- Render eight Runtime HD views at 45-degree steps and four Master 4K views at 90-degree steps, sequentially when the host is memory-constrained.
- Compose labeled contact sheets. Inspect object occupancy, ground contact, camera framing, alpha bounds, silhouette transitions and whether the asset remains legible at measured gameplay size.

## Acceptance criteria

- Preview has exactly 36 nonempty RGBA frames, with correct angle labels and no missing/duplicate files.
- Runtime HD has eight 1024-square / 64-sample / denoised views; Master has four 4096-square / 128-sample / denoised views, unless a documented resource blocker prevents completion.
- The camera/pivot/lighting/settings are identical across candidate comparisons; all render metadata and profile names are saved.
- Alpha is clean, object is not clipped, and the ground anchor is stable. Orthographic scale and review camera are labeled accurately.

## Failure modes and corrections

- **Frame edges clip leaves/fruit:** measure world bounds from every view, increase orthographic framing only after checking scale and pivot, then rerender the complete affected set.
- **Large apparent size drift around rotation:** center the camera on the stable pivot, check geometry bounds, and do not normalize each frame independently.
- **Dark/transparent fringes:** inspect alpha at native zoom and test the actual PNG and GLB material settings.
- **Runtime camera presumed from Golden camera:** calibrate against game screenshots or the running Tester camera; keep 25-degree review renders separate until measured.

## Validation

- Run `tools/asset-worker-v2/render_banana_tree_v3.py` with the explicit profile, angles and CPU thread count.
- Verify file count, dimensions, RGBA mode, nonzero alpha bounds, per-frame timing and contact sheets.
- Compare at same camera/light/scale for original, V2, pre-skill V3 and skill-based V3; include all 36 preview angles in rotation review.

## References

- [Art direction](../../../docs/game-dev/ART_DIRECTION.md), [World scale](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Blender 4.5 RenderSettings](https://docs.blender.org/api/4.5/bpy.types.RenderSettings.html), [render manual](https://docs.blender.org/manual/en/4.5/render/).
- Pilot: `tools/asset-worker-v2/render_banana_tree_v3.py`; existing Tester remains isolated under `experiments/pasirluyu-hd-vertical-slice/tester-lab/`.
