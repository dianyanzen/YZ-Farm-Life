# YZ Blender Skill Validation Report

## Scope and method

Fifteen project-scoped skills were authored under `.agents/skills/`. The built-in `skill-creator` structure and validator were used for all 15 skills. `skill-installer` guidance was reviewed; no external pack or add-on was installed. The six upstream repositories were inspected at pinned revisions and their scripts were not executed. The project skills contain no paid AI dependency and the pilot used local Blender 4.5.17 LTS on CPU.

The ten P0 skills were applied to the real `banana-01.png` pilot using a saved pre-skill V3 baseline and an iterative geometry/render/inspection/correction loop. V2, pre-skill V3 and skill-guided V3 use the same orthographic review rig for the common-camera comparison: 512 x 512, Cycles CPU, 32 samples, no denoising, eight threads, fixed lights and scale. The original PNG is a source reference rather than a render candidate.

The five P1 skills were exercised with a synthetic headless fixture on Blender 4.5.17. This checks API use and GLB round-trip behavior, not production art quality for characters, rigs, animation, Geometry Nodes or hard-surface assets.

## Validation results

| Gate | Result | Evidence |
|---|---|---|
| Requested skill inventory | 15/15 present | [Inventory](SKILL_INVENTORY.md) |
| `skill-creator` schema validator | 15/15 passed | `.../v3-skilled/qa/skill-creator-validation.json` |
| P0 real-asset reconstruction | Executed on `banana-01.png`; CPU only | `tools/asset-worker-v2/prepare_banana_tree_v3.py`, `build_banana_tree_v3.py`, `render_banana_tree_v3.py` |
| P1 Blender API fixture | Pass on Blender 4.5.17; GLB reimport contains mesh, armature and action | `.../v3-skilled/qa/skill-smoke/skill-smoke-report.json` |
| Common-camera comparison | V2, pre-skill V3 and skill-guided V3 rendered at eight azimuths | `.../v3-skilled/qa/common-camera-comparison-final/` |
| Skill-guided preview | 36/36 at 10-degree intervals, 512 x 512, 32 samples | `.../v3-skilled/renders/preview-10deg-final/` |
| Runtime HD | 8/8, 1024 x 1024, 64 samples, denoised, CPU | `.../v3-skilled/renders/runtime-hd-final/` |
| Master 4K | Four final views; see [performance report](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/benchmarks4/performance-report.md) | `.../v3-skilled/benchmarks4/master-4k/frames/` |
| GLB structural round trip | Pass; 46 imported meshes, 220,508 triangles, UVs present, embedded images, base at z=0, 3-unit height | `.../v3-skilled/qa/glb-validation.json` |
| Topology and UV | 14/14 tagged closed volumes closed and outward-facing; zero degenerate faces, zero over-shared edges; zero out-of-bounds UV loops | `.../v3-skilled/qa/topology-validation.json`, `uv-inspection.json` |
| Visual review | Codex inspection performed; issues recorded; owner approval pending | `.../v3-skilled/qa/annotated-runtime-visual-qa-final.png` |
| Tester compare controls | Pass; rotation, wrap, 36-view preview, V2/source/V3 selection, comparator toggle and runtime framing; nine relative links checked | `tools/asset-worker-v2/test_v3_compare_lab.cjs`; local HTTP GET/HEAD smoke |
| Tester policy | Candidate is isolated beside V2; no Production asset replacement or deployment | `.../v3-skilled/integration-manifest.json` |

The P1 fixture status is `PASS_API_AND_GLB_SMOKE_NOT_ART_APPROVAL`. Blender's glTF importer adds a duplicate-suffixed copy of the smoke action; action presence was checked, but action fidelity for production characters remains unvalidated.

## Measurable effect on the banana pilot

This is one controlled pilot, not a blinded multi-asset study. It provides evidence about corrections and costs in this asset, not a guarantee that the skill pack improves other assets.

| Metric | Pre-skill V3 | Skill-guided V3 | Observation |
|---|---:|---:|---|
| Connected source texture islands | 27 | 26 | One fewer extracted island after correcting diagonal component splits |
| Opaque source coverage assigned | 99.1815% | 98.3324% | Decreased 0.8491 percentage points; 1.6676% remains unassigned for review |
| Blender mesh objects | 45 | 34 | Final scene also has 12 curve objects; curves become meshes in GLB |
| Blender curve objects | 12 | 12 | Separate stems and midribs remain curves in the editable BLEND |
| Blender mesh vertices | 28,616 | 77,844 | Increased as closed fruit and sheath geometry was thickened and corrected |
| Blender mesh faces | 26,904 | 76,599 | Increased with the denser component volumes |
| Same-rig eight-angle render time | 12.2856 s | 12.4372 s | Final candidate is 1.2% slower in this run; no speed gain is established |

The skill-guided workflow found and corrected an undersized trunk, below-ground mesh points, diagonal alpha-mask over-sharing, and closed-volume normal direction. The final GLB carries 14 closed volumes (trunk and 13 fruit pieces). The common-camera comparison shows improved trunk continuity over the pre-skill model; V2 still reads strongly as a one-view relief. Source coverage regressed slightly, and the 90-degree and rear views need art direction. These findings are specific to this pilot. Iteration counts were not instrumented, so no reduction in iteration count is claimed.

## CPU pilot findings

The earlier V3 thread check was followed by a V3.1 actual-asset sweep at 16, 24, 32, 48, 56, 64, 96 and 112 threads plus a repeat at 16. The latest single-render timings and a same-workload one-versus-two-worker comparison are in [`CPU_NUMA_BENCHMARK.json`](CPU_NUMA_BENCHMARK.json). On that workload, 112 threads had the shortest internal render time (3.2064 s versus 8.1125 s at 16), while the two-worker batch was only about 2.6% faster and sampled peak combined RSS was about 76% higher. The sweep is short and redirected OS exit codes are unavailable; it does not establish sustained stability, NUMA affinity or a system-wide optimum. The queue therefore keeps one worker and 16 threads as its conservative initial profile.

## Remaining failures and limits

- The 90-degree profile is narrow: its measured alpha bounds are 302 x 810 pixels at 1024 x 1024, versus 759 x 768 at 0 degrees.
- At 180 degrees the trunk hides much of the source-facing fruit bunch. Unseen anatomy and rear texture are inferred from one source PNG.
- The 25-degree orthographic camera is a Golden Reference review rig. The actual runtime is Phaser 2D with responsive zoom; pixel scale and placement still require Tester calibration.
- Technical checks establish export structure, UV presence and topology constraints, not artistic approval or gameplay suitability.
- The P1 fixture does not validate final production asset quality, draw budgets or device performance.
- No independent human artist score or owner approval is claimed. The provisional rubric assessment and annotated evidence are in [Before/after comparison](BEFORE_AFTER_VISUAL_COMPARISON.md).

## Related files

- [Before/after visual comparison](BEFORE_AFTER_VISUAL_COMPARISON.md)
- [External skill audit](EXTERNAL_SKILL_AUDIT.md)
- [Blender compatibility matrix](BLENDER_COMPATIBILITY_MATRIX.md)
- [Skill inventory](SKILL_INVENTORY.md)
- [Technical Artist Workflow](TECHNICAL_ARTIST_WORKFLOW.md)
- [Asset Production Standard](ASSET_PRODUCTION_STANDARD.md)
