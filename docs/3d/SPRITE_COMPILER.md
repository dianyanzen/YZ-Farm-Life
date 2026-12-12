# Sprite compiler

The V4 compiler produces fixed-frame sprite candidates from the preserved Banana Tree V3.1 Blender master. Individual PNGs remain available for every frame. A horizontal sheet is also emitted for the explicitly requested Docker Tester compiler experiment. This narrow V4 exception does not change the older atomic-asset policy for other assets or Production.

## Input contract

`raw/<native|supersampled>/<clip>/frame-000.png` through `frame-023.png` are complete, uncropped camera renders. The banana pilot uses five clips: `idle`, `breeze`, `wind`, `strong-wind` and `rain`. Each lasts two seconds at 12 fps. Native frames are 64 x 80; supersampled frames are 256 x 320. Camera, model scale, light and framing remain fixed across both methods and all clips.

The current renderer reports the projected ground anchor at native pixel `(32, 68.148857)`. The compiler records that value without shifting individual frames. A single logical display scale is calibrated from the selected idle frame's visible alpha height to the Legacy banana's measured 36.18 logical-pixel height. This supplies a consistent comparison scale, pending actual runtime review.

## Processing

1. Derive a 48-color palette from the opaque pixels of the original `banana-01.png`; use the same palette for all frames, clips and render methods.
2. For supersampled inputs, resize premultiplied color and alpha into the same fixed frame. Native inputs retain their framing.
3. Threshold alpha at 128, quantize to the fixed palette without dithering, and zero RGB in transparent pixels.
4. Merge a singleton interior color only when at least three of its four opaque cardinal neighbors share another color. Alpha and silhouette remain unchanged by this step.
5. Write each independent RGBA PNG, optional sheet, contact sheet, integrity manifest and temporal comparison report.

The processing reduces halo, palette flicker and isolated color noise. It does not establish a complete pixel-art treatment or visual approval. Source textures still carry detailed shading; inspect their readability and apparent gloss in Docker at the target display size.

## Run

Use the isolated asset-worker virtual environment, without modifying Blender's Python environment:

```powershell
& '<asset-worker-venv>/Scripts/python.exe' tools/asset-factory-v4/sprite/compile_sprites.py `
  --input '<animation-render-output>/raw' `
  --source game-assets/masters/psl02/candidates/banana-01.png `
  --output experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/banana/sprites `
  --anchor-x 32 --anchor-y 68.148857 --select supersampled

& '<asset-worker-venv>/Scripts/python.exe' tools/asset-factory-v4/sprite/validate_sprites.py `
  experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/banana/sprites/manifest.json `
  --output experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/banana/sprites/validation.json
```

`--methods native --select native` permits a complete native render set to enter Docker while supersampled rendering continues. A missing frame fails compilation. A separate `prepare_static_bootstrap.py` utility can stage one preserved review-render frame to test runtime loading; its output is explicitly static and provides no animation evidence.

## Runtime metadata

`manifest.json` records frame dimensions, `anchorPixels`, normalized `origin`, baseline `visibleBounds`, `logicalScaleReference`, palette and source hashes. `clips.<name>` contains `frames`, `sheet`, `frameRate`, `frameCount`, duration, repeat, per-frame SHA-256 values and temporal metrics. The selected method is also present in `methods`, so both methods can be compared without regenerating or changing framing.

Set the Phaser sprite origin from the manifest, choose one scale for the complete clip family and use nearest-neighbor texture filtering. Drive animation profiles from world weather/wind state, with a deterministic instance phase offset. Do not animate the complete tree through PNG rotation, translation or scale.

## Acceptance and correction

The independent validator checks exact output dimensions, RGBA, nonempty frames, binary alpha, transparent RGB zero, source-derived palette membership, frame hashes, sheet cell equality, no frame-edge clipping and consistent selected metadata. The technical report remains `VISUAL_REVIEW_REQUIRED` after these checks pass.

Temporal QA records adjacent-frame image change, silhouette IoU, loop-seam change relative to ordinary changes, distinct frame count and lower-trunk image-band centroid drift. These measurements identify suspect transitions; intended leaf motion also changes those values. Blender's geometric contact and seam measurements remain separate evidence.

If alpha clips an edge, increase shared render framing and rerender the entire family. If the lower trunk drifts, fix deformation/pivot in the master copy. If palette reduction removes fruit readability, inspect a controlled larger-palette candidate with the same framing. If supersampling blurs clusters or native rendering flickers, compare both at actual game zoom before retaining a method. Preserve the previous candidate and its evidence.

## Actual Banana V3.1 result, 12 December 2026

The compiler processed all 240 rendered frames (five clips x 24 frames x two render methods). The independent validator checked all 240 individual PNGs and ten sheets with no byte, palette, alpha, framing or metadata failures. Source PNG SHA-256 remains `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef`. Selected idle bounds are `[6, 17, 59, 70]`, giving a single logical scale of `0.6826415094` for the 36.18-pixel comparison height.

| Clip | Native mean changed opaque fraction | Supersampled mean changed opaque fraction |
|---|---:|---:|
| Idle | 0.08902 | 0.06549 |
| Breeze | 0.18668 | 0.16302 |
| Wind | 0.25916 | 0.23448 |
| Strong wind | 0.31838 | 0.30023 |
| Rain | 0.20257 | 0.17582 |

All clips have 24 distinct frame hashes and zero measured lower-trunk image-band centroid drift. Loop-seam change is 1.14 to 1.31 times each clip's mean adjacent change. These raster values measure temporal changes, including intended deformation; they do not isolate all pixel crawling or prove naturalness. The Blender renderer separately records geometric loop closure and a fixed trunk.

Codex inspected the native and supersampled wind contact sheets. Supersampled edges appear slightly cleaner and its temporal raster change is lower, so it is the selected experimental method. Fine texture and yellow-green highlights remain dense at the sprite size; fruit readability and harmony with Legacy require actual game-size review. No owner approval or artistic score is asserted.

Evidence is under `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/banana/sprites/`: `manifest.json`, `validation.json`, `method-comparison.json`, `method-comparison.gif` and each method/clip `contact.png`. The GIF compares all five clips with native above supersampled; it is a diagnostic playback, separate from actual Phaser recording.
