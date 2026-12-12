# Blender Skill Coverage

Fifteen project-scoped skills are present under `.agents/skills/yz-*`. The Banana Tree V3.1 work actively applied the first six listed below. An instruction audit or a smoke test is not a production pass; only the real banana asset has the broad evidence documented here.

| Skill | Current coverage | Actual evidence / next acceptance test |
|---|---|---|
| `yz-blender-core` | Applied | Blender 4.5.17 headless CPU scene building, save, render and GLB path used on banana; repeat on another asset before generalization |
| `yz-image-to-3d` | Applied | Source segmentation, source texture use and multi-angle reconstruction used on banana; compare against owner reference and rear-view ambiguity |
| `yz-organic-modeling` | Applied | Component-based banana trunk, sheaths, petioles, curved leaves, veins and fruit; inspect mesh/UV/contact sheet |
| `yz-procedural-vegetation` | Applied | Six individual curved fronds and explicit peduncle; banana only, palm/rice pilots pending |
| `yz-hard-surface-modeling` | Not validated on a hard-surface pilot | Faucet/door or pipe pilot with dimensional, edge and collision review pending |
| `yz-uv-texturing` | Applied in banana | GLB validator and image/material path checked; full atlas and bake workflows unvalidated |
| `yz-material-shader` | Partial | Existing materials exported in banana; material response across target runtime not yet validated |
| `yz-geometry-nodes` | Not validated | No production Geometry Nodes deliverable evidenced |
| `yz-sprite-rendering` | Applied | 36 10-degree preview views, eight Runtime HD views, and four 4096px Master views completed and contact-sheet inspected |
| `yz-visual-qa` | Applied | Measured common-camera comparisons, annotated evidence, angle contact sheets and animation motion comparison |
| `yz-game-asset-optimization` | Experimental, partially validated | Real optimized master and LOD0/1/2 candidates created and GLB-validated; all four have 36-view Preview and eight-view Runtime HD comparisons. Optimized master and LOD0 are closest in reviewed sheets; LOD1 loses detail; LOD2 is visually degraded and rejected. Game-scale and owner review remain open |
| `yz-blender-cpu-optimization` | Applied, partial | Actual 16/24/32/48/56/64/96/112-thread and repeat sweep, one-vs-two worker batch, resource queue and RSS sampling. Short workloads show throughput; redirected process exit codes unavailable; long-run NUMA, affinity, and service-headroom validation pending |
| `yz-character-modeling` | Not validated in this Blender task | Separate character assets exist in repository; no controlled skill A/B in this run |
| `yz-character-rigging` | Not validated in this Blender task | Banana frond rig exists but does not establish human rigging skill effectiveness |
| `yz-character-animation` | Not validated in this Blender task | Banana wind loop is not a farming character animation pilot |

## Skill effectiveness policy

For each remaining skill, choose one representative source, capture a baseline with the current production workflow, apply the skill, and compare objective checks plus blinded human visual review. Record iteration count, correction defects, render/QA duration, triangles, file size, and runtime screenshot. No improvement claim is made from the presence of skill text alone.
