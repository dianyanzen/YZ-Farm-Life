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
