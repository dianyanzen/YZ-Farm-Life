# PSL-02 Camera and Asset Scale Remediation — 8 December 2026

## Scope

This pass corrects the visibly slanted and oversized home-garden fence in the isolated PSL-02 Tester. It does not approve or integrate any candidate into the canonical runtime. The current environment candidate catalogue contains 256 masters; the Tester loads 54 object candidates and 9 surface materials. This report concerns the assets actually used in the reviewed garden scene.

## Verified scale contract

The current lab renderer uses `TILE = 20` and `BODY = 58`. `BODY` is the actor reference/collision diameter; the sprite draw path scales the visible A01 image to `BODY / 2`, or 29 world pixels. The previous fence attempt incorrectly treated 58 px as the rendered silhouette height. That made a 27 px fence almost as tall as the player on screen.

The environment grid is axis-aligned. The A01 artwork contract specifies a 25-degree front elevation. That is an elevation angle, not a left/right camera yaw. A 2D PNG cannot prove an exact camera angle, so this pass checks direct-front framing and straight, non-diagonal rails in the asset and in-game screenshot; exact 3D camera calibration remains a separate visual-review item.

## Disposition and changes

| Asset | Result | Visible world bounds | Scale against 29 px rendered player |
|---|---|---:|---:|
| HOM-15 | Rejected for this scene; archived master remains available | Prior in-game geometry read as slanted/off-axis | Not used |
| HOM-17 | Rejected; prior proposed 42 × 240 px exceeded the six-tile edge | Too tall and visually heavy | Not used |
| HOM-18 | Archived scale study; its 27 px height was nearly player-height | 39.75 × 27 px | 0.93×; not used |
| HOM-19 | West run, repeated twice | 12.18 × 60 px per module | 0.42× across the fence |
| HOM-20 | North run, repeated four times | 39.75 × 10.15 px per module | 0.35× tall |

The crop area is 8 × 6 tiles. Four HOM-20 modules span its north side; two HOM-19 modules cover its west side. The east and south edges remain open. Fence placement is visual-only and does not change collision, plot access, or gameplay.

## Evidence

- Native ImageGen source files and provenance are recorded in `game-assets/candidates/environments/psl02/production-masters/manifest.json`.
- Desktop and mobile screenshots plus the full browser report are in `evidence/psl02-environment-art-20261208/fence-calibrated-v7/`. The code under test is commit `5de06b93ffbd90bed4be2a399005701f164a7068`.
- The screenshot review confirms straight horizontal north rails and a straight vertical west run, no diagonal fence members, and lower scale relative to the rendered character. The exact 25-degree source camera remains unmeasurable from these 2D images; owner visual approval is still pending.
- `node tests/game-hd-farm-assets.mjs`: PASS — 54 exact PNG master hashes, RGBA decoding, alpha bounds and uniform scaling; 9 surface-material hashes and seamless edges.
- Optimized isolated Tester build: PASS — 78 core checks; desktop, mobile portrait and mobile landscape PASS; 48/48 plots reachable; 0 console errors; 0 off-origin requests; 0 NPCs.
- The smoke report verifies 4 north modules, 2 west modules, open east/south sides, and unchanged gameplay collision.

## Remaining review boundary

This is a correction of the concrete mismatch shown in the home-garden screenshot, not final art approval for all 256 masters. Other candidates remain governed by the existing asset disposition and visual-review records. Do not promote this Tester-only fence candidate to the canonical game until the owner approves its in-game appearance and the applicable integration gates pass.
