# Natural Motion Standard

Motion is reviewed at its actual game size. A valid Blender action or a seamless numeric loop does not establish natural movement or artistic approval. Preserve a static master and source hash before adding motion. The V4 banana experiment builds on the retained V3.1 source geometry; it does not remodel the tree or transform its whole PNG.

## Vegetation motion contract

The planted pseudostem and its ground contact stay fixed. Individual blade meshes bend progressively from attachment to tip and twist across their distal area. Veins use the same deformation field as their blades. Petioles retain their attachment; sheaths move weakly. A fruit bunch moves much less than foliage, with delayed phase to suggest inertia. Do not animate every frond in phase.

Use deterministic periodic functions with integer harmonics and different per-frond phase. Each clip declares FPS, duration, frame range, parameter strength, a duplicate seam proof frame, fixed camera, frame dimensions and a projected ground anchor. The seam proof frame is retained in the master and excluded from runtime playback.

The banana library has five 24-frame clips at 12 FPS: `idle`, `breeze`, `wind`, `strong-wind`, and `rain`. The rain candidate adds a small downward blade bias; it does not simulate rain impact, droplets or a physically calibrated wind velocity. The strengths are artistic candidate parameters.

## Current reusable implementation

- `tools/asset-factory-v4/blender/banana_natural_motion.py` converts only the copied scene's beveled curves to meshes, creates local bend/twist shape keys, and keys the components into a single timeline library. The saved master has ordinary Blender mesh shape keys and keyframes; playback needs no add-on, handler or external service.
- `tools/asset-factory-v4/motion/run_motion_job.py` uses the existing V3.1 scheduler's Windows resource sampler, thread selector, BelowNormal process policy and owned-process monitoring. It gates CPU, RAM, per-node RAM, commit, paging, and observed protected-process CPU before launch. The integration coordinator permits one heavy Blender job at a time.
- The master and vegetation template are separate output files named `BANANA_TREE_ANIMATION_MASTER.blend` and `VEGETATION_RIG_TEMPLATE.blend`. The template currently contains the banana exemplar. Retargeting to other species remains unvalidated.
- Raw output is individual RGBA PNG frames, with a native 64x80 set and a 256x320 supersampled set. Use the same whole frame, camera, scale and projected pivot across all frames. Do not crop or recenter each frame independently.

## Measurable gates

1. Source BLEND SHA-256 must match before and after processing. Original source PNG remains outside the writer's outputs.
2. The evaluated pseudostem's maximum sampled vertex displacement must be below `1e-7` Blender units, with its base at z=0.
3. For each clip, the representative blade and fruit must return to their initial evaluated positions within `1e-5` units at the duplicate endpoint. Record component travel separately; leaf motion must exceed fruit motion.
4. Each rendered profile must contain exactly 24 nonempty RGBA PNGs per selected clip, identical frame dimensions and a common projected ground anchor. Use deterministic Cycles sampling and a fixed seed to reduce stochastic temporal flicker.
5. The sprite compiler must measure frame-edge clipping, alpha stability, grounded pixels, palette consistency, duplicate frames and last-to-first transition. Inspect motion at native runtime scale before recommending a clip.
6. Capture actual Phaser playback in Docker at desktop and mobile viewport sizes. Confirm independent phases, input release, camera following, base contact, collision/occlusion, and unchanged gameplay controls. Browser emulation does not certify mobile hardware performance.

## Visual review and correction

Review the raw native and supersampled sequences, compiled sprites, and actual game recording. Check whether blades flex organically, whether veins stay attached, whether fruit motion is appropriately restrained, and whether the motion reads at game scale. Look for intersection, shimmer, palette flicker, edge clipping, pivot drift and synchronized vegetation.

Record a defect with its affected clip, frame, component, cause, evidence, correction and regression rule. Correct the responsible shape field or timing parameter. Re-render the same clip with the same camera and seed. Keep a rejected output as evidence. Do not widen the whole frame or move the ground pivot to conceal a local animation defect.

Numeric sampling covers representative mesh components and seam points. It does not prove absence of every mesh intersection, full physical correctness or owner approval. Character foot contact, animal gait and mechanical animation require separate category pilots and are not validated by this banana loop.

## Reproduction

Use the existing project virtual environment containing `psutil` and pass the factory root that owns the validated V3.1 scheduler. The output directory must be separate from the input master. The builder refuses to overwrite existing animation master files; choose a new experiment output folder for a correction.

```powershell
& '<factory-root>\tools\asset-worker-v2\.venv\Scripts\python.exe' `
  tools/asset-factory-v4/motion/run_motion_job.py `
  --factory-root '<factory-root>' `
  --source '<preserved-V3.1-master.blend>' `
  --output-dir '<candidate>/banana/raw'
```

The motion manifest contains actual per-frame render durations, source and output hashes, component grouping, camera and anchor values, clip ranges and numeric QA. The adjacent resource report preserves the actual Blender process exit code, sampled RSS, host-resource snapshots and assigned thread count.

## Recorded banana pilot, 12 December 2026

The actual V3.1 geometry produced 240 individual PNGs: five 24-frame clips at native 64x80 and supersampled 256x320. The guarded job used 16 CPU threads in one Blender process, returned exit code 0, and took 82.375 seconds wall time with 76.6657 seconds summed render time. Sampled peak process RSS was 1,154,129,920 bytes. The projected ground anchor was `(32, 68.148857)` native pixels and remained fixed across both methods.

Clean Blender 4.5.17 reopen checked 47 meshes, 36 animated meshes, 54 shape keys and 26 packed image textures. Every animated mesh returned to its clip-start positions at the duplicate endpoint with measured maximum vertex distance 0. The pseudostem drifted 0 units across all 24 frames of each clip. This verifies the saved deformation and ground/seam constraints. Full naturalness and sprite readability require the compiler and actual Docker playback review.

The first reopen validator incorrectly used `Image.has_data` before decoding lazy packed image data. It reported a false missing-texture failure. Reading the pixel buffer proved the 26 packed textures decode, and the corrected validator passed. The initial false-failure report is retained as evidence. Future validators must decode packed images before treating an unloaded image as missing.

## Reference templates

`build_reference_templates.py` also produces `PIXEL_ART_MASTER_TEMPLATE.blend` with only camera/lights, the same native framing/anchor, CPU samples and transparent output. The template is asset-free; unused source mesh/material/image datablocks are removed from the copy.

`GOLDEN_REFERENCE_SCENE.blend` is currently a reference board containing true V3.1 banana geometry and explicitly labeled existing Legacy PNG planes for the banana, 24x32 player, house and warehouse. The buildings use their actual modular facade, roof, door, window and entry source layers. The board retains source hashes/dimensions and uses the existing banana display height of 36.18 logical pixels to calibrate the player/banana ratio. Its layout is an inferred comparison arrangement, not the actual PSL-02 geography or a newly approved modeled environment. Additional grass, crop, fence, road, river and rock references remain to be added before treating it as the complete requested Golden environment.

The initial board omitted modular door/window inserts and visibly showed empty facade openings. A targeted correction added the actual active source layers without changing their artwork. Both board previews remain available. The final CPU reference preview took 1.0271 seconds to render; the guarded process returned exit code 0 in 3.828 seconds, using 16 threads with sampled peak RSS 471,007,232 bytes. The source master hash stayed unchanged. The final pixel template is 416,586 bytes and the reference scene is 12,137,068 bytes. Each final artifact has a SHA-256 in `templates-final/reference-template-manifest.json`.
