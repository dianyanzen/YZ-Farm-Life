# A01 V3 action coverage and native QA — 2026-12-04

Status: PILOT_ONLY. Reviewed candidate input commit 6aee5904b16921d7aa9886b1eb3162bdee9d7b99. Main baseline 09b70626cffe28fb422978bfc8909fe24b19f341. No runtime asset admission, deployment, new Meshy tasks, or Actions configuration changes.

## Executed

The GitHub commit inventory contains the original 112 handoff files. The local bundle snapshot was audited with the newly committed audit_locomotion.py; its local Git blob hash cd13169ad066d960384ab95844db8246dc28620b matches the GitHub source file. This is local execution against the bundle, not execution on a GitHub-hosted runner.

Command from repository root: `python tools/a01-glb-renderer/a01-v3-pilot/audit_locomotion.py .`

- PILOT_INTEGRITY_PASS: 111 inventoried files (excluding inventory itself) matched sizes and SHA-256. All 80 individual RGBA frames matched manifest hashes, slots and alpha bounds; minimum margin 40 px. Source GLB SHA-256 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079.
- All 3 clips: 49 tracks per clip, finite values, strictly increasing key times, normalized quaternions, no sampled mesh penetration beyond 0.001 world-unit tolerance. Morph endpoints match. The audit measures loop geometry after horizontal hip removal, consistent with pilot renderer.

| Clip | Samples | Max endpoint difference at pilot texture scale | Left/right near-ground samples | Toe velocity residual RMS (world units/s) |
|---|---:|---:|---:|---:|
| Idle_9 | 277 | 0.5552 px | 277 / 277 | 0.00456 |
| Walking | 152 | 0.000147 px | 31 / 64 | 0.20754 |
| Running | 95 | 0.000114 px | 19 / 29 | 0.44437 |

Endpoint displacement is descriptive, not a release threshold. Idle seam warrants visual review. Toe speed proxies 0.93708 (walk), 3.39405 (run) world units/s must not be interpreted as game movement speed. The residual is not proof of physical slip; calibrate the animation clock against actual movement speed and approved scale in Tester. The latest two morph GLBs still require Khronos validation; the previous BoundsFixed validation is not transferable.

## Existing action coverage

Source: main `game-assets/catalog/yanzen-identity-v2-plan.json` at 09b70626. Historical plan contains 185 body frames, 16 activity prop frames, 8 expressions, 2 portraits and 1 avatar (212 entries). Preserve legacy runtime artwork and counts until a reviewed V3 migration. The pilot 80 frames are not 80 admitted legacy slots.

| Existing body action | Legacy slots | V3 availability / next step |
|---|---:|---|
| basic | 12 | Idle_9 pilot only; mapping not approved |
| walk | 24 | Walking pilot only |
| run | 24 | Running pilot only |
| weight | 24 | Missing separate clip; inspect runtime semantics before authoring |
| sit | 4 | Missing; seat anchor and clearance |
| sleep | 3 | Missing; bed pose and anchor |
| faucet | 12 | Missing; hand/fixture contact |
| take | 12 | Missing; reach and pickup timing |
| hoe | 12 | Missing; tool grip and soil event |
| water | 12 | Missing; watering can grip and event |
| seed | 12 | Missing; sow event |
| harvest | 12 | Missing; reach and harvest event |
| fish | 12 | Missing; rod grip and existing fishing state machine |
| eat | 5 | Missing; generic consumption body with independent item states |
| drink | 5 | Missing; generic consumption body with independent cup states |

No unimplemented action was simulated by repeating locomotion frames. No additional clips were found in the current GLB. Existing gameplay action set, timing, props, inventory, portraits, IDs and saves must be preserved.

## Ordered work

1. Run Khronos on ContactIK and GroupedFingerCurl. Review inherited warning separately; do not suppress errors. Audit finger/accessory intersection and lighting at actual size.
2. Reuse existing PSL-02 Tester lab; add isolated A01 V3 option only after scope, scale, direction mapping, anonymous/no-network and package checks. Compare standing height, foot pivot, speed and transitions against existing pilot. No new URL or DB.
3. Author one action pilot at a time, starting with sit, sleep, take and tool grip. Validate actual skeleton pose, prop sockets, four-direction requirements as applicable and interaction event timing before batch exports. Then weight, faucet, hoe, water, seed, harvest, fish, eat and drink. Use current action contracts rather than inventing new gameplay.
4. Reconcile exact approved body/prop slots, catalog/category indexes, atomic/fidelity/motion gates, desktop/mobile Canvas/Phaser, and full Issue #10 release checks. Keep canonical runtime unchanged until visual approval.

## GitHub execution boundary

No push workflow runs or combined statuses existed for 6aee5904 at review. Available connector can inspect runs and retry existing failed jobs, but cannot dispatch a new workflow. Do not enable Actions or change billing. Native Khronos, browser/runtime QA and actual release gates are NOT RUN here. The pilot audit is reproducible using the existing Python environment and requires no Blender, Meshy, or Codex.
