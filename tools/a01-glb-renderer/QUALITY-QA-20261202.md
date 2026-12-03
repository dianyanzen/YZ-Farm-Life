# A01 v0.7 lighting and texture candidate — 2 December 2026

Status EXPERIMENTAL_CANDIDATE. No runtime or deployment. Preserve all prior files.

Implementation render_quality_v07.py commit 1fc512bc576c1f4c419ccd9e1837ffd59b8eabb9, Git blob 016d9946f9e93bfcc34d359b2d322240d3982513. Derived from exact v0.4 blob 1e1510d0c46522bf2437e8c3e59b910ddc3fdbe6; no pose, timing, projection, scale, anchor, ground correction or geometry changes. Fixed yaw-invariant overhead light (model +Y, ambient .8, diffuse .2 in linear RGB). Decode opaque RGB base texture from sRGB; bilinear repeat sampling at texel centers; encode output back to sRGB. Retains existing 2x premultiplied alpha BOX resolve (not a linear-color resolve). Source GLB has opaque 2048x2048 RGB base texture and sampler default repeat, linear mag, mipmap linear min. No mipmaps, full PBR, metallic/roughness evaluation or universal GLB support; baked appearance may change and needs fidelity review.

## Local execution evidence
Both reconstructed source files matched their exact Git blob SHA before testing. Ran both renderers on actual hash-locked GLB in the same sandbox with OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1, default supersample 2. Both produced 384 PNG. All 384 paths, file hashes against their respective manifests, unique candidate hashes, 512x512 RGBA, alpha bounds, scale, anchor, ground origin, offsets, diagnostics, clip times, projected landmark corrections and view-depth deltas verified. 384/384 alpha planes pixel-identical, so no coverage/silhouette change under these conditions. Mean per-frame absolute RGB channel difference over opaque pixels: 5.904565498259497/255; signed mean +4.6178279821333055/255. This is change magnitude, not quality score. Inspected four 15-degree Idle-00 directional samples; slight brightness increase, silhouette and outfit retained visually in sample. Full motion/fidelity and runtime review pending. No binary assets committed.

## Server 7 test
Use exact commit and blob, raw binary git cat-file extraction, and new output path outside repo. Compare same-server baseline A01-V04-20261202-111738/frames with new output, verify all individual PNG hashes, dimensions, alpha planes, calibration and landmark deltas. If any alpha differs, stop technical comparison and investigate environment or geometry drift. Rebind v0.6 attachment metadata to verified v0.7 PNG hashes before use; existing sidecar is bound to v0.4. No grip/occlusion approval.

Usage: python tools/a01-glb-renderer/render_quality_v07.py <source.glb> <new-output-folder> --supersample 2

Server 7 v0.7 PASS (technical comparison only). Importer Windows remediation, license review, owner fidelity approval, full gameplay and release gates remain pending. No new URL, merge or deployment.

## Server 7 confirmation
Owner log at commit 86e17de: exact source integrity and syntax PASS; 384 individual 512x512 PNG hashes verified for both v0.4 and v0.7, 384/384 alpha planes identical, 384 unique v0.7 hashes, scale, ground origin, anchor, offsets, clip durations and landmark/depth metadata unchanged. Render duration 57.0509826 seconds; mean RGB absolute delta 5.904565519811501/255. No second v0.7 run or visual approval. No release.
