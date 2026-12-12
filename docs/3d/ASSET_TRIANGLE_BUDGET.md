# Asset Triangle Budget

Budgets are experiment targets, not permission to destroy detail. The original high-resolution master and source PNG remain the reference. Scene counts come from evaluated BLEND manifests; imported GLB counts come from clean Blender 4.5.17 round-trip reports. Render comparisons use the same camera, lighting, materials, scale and profile. All reduced variants remain experimental until game-sized visual review.

| Tier | Target | BLEND evaluated triangles | Imported GLB triangles | GLB size | Aligned visual comparison | Status |
|---|---:|---:|---:|---:|---|---|
| V3.1 master | reference | 222,812 | 222,812 | 7,308,364 bytes | baseline | Preserve |
| Optimized master | 30,000-60,000 | 45,118 | 45,118 | 3,499,576 bytes | 36 views: mean/min IoU 0.993172/0.990148; mean SSIM 0.985869; max MAE 3.7152. Runtime 8 views: mean IoU 0.992717; SSIM 0.984790 | Closest candidate; still requires game-size and owner review |
| LOD 0 | 10,000-20,000 | 15,290 | 15,147 | 2,742,000 bytes | 36 views: mean/min IoU 0.986278/0.982905; mean SSIM 0.968351; max MAE 7.1936. Runtime 8 views: mean IoU 0.984404; SSIM 0.963936 | Close in reviewed sheets; game-size and owner review remain |
| LOD 1 | 3,000-8,000 | 5,796 | 5,522 | 2,494,360 bytes | 36 views: mean/min IoU 0.977572/0.967468; mean SSIM 0.946152; max MAE 12.0781. Runtime 8 views: mean IoU 0.974363; SSIM 0.940234 | Darker trunk and detail loss; review against game-size threshold |
| LOD 2 | 500-2,000 | 1,985 | 1,703 | 2,383,964 bytes | 36 views: mean/min IoU 0.931608/0.903652; mean SSIM 0.881316; max MAE 24.6587. Runtime 8 views: mean IoU 0.921270; SSIM 0.880211 | Meets count; dark pointed trunk artifacts and lost fruit detail; reject for fidelity |

The LOD manifest counts and imported GLB counts differ slightly for LOD0/1/2. Keep both figures; use imported GLB counts when deciding the exported game asset budget. All tiers remain inside their target range, including LOD2 at 1,703 imported triangles.

All byte counts are exact filesystem sizes. Metrics compare candidates with V3.1 using matching orthographic cameras and render profiles: 36 views at every 10 degrees and eight Runtime HD views at every 45 degrees. These are image measurements, not artistic approval scores.

Khronos glTF Validator reports 0 errors and 0 warnings for the master and four in-budget candidate GLBs. Clean Blender 4.5.17 round-trips also report PASS for the master and four variants: 47 meshes each, no missing UVs on textured meshes, embedded images, ground pivot within 1 cm, and height within the 3 m tolerance. Informational Validator findings remain. Technical validity does not establish visual suitability.

All 36-view and Runtime contact sheets have been visually inspected. The optimized master and LOD0 are closest to the reference. LOD1 loses trunk shading/detail. LOD2 has obvious dark pointed trunk artifacts and reduced fruit visibility; reject it. The 90-degree leaf silhouette and actual game-size readability still need human review. Keep each candidate in its own folder and never overwrite the master.

Evidence paths: `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3-1/optimization/candidates/<variant>/manifest.json`, `optimization/qa/<id>-36-view-visual-qa.json`, `optimization/qa/<id>-36-view-contact.png`, `optimization/qa/<id>-runtime-visual-qa.json`, `optimization/qa/<id>-runtime-contact.png`, and each candidate `qa/gltf-validator.json` and `qa/blender-roundtrip-final.json`.
