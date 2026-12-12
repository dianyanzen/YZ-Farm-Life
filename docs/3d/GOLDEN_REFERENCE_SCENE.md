# Golden Reference Scene Specification

This scene is a repeatable comparison rig for candidate rendering. The Golden environment reference and Legacy gameplay remain authoritative; this spec does not imply that a 3D camera is used in-game.

## Controlled Blender rig

- Blender 4.5.17 LTS, headless, CPU Cycles.
- Transparent RGBA output, object at world origin with ground-contact pivot fixed at Z=0.
- Orthographic camera, 25° elevation, fixed scale and framing across candidate comparisons.
- Same source-derived materials and fixed area/key/fill lighting for every version. Keep illumination settings constant; inspect whether source PNG contains baked shading before adding a light rig.
- Render previews at 512×512, 32 samples, no denoise; Runtime HD at 1024×1024, 64 samples, denoise; 4K at 4096×4096, 128 samples, denoise. These profiles are evidenced or intended profiles, not universal shipping requirements.
- Rotate the asset around its ground pivot and capture 36 views at 10° for continuity review, plus the eight 45° Runtime HD views.

## Game context board

The Tester scene should compare the asset against A01 at the same screen scale and display zoom; show ground anchor, approximate collision footprint, nearby crop/path/water landmarks and depth sorting. Store the chosen camera, zoom, grid scale, asset scale and screenshot dimensions with the evidence. The existing Phaser game is 2D; use rendered sprites and scene screenshots unless a separate 3D test environment exists.

## Evidence metadata

For each render set record the `.blend` SHA, source SHA, script SHA, Blender version, engine/device, angle, frame, render settings, elapsed time and sampled process RSS. A screenshot without this context is illustrative only.
