# Banana Tree V2 — visual comparison and QA

Status: **TECHNICAL_PASS_ART_REVIEW_PENDING**

## Source and model

- Source: `game-assets/masters/psl02/candidates/banana-01.png` (1312×1199 RGBA).
- SHA-256 before/after: `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef` / `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef` — **unchanged**.
- Master files: `banana-tree-v2-master.blend` and `banana-tree-v2-master.glb`.
- GLB validation: GLB 2, 73 mesh nodes, 12 materials, 1 embedded image(s).
- Camera: orthographic, 25° elevation; CPU Cycles; no CUDA or external AI.

## QA gates

- Source PNG unchanged: **PASS**.
- Eight non-empty RGBA angles: **PASS**.
- 1024×1024 Runtime HD: **PASS**.
- 4096×4096 Master, 128 samples, denoised CPU: **PASS**.
- GLB 2 with separate model meshes: **PASS**.
- GLB Blender round-trip import: **PASS**.
- Visual identity: **REVIEW_REQUIRED** — The 0-degree view retains the original curved source detail; oblique and rear views use distinct volumetric parts but their procedural surface detail and silhouette still need art-direction review.

## View coverage

| Angle | Size | Alpha coverage | Alpha bounds |
|---:|---:|---:|---|
| 0° | 1024×1024 | 23.6% | `[99, 190, 925, 898]` |
| 45° | 1024×1024 | 23.7% | `[240, 68, 857, 900]` |
| 90° | 1024×1024 | 8.7% | `[459, 33, 692, 919]` |
| 135° | 1024×1024 | 19.4% | `[209, 88, 841, 911]` |
| 180° | 1024×1024 | 27.0% | `[81, 186, 932, 904]` |
| 225° | 1024×1024 | 19.7% | `[167, 134, 784, 921]` |
| 270° | 1024×1024 | 8.5% | `[332, 59, 565, 919]` |
| 315° | 1024×1024 | 22.9% | `[183, 69, 815, 897]` |

## Visual comparison

`source-vs-front-angle.png` compares the untouched source master with the 0° render over the same checker background. The source is projected onto curved relief and foreshortened by the 25° camera, so pixel equality is not expected.

The 0° render preserves the original foliage, pseudostem, fruit, color, and fine texture. The other seven views use independently modeled leaves, stem, petioles, banana fruits, and blossom so the candidate can turn in 3D. Their silhouette and surface detail remain a visual-review item; this report does not mark them art-approved or production-ready.

## Evidence

- `turntable-contact-sheet.png` — all eight transparent angles on a checker background.
- `source-vs-front-angle.png` — source and 0° render side by side.
- `source-audit-summary.md` — concise master and Visual Master V1/V2 inventory results.
- `glb-import-report.json` — GLB imported back into Blender with source texture and model groups.
- Per-view alpha bounds, coverage, sizes, and hashes are in `visual-comparison-report.json`.
- CPU, RAM, thread scaling, denoising, and profile timings are in `../benchmarks/benchmark.json`.
