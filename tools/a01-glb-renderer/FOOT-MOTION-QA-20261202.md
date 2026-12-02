# A01 v0.5 foot motion diagnostics — 2 December 2026

## Server 7 v0.4 evidence
Owner execution of exact render_ground_v04.py blob 1e1510d0c46522bf2437e8c3e59b910ddc3fdbe6: 384/384 PNG hashes verified against manifest, 96/96 Idle frames pixel-identical to v0.3, shared scale and anchor unchanged, render duration 40.7218984 s. Sampling union counts: Idle 280, Walking 161, Running 104 (545 times). Idle unchanged; Walking downward offset 0.3698675632653786 logical px, Running 0.21603830887236788. Minimum sampled mesh height becomes zero in both moving clips, Idle minimum -0.0009758905430796687 within tolerance. Near-ground sole p05 sample counts before/after: Idle 560/560, Walking 0/38 (322 foot samples), Running 0/22 (208 foot samples). The prior prototype used slightly different time-union counts. No second v0.4 render or visual/runtime verification yet.

## v0.5
New foot_motion_qa.py, commit 5bf822203103184273409e0e5b50354ae6842e01, blob 33a4aace12ee6a5b7ec00b673a96cd3a16570735. Exact file tested twice locally on actual locked GLB and 384 local v0.4 prototype PNGs with an assembled compatible manifest fixture (not Server 7 manifest). JSON reports byte-identical. Validates source, expected frame paths and hashes, scale, ground, clip duration, offset range. Uniform >=120 Hz grid includes endpoint, samples 241/125/77 (443 total). Uses hip-relative toe motion on XZ plane, fits nonnegative +Z constant speed on intervals where both endpoints satisfy sole p05 threshold. This is a diagnostic proxy, not physical support or gameplay pixel velocity; no speed changes or IK. No lateral correction. Endpoint-to-start toe position mismatch reported separately; does not certify entire loop.

| Clip | Threshold logical px | Candidate forward model-plane logical px/s | In-place RMS px/s | Residual RMS px/s | Contact intervals |
|---|---:|---:|---:|---:|---:|
| Walking | .35 | 34.2195 | 34.4375 | 3.8694 | 28 |
| Walking | .5 | 25.0647 | 25.7852 | 6.0532 | 121 |
| Walking | 1 | 15.7645 | 31.8100 | 27.6289 | 162 |
| Running | .35 | 99.3454 | 99.9427 | 10.9098 | 15 |
| Running | .5 | 89.3171 | 90.6796 | 15.6599 | 32 |
| Running | 1 | 84.8721 | 86.6249 | 17.3379 | 42 |

At .35 threshold lateral RMS Walking 2.2178, Running 2.1079; residual remains. Idle fitted speed zero, RMS 1.0467; natural hip sway removed by existing renderer may contribute. Strong threshold sensitivity precludes setting final game speed. Verify forward direction, ground support, projection into screen plane and actual game movement in existing isolated Pasirluyu QA lab. No runtime speed change. No merge/deploy. Server 7 v0.5 NOT RUN, licensing/fidelity, grip/occlusion, importer Windows remediation, complete visual/runtime QA pending.

Usage: python tools/a01-glb-renderer/foot_motion_qa.py <source.glb> <v04-frames-folder> <new-report.json>
