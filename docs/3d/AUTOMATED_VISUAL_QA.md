# Automated Visual QA

## Banana Tree V3.1 evidence

- 36 transparent 512x512 CPU preview views at 10-degree intervals; 16 threads, 32 samples, no denoising. Blender render time 33.9664 s; queue wall time 37.016 s; sampled peak RSS 1,042,636,800 bytes.
- Eight transparent 1024x1024 Runtime HD views at 45-degree intervals; 16 threads, 64 samples, denoising. Blender render time 64.3645 s; queue wall time 67.266 s; sampled peak RSS 1,645,395,968 bytes.
- Four transparent 4096x4096 Master views at 0, 90, 180 and 270 degrees; the queue reduced the request from 16 to 8 threads due to host CPU load. Blender render time 1,183.0306 s; queue wall time 1,185.985 s; sampled peak RSS 5,762,285,568 bytes. Four nonempty RGBA images and the contact sheet were inspected.
- Common-camera image comparisons record silhouette IoU, alpha coverage, RGB MAE and SSIM. V3.1 versus V3.0 at 0, 90, 180 and 270 degrees: IoU 0.926883, 0.724519, 0.774957 and 0.757057; SSIM 0.846035, 0.889081, 0.794690 and 0.854043. Metrics do not equal artistic approval.
- The V3.1 90-degree silhouette increased from 152 px (V3) to 192 px in retained pass3. A 211 px over-curled pass2 was rejected visually. The 90-degree profile still reads narrow in the 4K/contact evidence and remains an open art defect.
- Topology report: 222,812 evaluated triangles; 14 closed positive-volume meshes; 368 boundary edges on intentionally open leaf/curve surfaces; no degenerate or wire edges reported.
- Wireframe projection was generated for all eight Runtime angles and visually inspected. It shows distinct curved leaf surfaces, trunk and individual fruit meshes rather than a whole-tree billboard.
- UV inspection sheet was visually inspected. The report records 34 mesh objects: 31 have UV layers and 3 volumetric sheath meshes do not. The three sheaths have no image-texture assignment in the inspection export; 0 UV loops are out of bounds. Adding image textures to these sheaths will require UV validation.
- Khronos glTF Validator reports 0 errors and 0 warnings for the master and four in-budget optimization candidates; informational findings remain. GLB structural validity does not certify appearance.
- Wind rig comparison uses frames 1, 7, 13 and 19. Frames 1 and 13 matched the static render exactly; frames 7 and 19 changed about 20.2% of composite pixels under the configured motion metric. That does not establish natural motion.
- Source PNG SHA-256 expected and rechecked: `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef`.

## Optimized and LOD candidate evidence

Each of four isolated candidates completed 36 transparent 512x512 previews (16 threads, 32 samples, no denoising) and eight 1024x1024 Runtime HD views (16 threads, 64 samples, denoising) through the one-worker queue. Every queue job reports process return code 0 and nonempty expected outputs. Sampled peak RSS was approximately 556-649 MiB for preview and 1.24-1.33 GiB for Runtime HD. Same-camera comparison JSON and contact sheets exist for every set; all contact sheets were visually inspected.

- Optimized master: 36-view mean/min silhouette IoU 0.993172/0.990148, mean SSIM 0.985869, max opaque RGB MAE 3.7152. Runtime 8-view mean IoU 0.992717, SSIM 0.984790. Visually close to the source master.
- LOD 0: 36-view mean/min IoU 0.986278/0.982905, mean SSIM 0.968351, max MAE 7.1936. Runtime mean IoU 0.984404, SSIM 0.963936. Visually close at preview scale.
- LOD 1: 36-view mean/min IoU 0.977572/0.967468, mean SSIM 0.946152, max MAE 12.0781. Runtime mean IoU 0.974363, SSIM 0.940234. Contact sheets show darker trunk shading and reduced detail.
- LOD 2: 36-view mean/min IoU 0.931608/0.903652, mean SSIM 0.881316, max MAE 24.6587. Runtime mean IoU 0.921270, SSIM 0.880211. Contact sheets show pointed/dark trunk artifacts and reduced fruit detail; reject this tier for the current visual target.

See `ASSET_TRIANGLE_BUDGET.md` and `CPU_NUMA_BENCHMARK.json` for triangle counts, file sizes, render times and RSS.

## CPU benchmark qualification

The 16/24/32/48/56/64/96/112-thread sweep and repeated 16-thread trial used the actual Banana V3.1 Runtime HD workload. Render result JSONs, PNGs and Blender logs exist, but the redirected PowerShell launcher returned null process exit codes. The raw source reports label rows PASS based on artifacts; this report treats them as output/result verified with OS process exit code unavailable. Do not claim process-exit verification. See `CPU_NUMA_BENCHMARK.json` for measured timings and one-versus-two-worker comparison.

## Still open

- The optimized master and LOD 0 are closest to the reference. LOD 1 has visible trunk/detail loss; LOD 2 is rejected. Actual game-sized readability and owner review remain outstanding.
- No texture atlas or texture-bake workflow has passed on this asset.
- Automated material quality, remaining category pilots, actual in-game scale/placement/collision/depth/lighting, and owner visual review remain unvalidated.
- No professional artistic score or owner approval is asserted. Automated scores only flag measurable differences.

## Correction loop

Record the defect and angle. Change only the responsible component. Render the same affected angles and the full 36-view set. Calculate aligned metrics. Inspect before/after images. Retain or reject with a reason. Preserve rejected iterations and never overwrite the input master.
