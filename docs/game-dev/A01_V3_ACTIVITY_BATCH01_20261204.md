# A01 V3 activity Batch 01 — experimental pose pilot

Status: EXPERIMENTAL_POSE_PILOT / NOT_ADMITTED. Source: existing ContactIK GLB SHA-256 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079. Generated in the ChatGPT local Python environment on 4 December 2026. No Blender, Meshy, or new dependencies. Original source and runtime are unchanged.

## Contract and actual output

Read main src/lib/game/character-activities.ts and docs/game-dev/ASSET_SCALE_PHASE_1_CHARACTERS_AND_ATTACHMENTS.md. The current runtime has four sit slots (down), three sleep slots (down), and three take slots per four directions. Existing hold endpoints are preserved: sit 160/420/2100/2380 ms, sleep 160/370/780 ms, take 165/355/640 ms. The GLB adds three STEP pose clips, not interpolated smooth motion. Each has 49 tracks. Four sit, three sleep, twelve take PNGs were rendered at the existing 25-degree, 512x512, 220 px/world-unit pilot calibration, using independent images and no baked props. All 19 hashes were distinct, PNG hash/dimension/alpha bounds checks passed, minimum canvas margin 22 px. Quaternion normalization and finite/monotonic appended track values passed. Original three animation JSON entries, original BIN prefix, nodes, meshes, skins, images, materials and textures were verified unchanged.

Candidate SHA-256: 9f1b8e687dbba63ad924c507392f446f939890812701e2e10baf46d3eff59b27.
Generator source SHA-256: 761a8d5b4708b72307f835af0e1a7c8345521ff048a4a8b758a1d270575c06ad. Git blob 5cddd5b474e29b5861ca94d1e33aefaeb3c3ee56 matches executed local source.

## Visual review and limitations

Sit: knees bend and pelvis lowers, but a front-only image cannot demonstrate the actual seat contact; chair fit and side profile must be checked. Sleep: body reclines, but eyes remain open and the poses are too similar; no facial rig, so an approved closed-eye corrective texture/morph or separate artwork is required. Take: visible reach in all four views, grouped curl not an individual grip; pickup socket and object alignment need testing. All are candidate poses, not production-ready animation. Support plane was calibrated per authored pose; hip/seat and mattress anchors are not yet established. No new gameplay events or mechanics.

Khronos, self-intersection, browser, runtime, visual approval, smooth motion and release gates: NOT RUN. Existing morph-aware locomotion renderer is pinned to ContactIK and cannot directly consume this six-clip GLB. The generator renders only the new pose clips using its raster functions. Do not replace canonical assets, modify catalogs, or deploy.

## Reproduction

From repository root in the existing Python environment, run:
```powershell
$src = "game-assets/candidates/characters/A01-v3/20261204/rigged-3d/A01_V3_ContactIK_Candidate.glb"
$out = Join-Path (Split-Path (Get-Location).Path -Parent) "YZ-A01-V3-Batch01"
python tools/a01-glb-renderer/a01-v3-pilot/a01_activity_batch01.py $src $out
```
Output directory must not exist. Includes GLB, 19 PNGs, manifest with hashes and contact landmark positions, and review sheet (review only). Source and documentation are committed. Generated binary files are not uploaded by this checkpoint; they can be reproduced locally with the committed source. Preserve original masters. No additional branches or deployments.

Next: evaluate seat and mattress fit at actual scale, repair sleeping face and refine take grip, run Khronos on all new candidates, and run browser QA for the existing local Lab adapter. Do not proceed to mass production before these gates.
