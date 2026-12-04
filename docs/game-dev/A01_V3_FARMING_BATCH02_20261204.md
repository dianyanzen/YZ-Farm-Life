# A01 V3 Farming Batch 02

Status: FARMING_POSE_PILOT_ONLY / NOT_ADMITTED. Generated locally in ChatGPT using Python, from ActivityBatch01 SHA-256 9f1b8e687dbba63ad924c507392f446f939890812701e2e10baf46d3eff59b27. Candidate SHA-256 970ab2f2256481c116973e18a208e68b5a8d2b37e7c60b25dc354bb28b6e90c3. Generator Git blob 2c83862beb3b4c5e72127b37e2bac3045a5a833c matches executed local source (SHA-256 ae58a3ed99871b9e184234f08fe2f2ae1687d0689bb906e61bbf3a0270454711).

## Contract and technical results

Read main src/lib/game/field-engine.ts and src/app/game/game-client.tsx. Preserve existing gameplay: planting and harvesting use empty hands, and action frames follow the existing impact/recovery/end times. Do not introduce a new gameplay timer or reward trigger.

| Action | Hold phase endpoints (ms) | Frames |
|---|---|---:|
| Hoe | 135 / 275 / 420 | 12 |
| Seed | 90 / 170 / 290 | 12 |
| Water | 130 / 350 / 500 | 12 |
| Harvest | 115 / 245 / 520 | 12 |

Four additional STEP clips, 49 tracks each, 48 distinct 512x512 RGBA individual frames at 25 degrees, 220 texture px/world-unit, anchor 256/448. Hash, alpha bounds, format and inventory checks passed. Minimum canvas margin 40 px; minimum mesh height 0.000999987 world-unit; maximum sampled foot clearance 0.013541 world-unit; quaternion norm error <= 5.96e-8. Six previous animation JSON entries and original BIN prefix, nodes, skins, meshes, images, textures and materials are identical. Ten clips total. New clips are discrete holds rather than continuous interpolation; these checks are at authored poses, not a full trajectory/collision proof. All four directions include per-frame left/right wrist joint positions in world and projected texture coordinates. These are provisional wrist sockets, not hand grip pivots. The two-bone arm solver clamps unreachable targets; no physical tool fit has been validated.

## Visual blockers

- Hoe: two-hand targets exist but palms and shaft grip need actual tool alignment, wrist orientation and soil contact.
- Water: pose changes are too subtle, need actual can rotation and pour alignment.
- Seed/harvest: crouch and reach exist, but their silhouettes are too similar and contact with soil/plant remains unverified.
- Batch 01 re-audit: held seated frames 2/3 have left-foot clearance 0.025/0.023 world-unit; hips at y=0.456/0.468. Seat contact is not established. Sleep has no mattress-fit validation and eyes remain open. Do not claim these were fixed.
- Existing morph is grouped and affects both hands; individual thumb/finger grip is unavailable.
- Khronos, browser, runtime, visual approval and release gates remain NOT RUN or REVIEW_REQUIRED. No runtime assets admitted. Locomotion-only renderer remains pinned to ContactIK; generic sampling helper interpolates tracks and must not be used as proof of STEP playback between keys. No automatic deployment.

## Reproduction

From clean candidate checkout, existing Python environment:
```powershell
$src = "game-assets/candidates/characters/A01-v3/20261204/rigged-3d/A01_V3_ContactIK_Candidate.glb"
$root = Split-Path (Get-Location).Path -Parent
$b1 = Join-Path $root "YZ-A01-V3-Batch01"
$b2 = Join-Path $root "YZ-A01-V3-Batch02"
# Run Batch01 only if its exact verified GLB has not already been produced.
python tools/a01-glb-renderer/a01-v3-pilot/a01_activity_batch01.py $src $b1
if ($LASTEXITCODE -ne 0) { throw "Batch01 failed" }
python tools/a01-glb-renderer/a01-v3-pilot/a01_farming_batch02.py "$b1/A01_V3_ActivityBatch01_Candidate.glb" $b2
if ($LASTEXITCODE -ne 0) { throw "Batch02 failed" }
```
Both generators require new output folders. Reuse existing hash-matching Batch01 output instead of rerunning. Binary output not uploaded in this checkpoint; only exact source and documentation committed. Existing local GLB and sprites are preserved.

Next: prioritize tool/hand contact and fixture calibration over additional mass rendering. Then faucet, fish, eat, drink and weight shift. Use existing PSL-02 lab and actual runtime contracts. No new branches, Meshy credits, Blender, or deployment.
