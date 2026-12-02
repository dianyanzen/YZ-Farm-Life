# Pasirluyu HD vertical slice — work order 2026-12-02

Status: EXPERIMENTAL_CANDIDATE. Continue existing PR #18 and Issue #10; no additional branch, runtime replacement, production save, database or deployment mutation.

## Evidence and seven work items
1. Candidate v0.1 manifest: 128 exact expected filenames, 128 unique recorded SHA-256, per-clip per-direction counts 8 idle/12 walk/12 run; minimum alpha margin 32 px idle, 39 walk, 35 run. Idle body 424–425 px, walk 415–428, run 400–418. Bottom 480 idle, 468–473 walk, 452–477 run. Prior importer evidence in README; this session reviewed actual PNGs idle front/back, walk right 03, run left 03. Correct direction in sampled poses and consistent clothing, bag; hands too straight/open in run sample. Full animated contact, transition, lighting and fidelity approval PENDING. No claim of complete visual pass.
2. Provisional standard: RGBA 512×512 originals, fixed per-batch scale, no crop/atlas/mirror/rescale per frame. V0.1 ground candidate (256,480), v0.2 comparison (256,448); not interchangeable. Standing 29 logical px, 20px tile, 640×320 map; compare 40/58 logical px without changing collision. v0.2 camera 15° provisional pending scene comparison; 0/25° alternatives remain. Lab v0.1 FPS 8/12/16 provisional; production FPS derived from clip duration/contact and actual speed. Render 2× canvas; downsample to 128×128 in memory after validating original PNG; no exported sheet or shared asset.
3. Implemented local-file static lab `experiments/pasirluyu-hd-vertical-slice/index.html`. Uses current model.ts field footprint, 48 plots x3..10/y8..13, house door (5,4), shed (11,4), warung (19,5), irrigation (2,8), spawn (12,10), road path points. Schematic illustration only, not visual parity with production; no interiors, NPC, portal traversal, login, server, DB or save. No frame binaries served: local file picker validates pinned hashes, alpha and dimensions; no upload. CSP connect-src none.
4. Executed JavaScript syntax, 20 pure core checks and 11 mocked DOM input/render-loop checks; pass. Keyboard/d-pad, immediate tap, repeat/release, blur/cancel, reset and readout verified at mocked API level. Full browser smoke script provided but not executed on exact GitHub HTML. Existing runtime Canvas/Phaser/QA not tested this session.
5. Source GLB documented as only Idle_9, Walking, Running. New activity animations BLOCKED until new authored/retargeted clips and contact calibration. No walking reused as tool motion. Required action matrix below.
6. Lab includes p95 frame timing and 128×128 cached image budget (128 × 128 × 128 × 4 = 8 MiB raw pixel storage, excludes browser overhead). Target 60 FPS desktop and stable >=30 FPS on reference mobile, with 95th-percentile frame <=16.7/33.3 ms respectively; actual device benchmark NOT RUN. Desktop/mobile smoke script fixture only.
7. PR remains draft/candidate. Current main upload ZIP retained until exact import/merge/backup verified; don't delete source prematurely. Docker LAN HTTP no access from current environment. Tester existing project metadata READY and no login protection; actual browser/public access/network smoke not verified. No deployment until scoped tester gates; Official remains blocked by full release QA. Issue #10 remains open.

## Required activity authoring matrix — provisional
| Clip | Frames per direction (initial) | Mandatory contact/prop check |
|---|---:|---|
| SitEnter/SitIdle/SitExit | 6/8/6 | hip rests on seat, feet/furniture stable |
| SleepEnter/SleepIdle/SleepExit | 6/8/6 | bed height and horizontal body, no clipping |
| Hoe | 12 | two-hand grip, tool tip hits selected tile |
| Water | 12 | grip, tilt and stream target, can separate |
| FishCast/FishWait/FishReel | 12/8/12 | grip, line origin and water target |
| Harvest | 12 | reach, pick and return, crop/item separate |

Four directions, separate body PNGs and independent props, no flipping or atlas; counts may change after real timing review. No placeholder output admitted. New source GLB must be hash-locked and preserve Character Bible, mesh/texture identity, skeleton; validate clip names, tracks, loops, neutral transitions, hand/socket, foot/contact, reference poses. Recalibrate v0.2 world scale across all clips without changing approved baseline silently.

## Reproduce
From clean checkout of PR head, install repository dependencies and browser binaries already approved for the project. Run `node experiments/pasirluyu-hd-vertical-slice/smoke.mjs`. Open local index on localhost or file, choose committed 128-frame candidate folder, confirm import success; visually compare all 12 sequences. Record actual device/browser, DPR, p95, clip fps, frame contact and screenshots; all failure cases remain open. Do not replace Official or run production schema migrations. 

## Importer remediation
Added idempotent existing-destination verification (exact file set, SHA-256, normalized manifest) and bounded transient PermissionError retry, without overwriting candidate assets or deleting the source. Six isolated synthetic helper checks passed in the Linux container: retry, successful publication/readback, existing-target refusal, changed file, extra file and changed manifest rejection. Exact complete CLI/Windows real archive run NOT RUN. No source cleanup authorized by this fixture alone.
