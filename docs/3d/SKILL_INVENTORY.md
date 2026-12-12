# YZ Blender Skill Inventory

Skills are project-scoped under `.agents/skills/`. P0 is the tested banana-tree production path. P1 is compatibility-smoke-tested in headless Blender 4.5.17 using synthetic fixtures; it is not behaviorally validated against a shipped character, prop or procedural production asset. All 15 requested skills passed the skill-creator schema validator.

| Skill | Tier | Use it for | Validation state |
|---|---|---|---|
| `yz-blender-core` | P0 | Selecting Blender 4.5.17 execution paths and keeping builds reproducible | Tested in Banana Tree V3 |
| `yz-image-to-3d` | P0 | Segmenting and reconstructing one source image into explicit 3D components | Tested in Banana Tree V3 |
| `yz-organic-modeling` | P0 | Curved, deformable foliage, fruit and organic forms | Tested in Banana Tree V3 |
| `yz-procedural-vegetation` | P0 | Component-based trees, leaves, sheaths, stems and fruit | Tested in Banana Tree V3 |
| `yz-uv-texturing` | P0 | Source-preserving UVs, island mapping and distortion inspection | Tested in Banana Tree V3 |
| `yz-material-shader` | P0 | Source color, alpha, lighting and export-safe material setup | Tested in Banana Tree V3 |
| `yz-sprite-rendering` | P0 | Ortho renders, transparent sprites, rotations and contact sheets | Tested in Banana Tree V3 |
| `yz-visual-qa` | P0 | Evidence-led comparison, scoring and human review records | Tested in Banana Tree V3 |
| `yz-game-asset-optimization` | P0 | Geometry, texture, scale, pivot and GLB delivery checks | Tested in Banana Tree V3 |
| `yz-blender-cpu-optimization` | P0 | CPU-only thread and memory benchmarks on the Windows dual-socket host | Tested in Banana Tree V3 |
| `yz-hard-surface-modeling` | P1 | Props, buildings and mechanical parts | Blender 4.5 bevel + GLB fixture passed; no production prop review |
| `yz-geometry-nodes` | P1 | Blender 4.5 Geometry Nodes authoring | Deterministic Geometry Nodes evaluation + GLB fixture passed |
| `yz-character-modeling` | P1 | Stylized YZ characters and character proportions | Mesh/UV/scale + GLB fixture passed; no character identity review |
| `yz-character-rigging` | P1 | Deformation rigs, weights and export validation | Bone hierarchy/normalized weights + GLB fixture passed; no production pose review |
| `yz-character-animation` | P1 | Game-ready character clips and motion validation | 24 fps keyed action + GLB fixture passed; no production animation review |

## Common contracts

- Blender target: 4.5.17 LTS, CPU-only and headless-capable. The executable is `C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe` on the validated host.
- Project standards: [ART_DIRECTION](../../docs/game-dev/ART_DIRECTION.md), [visual identity bible](../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [asset fidelity](../../docs/game-dev/ASSET_FIDELITY_STANDARD.md), [world scale](../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), and [deployment policy](../../docs/DEPLOYMENT_POLICY.md).
- Production scripts are in `tools/asset-worker-v2/`; QA artifacts remain under the isolated Tester Lab. Skills do not authorize Production asset replacement.
- 25-degree orthographic is a review candidate from project art direction, not a measured game camera. Calibrate a runtime camera in Tester before treating it as a runtime preset.
- Current game runtime uses a Phaser 2D camera with responsive zoom over the authored sprite plane; the V3 25-degree orthographic rig is a comparison view, not a measured 3D game camera. See the Tester integration note and actual camera code before naming any camera preset.
- Full definitions, criteria and failure corrections live in each skill's `SKILL.md`. The production sequence is in [TECHNICAL_ARTIST_WORKFLOW.md](TECHNICAL_ARTIST_WORKFLOW.md).
- Behavioral results and limits are in [SKILL_VALIDATION_REPORT.md](SKILL_VALIDATION_REPORT.md); the banana pilot comparison is in [BEFORE_AFTER_VISUAL_COMPARISON.md](BEFORE_AFTER_VISUAL_COMPARISON.md).
