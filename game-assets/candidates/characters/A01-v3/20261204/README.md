# A01 V3 native animation candidate — 2026-12-04

**PILOT_ONLY / NOT ADMITTED.** The owner selected the original manually generated V3 design. This directory is outside public runtime delivery; do not load any files into the game or deploy. See `docs/game-dev/A01_V3_NATIVE_ANIMATION_CHECKPOINT_20261204.md` on main.

- `rigged-3d/A01_V3_ContactIK_Candidate.glb` is the latest cumulative candidate, not a Golden Master. Khronos and visual approval pending.
- `rigged-3d/history/` contains six superseded GLBs, including candidates with known stale bounds. Preserve for rollback/reproduction, never admit them to runtime. Both BoundsFixed files passed the owner's local Khronos validator; the grouped morph and contact IK files have not been validated with Khronos.
- `pilot25/` contains exactly 80 individual 512x512 RGBA frames and the original manifest. All 80 SHA-256 digests, alpha bounds and dimensions were independently rechecked for this handoff. Pilot scale 220 px/world-unit, anchor (256,448), camera 25 degrees. Not a canonical scale decision.
- `review/` contains comparison views, contact sheets and GIFs for human review only, not artwork for runtime consumption or cropping.
- `qa/` contains structured generated reports and original source hashes, not raw console logs. Some historical reports say Khronos NOT_RUN because they predate the owner's validation.
- `tools/a01-glb-renderer/a01-v3-pilot/` contains the four available standalone Python scripts. Early wrist/arm/ground scripts were not retained separately. Do not assume this pilot works with other characters.

Original source GLBs and private reference photographs remain in owner storage. No production catalog, save schema, dialogue, runtime code, Vercel settings or deployment is changed. Before integration: validate latest GLB, audit asset/category index scope, review self-intersection/accessories and actual game-scale motion, and pass applicable Issue #10 gates. No automatic deployment.
