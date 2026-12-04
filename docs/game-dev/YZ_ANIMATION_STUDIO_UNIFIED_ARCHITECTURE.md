# YZ Animation Studio — Scientific Motion and Authoring

Status: UNIFIED_OFFLINE_MVP / NOT_ADMITTED. Single development workbench, not a new public service or separate runtime. This supersedes the proposal to build separate Scientific Motion Engine and Motion Authoring Studio products. Reuse native Python GLB tools, scale registry and existing PSL-02 lab. Keep A01 design and scale, original masters, Indonesian player content and existing runtime unchanged.

## Architecture and responsibility

- Source/provenance: exact GLB hash, clip, sample time, rig roles, morph weights, scale registry, independent prop geometry and fixture references. Preserve source versions.
- Scientific Motion Engine (Python): skeleton sampling, geometric joint angles, foot contact proxy, gait phases, root-compensated toe drift and later anatomical constraints, support/mass estimates, trajectories, collision and IK. Separate measurements, thresholds, assumptions, findings and approval. No metre inference from model units.
- Motion Authoring (browser): reference video, source sprite, skeleton overlay, motion trails, timing draft, pose notes, and synchronized scientific graphs. Future skeletal key editing and curve editor must produce non-destructive candidate tracks, never overwrite source.
- Shared session contract: source SHA, clip, direction, source frame/time, draft hold durations, pose labels, metric provenance and gate results. Draft timing is not gameplay timing and must not silently change the source-time graph.
- Candidate compiler and QA (future integration): edit tracks with interpolation semantics and all morph targets, validate accessor bounds, contact/limits/self-collision, Khronos, visual review; render individual RGBA at calibrated scale. Only approved results enter existing PSL-02, then existing release work order #10. No new Vercel endpoint.

## Implemented local MVP

The actual self-contained HTML was built and smoke-tested. Includes 10 action groups / 147 sprite previews. All 80 locomotion images were byte/hash verified against the existing Pilot25 manifest and ZIP and paired with the exact ContactIK GLB 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079. Remaining 67 historical action images are preview only, no scientific overlay or fresh provenance proof. This is intentionally not the latest six/multi-morph activity rig. Keep later impact and seat corrections intact. The 25-degree skeleton projection matches the renderer's horizontal hip removal, 220 px/model-unit and (256,448) anchor.

| Clip | Source samples incl. endpoints | Near-ground L/R % | Neither near ground % | Mean spine lean degrees | Hip excursion model units | Root-compensated toe residual proxy units/s |
|---|---:|---|---:|---:|---:|---:|
| Idle_9 | 121 | 100 / 100 | 0 | -6.054 | .002883 | .039835 |
| Walking | 63 | 20.968 / 40.323 | 43.548 | 1.227 | .045606 | .296388 |
| Running | 39 | 21.053 / 28.947 | 50 | 10.341 | .045816 | .684523 |

223 samples, target 60Hz, endpoint excluded from phase proportions. Contact proxy: min strongly foot-weighted vertex height <= .02 model units. Not force/contact evidence; threshold sensitivity must be reviewed before interpreting flight. Hip height is not center of mass. Included knee/elbow angles are geometric proxies, not anatomical limits. Toe residual is root-compensated in-place diagnostic, not actual game slip or measured physical speed. Source-time metrics remain immutable during preview timing edits. Walking near-ground asymmetry and high neither-near-ground fraction are the next engineering focus; do not declare gait approved.

Browser smoke: Chromium 1280x900 and 390x844, both PASS with zero page errors/external HTTP requests. Tested action selection, skeleton/trails, graph, frame step, timing/label change, JSON export/reset, playback, missing science warning, and responsive width. Browser blocked file:// navigation by administrator, so final contents tested using set_content. No game/browser integration, GLB modification, dynamics, pose/curve editing, actual new IK, or release QA.

## Handoff and next gates

Local development ZIP SHA256 3fce8045686e33ff561bb9cdbb12c3826a23a16260b2246c7408f3c6193db146. Nine files, includes builder scientific_motion.py (SHA256 7578670ef7a81c302e3ff85e7537f60d628fe338d1451b0b7bd62b76b04afc9b), HTML template (c75562a51d510c3cd0b6b54c106e533cdd55110882141f4d2c7f4e52d74b1f96), motion_report.json (ae5d86972ff92ddaf7300779efea7846bb7f383756f6f1cd8530da667409bd4f), browser_qa.json, dependency, reference gallery, README, test source and final standalone HTML (0af76052e4ff75ce11b6f28773aa514bc0269bb9fa012f5bdf50db0f2debcc26). Exact source and binary output are local, not yet uploaded by this documentation commit. No further dependency installation or Meshy credits required for the MVP.

P0: locomotion key-pose blocking based on human reference, contact sensitivity and bilateral foot constraints, gait timing and runtime speed calibration, generalized STEP/LINEAR multi-target sampler. P1: skeletal key/graph editor, approximate segment mass/support engine, full-body and ergonomic tool authoring, continuous trajectory and collision validation. P2: secondary physics and production integration. Keep existing PR #20; no merge or deployment.
