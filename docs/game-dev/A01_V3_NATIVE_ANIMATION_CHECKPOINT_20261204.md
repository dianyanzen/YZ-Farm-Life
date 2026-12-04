# A01 V3 — native animation checkpoint

Date: 4 December 2026. Status: EXPERIMENTAL_CANDIDATE / PILOT_ONLY. This checkpoint supersedes the proposed Meshy V3.1 alternative in [the earlier handoff](A01_V3_1_MESHY_HANDOFF_20261204.md) as the active A01 development direction. The owner chose their own manually produced V3 black pangsi model. Keep its face, hair, proportions, clothing, textures and existing dialogue portraits. Do not spend additional Meshy credits or require Blender. No runtime replacement, mass production or deployment is approved by this record.

## Verified source and candidate inventory

The rigged original is `Meshy_AI_A01_Yanzen_HD_Chibi_V3_Rigged_20261204_animate.glb`, SHA-256 `687dfae6d91a9d259498e4f802f4a70ab56b6ed4396ac5ca777c32713e4793d8`. It has 45,511 vertices, 55,344 triangles and 24 joints; Idle_9, Walking and Running last 2.0, 1.0333 and 0.6333 seconds. The owner's local backup was hash-verified. The original has zero Khronos errors, one non-root skinned mesh warning and 501 unused-object infos.

| Candidate file (A01_V3_ prefix) | SHA-256 | Scope |
|---|---|---|
| WristPolish_Candidate.glb | bbee2836c17c97df23966195f6a590e14364c713f8dbad430006f6ec278a5596 | Wrist rotation |
| NaturalMotion_Candidate.glb | 8d91b5c8cb27854bd5f39f4205c4643437039215e6b0411c2ad64d436c8a5107 | Arm and elbow correction; stale accessor bounds |
| GroundCalibrated_Candidate.glb | ec2e302b9b21af7e85818488047deffd2b70e1c2d5122a98c68a88c6d099b407 | Constant per-clip vertical calibration; stale bounds |
| NaturalMotion_BoundsFixed.glb | 49a5385caae861d49e801d42da10ed740646cfed55bcf41c43ef56f20440cd5a | Bounds repaired, owner validator PASS |
| GroundCalibrated_BoundsFixed.glb | b9df8faf22d93610a67aadc51adc53b4293968652a90aaaa3e9a46bb3d044839 | Bounds repaired, owner validator PASS |
| GroupedFingerCurl_Candidate.glb | 88c6ff6bf82640e2408435f47070670d15bf2c86c5d365b8407b0b07b7b579cb | Experimental grouped finger morph |
| ContactIK_Candidate.glb | 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079 | Current cumulative candidate; Khronos/visual/runtime QA pending |

All seven hashes were independently checked against the available generated binary files during this handoff. This documentation commit does not upload those binaries. Keep superseded and invalid candidates as historical evidence, never load them in runtime. Original source and private reference photographs remain local. Do not include raw GLBs in the qa-evidence ref.

## Pipeline results

- The Windows independent sparse checkout recovered access to main without modifying the damaged shared Git object database. Python 3.12.10, Node 24.22.1 and npm 11.19.1 were reported. Existing Python environment imports, Three.js, pygltflib and trimesh loader tests passed. No Blender or Meshy credits were used for subsequent refinements.
- Natural Motion initially returned 135 Khronos errors and Ground Calibrated 144, all stale accessor bounds. Metadata-only repair preserved BIN data. The owner ran Khronos validation on both repaired candidates and reported PASS. The inherited non-root skinned mesh warning and unused-object infos are not evidence of runtime failure or a license to ignore new errors.
- Grouped finger curl is a single morph with 1,030 affected vertices (526 left, 504 right), zero new degenerate triangles in sampled area checks, and weights idle 0, walk 0.4, run 1. No individual finger or thumb rig; self-intersection checks remain pending.
- Contact IK uses a two-bone left-leg adjustment with preserved bone lengths. On the recorded sampled 2 cm threshold, left contact samples improved from 0/152 to 31/152 walking and 0/95 to 19/95 running. No sampled ground penetration; foot sliding remains dependent on runtime speed. Body lean measurements do not prove physical balance.
- The isolated morph-aware pilot renderer produced 80 individual 512x512 RGBA PNGs (16 idle, 32 walking, 32 running) at 25-degree orthographic elevation, anchor (256,448), 220 px/world-unit and 2x supersampling. Manifest records per-frame hashes; scale is experimental, not an approved runtime contract. Preview GIFs/contact sheets are review only, never runtime atlases. Base-color lighting is not full PBR.

## Source and integration handoff

Four standalone Python scripts are available in the generated handoff: repair_animation_bounds.py, a01_procedural_hand_curl.py, a01_foot_contact_ik.py and a01_morph_preview_renderer.py. The latter three are A01-specific and use pinned source hashes, not general NPC production tools. Early wrist/arm/ground correction scripts were not retained as standalone files. Preserve candidate binaries, scripts, individual pilot frames and sanitized QA summaries in an isolated non-runtime candidate package; do not copy private photos, raw console logs, environment details, installed node_modules, virtual environments, secrets or signed URLs into Git. Binary transfer requires native Git because the current direct Git network is unavailable. The separate candidate commit must be reviewed before integration to main; use [skip vercel], no deployment.

Remaining gates: Khronos validation on the newest two morph candidates, accessory/self-intersection and motion visual review, lighting, foot sliding at actual game speed, transition behavior, calibrated HD scale, asset/catalog index audit, desktop/mobile Tester lab, and existing Issue #10 strict gates. No claim of release approval or change to existing Vercel endpoints.
