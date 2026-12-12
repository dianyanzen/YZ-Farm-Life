# Asset Quality Standard

The governing sources are [ART_DIRECTION.md](../game-dev/ART_DIRECTION.md), [YZ_VISUAL_IDENTITY_BIBLE.md](../game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [DEPLOYMENT_POLICY.md](../DEPLOYMENT_POLICY.md), the Golden environment reference described in the art direction, and the existing Legacy game. Treat Legacy as the gameplay identity and scale baseline; HD assets must evolve it without changing gameplay mechanics, camera contract or controls by assumption.

## Required loop

`Reference analysis → segmentation → blockout → geometry → topology → UV → texture → material → render → inspect → correction → validation → isolated Tester review`.

At each critical stage, save evidence. Label a technique honestly: full volume, curved leaf surface, cross-plane, relief, or billboard. A successful file export never proves artistic quality.

## 100-point professional review rubric

| Category | Points | Observable review |
|---|---:|---|
| Visual identity and source fidelity | 20 | Palette, shapes, texture character and recognizable source identity at the actual game display size |
| Form, silhouette and anatomy | 20 | Front/side/rear/diagonal silhouette, organic component flow, plausible occlusion and no accidental duplication |
| Geometry and topology | 15 | Component separation, normals, seam quality, UV stretch, manifold expectations by component, no unintended intersections |
| Texture, UV and material | 15 | Source coverage, texel use, no obvious stretching/repetition, alpha and lighting compatibility |
| Camera, grounding and game scale | 15 | Foot pivot, contact shadow, tested world scale, collision footprint, depth and view-size readability |
| Technical delivery | 10 | Blender reopen, GLB validation/roundtrip, resource/performance, metadata and reproducible hashes |
| Animation (where applicable) | 5 | Motion continuity, foot/pivot stability, loop seam and target frame-rate readability |

Score with a named reviewer, view set and evidence IDs. Automated metrics can supply evidence only for measurable subcriteria. Current Banana V3.1 has no owner artistic approval and therefore no release score; earlier provisional scores are not owner acceptance.

## Gate labels

- `MEASURED`: script/validator output directly supports this check.
- `VISUALLY_REVIEWED`: named reviewer inspected rendered evidence and recorded defects.
- `OWNER_APPROVED`: owner explicitly accepted the candidate.
- `TESTER_PASSED`: candidate passed the isolated runtime Tester workflow on a recorded build.
- `PRODUCTION_READY`: all mandatory technical, visual, rights and integration gates passed. This work order does not authorize deployment.
