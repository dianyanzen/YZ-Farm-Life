# Yanzen A01 v2 Asset Audit and Production Progress

Audit date: 2026-11-28 (Asia/Bangkok)  
Repository base checked: `origin/main` at `f657426fdec2bd8691e7ade71b0cc34563ac372b`  
Working branch: `codex/a01-deterministic-pipeline-20261128`

## Current state

The identity plan contains 222 tracked deliverables: 84 motion frames, 111 activity body frames, 16 activity props, 8 expressions, 2 portraits, and 1 avatar candidate. Its status remains `MASTER_FILES_STORED_QA_PENDING`: 10 expression/portrait master binaries are stored but still need QA, while 212 other entries are marked `NOT_STARTED`. That status is a plan state, not a direct assertion that all corresponding source files are missing.

The 15 identity masters are present under `game-assets/masters/characters/A01/identity-v2/`: four body views, one canonical portrait, eight expression portraits, one phone portrait, and one profession portrait. Their dimensions are mostly 1024×1536 for body views and 1254×1254 for portrait images. They remain candidates pending visual/technical QA.

The 111 activity-body PNGs and 16 activity-prop PNGs referenced by the plan are present in the runtime tree. They need visual identity/quality audit before being treated as v2-approved. The 8 expression PNGs and 2 special portrait PNGs are stored as masters; runtime integration is still pending. The avatar entry has no corresponding master candidate or verified runtime consumer yet.

The A01 motion plan covers 12 basic frames, 24 walk frames, 24 run frames, and 24 weight-carry frames. The legacy basic source/runtime frames exist, but are slated for re-authoring and are not accepted as A01 v2 art. The walk, run, and weight-carry frames are absent from the current motion source/runtime directories. The checked-in `motion-frame-plan.json` is broader (144 slots across legacy actors) and is not the A01 identity plan.

## Basic animation production candidates

Individual high-resolution candidates currently staged locally (not runtime-approved):

| Direction | Left step | Neutral | Right step |
|---|---|---|---|
| Down | Candidate | Candidate from earlier pilot | Candidate |
| Left | Candidate | Candidate | Candidate |
| Right | Candidate | Candidate | Candidate |
| Up | Missing | Missing | Missing |

The currently staged high-resolution candidates are in `game-assets/candidates/characters/A01-v2/high-resolution/basic/`. The down neutral pilot is in `game-assets/candidates/characters/A01-v2/basic/down-01.png`. All remain generation candidates: generated images must be inspected individually, normalized/exported to the contracted 24×32 runtime canvas at foot anchor (12,30), and reviewed for identity, anatomy, clothing, accessory placement, pose readability, and consistency before runtime use.

## Remaining work before the requested push

1. Complete and inspect the 12 basic frames; export and QA each runtime-size frame.
2. Generate and individually audit all 24 walk, 24 run, and 24 weight-carry frames.
3. Audit the 111 activity bodies and 16 props; re-author any that fail A01 identity/style QA.
4. QA all 15 identity masters, then create and integrate individual expression and portrait runtime assets with safe fallbacks.
5. Resolve the avatar candidate/consumer question from the app before creating or wiring an avatar asset.
6. Update the catalog with actual per-file paths, hashes, dimensions, and QA results; integrate only assets that pass review, run relevant checks, and push the complete reviewed batch.

No runtime art has been replaced by these new candidates. No new changes from this production pass have been pushed to GitHub.
