# PSL-02 Docker Runtime Target Diagnosis and Correction

**Status:** primary local Docker Tester now serves the canonical HD Project Lab scene. This is a technical runtime pass, not production readiness or owner art approval.

## Finding

The screenshot target was the existing Tester at `http://127.0.0.1:3013`. Its Compose service had no `build` context or Dockerfile build. It ran `node:24-bookworm-slim`, mounted the sibling `YZ-V4-Docker-Package-20261212` to `/srv/tester`, and used `scripts/deploy/psl02-static-server.mjs`. The live container was `yz-factory-v4-tester-1` in project `yz-factory-v4`.

That package launched the V4 Phaser runtime (`phaser-world.ts` / `modular-outdoor.ts`). Its measured map fingerprint was **32 × 16 tiles at 20 px**, or **640 × 320 px**. The captured build identity reported source commit `3af43f5a0b3057d4c5ff2fe31ea47ea56635bb96`, `sourceDirty: true`, and no HD scene identity. The desktop and mobile captures show the Legacy layout. This diagnosis explains why the earlier Docker screenshot did not match the HD PSL-02 work in Project Lab.

## Correction

The existing `compose.asset-factory-v4.yml` now serves the canonical package generated from the committed Project Lab scene. The service is pinned to the Node image digest, bind mounts the generated package read-only, uses the HD static server, and only reports healthy when the served scene ID is `psl02-hd-living-map`. The primary Tester remains on port 3013; the temporary duplicate HD service on port 3014 was stopped and its compose definition removed.

The source is the recovered PSL-02 scene from `codex/psl02-living-map-20261208` at `f59f46d557fb27d506d301502e93532d0efcfe52`, then the integrated Project Lab source at `6d4291b14687987e35cf891fc5caecc6292b407e`. No map was regenerated. The Docker package builder copies committed Project Lab files and writes explicit build and scene manifests.

| Runtime metadata | Verified value |
| --- | --- |
| Primary Tester | `http://127.0.0.1:3013/lab/psl02/` |
| Container | `yz-factory-v4-tester-1`, healthy, 0 restarts |
| Image | `node@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f` |
| Container source mount | `YZ-ProjectLab-PSL02-HD-Docker-Package-20261212-integrated-v2` → `/srv/tester` (read-only) |
| Build ID | `3bc64ced482350ae63f6feb12f2810c7e9def8bad3094a1b8c6b713d83be0658` |
| Project Lab source commit | `6d4291b14687987e35cf891fc5caecc6292b407e` |
| Lab tree SHA | `88a6771bd4bbfaf95747d7b0a9974654e1629cbf` |
| Game model SHA | `227fa5466bf6bb695825d342bf0ad3dfedffcc27` |
| Map revision | `psl02-living-map-f59f46d5-integrated-6d4291b1` |
| Scene / renderer | `psl02-hd-living-map` / `Project Lab PSL-02 Canvas 2D` |
| Canonical base commit | `f59f46d557fb27d506d301502e93532d0efcfe52` |

Project Lab owns the HD world dimensions, map layout, placements, collision and pivots. Legacy map coordinates and footprints are not imported. The scene shares crop rules and farm projection sources; it does **not** claim full Legacy inventory, economy, NPC, authentication, save or interaction parity.

## Runtime validation

The regression guard rejects the Legacy 32 × 16 × 20 fingerprint and checks the served build identity, source hashes, scene manifest, 48 × 24 HD grid, plot reachability, collision samples, owner slots, asset loading, browser errors and external requests.

| Check | Result |
| --- | --- |
| HD grid | 48 × 24 logical cells; `core.T=40` contract units and 1920 × 960 contract world. Canvas uses 20 internal units per cell; displayed player-relative scale still needs review. |
| Farm | 48 / 48 plots reachable |
| Spatial audit | 35 footprints clear; 0 overlaps; 13 targets; 797 reachable cells |
| Project Lab self-tests | 78 checks |
| River / bridge / map edge | river blocked; bridge approach walkable; map edge blocked |
| Gameplay sample | hoe and plant at tile 9,8; seed count 12 → 11 |
| Faucet | WAT-14 open and closed state toggled at tile 11,12 |
| Asset load | Banana Tree V3.1, FRM-09, WAT-14 open and closed loaded |
| Existing HD content batch | 51 / 51 owner-bound candidate images and 9 / 9 surface materials loaded; the Project Lab loader checked their embedded SHA-256 values |
| Browser / network | 0 browser errors, 0 failed requests, 0 off-origin requests |
| Mobile viewport | 393 px viewport; no horizontal overflow |
| Production state | no production replacement; owner visual approval pending |

Banana Tree V3.1 is placed at HD tile `[43,4]`; FRM-09 at `[7,6]`; WAT-14 at `[11,12]`. The Banana Tree camera evidence freezes the player-follow camera for capture, then restores it. The runtime uses the existing 0° sprite because the current game camera does not rotate; its BLEND, GLB and eight-direction renders remain preserved in Project Lab.

The other 50 candidate image rows and nine material rows were already present in the recovered PSL-02 scene. This pass reused them and verified their local file hashes through the existing loader. The machine-readable batch record is inventory/load evidence only; it does not assign unverified Legacy functions or imply spatial or owner approval for every row.

## Visual evidence

These captures compare the actual old port 3013 runtime with the corrected Project Lab runtime at the same desktop and mobile viewports.

| Before correction: Legacy runtime | After correction: canonical HD scene |
| --- | --- |
| ![Legacy Docker Tester before correction, desktop](evidence/psl02-docker-target-20261212/before-legacy-desktop-1280x900.png) | ![Canonical PSL-02 HD Docker Tester at the corrected primary port, desktop](evidence/psl02-docker-target-20261212/primary-3013-hd-desktop-1280x900.png) |
| ![Legacy Docker Tester before correction, mobile](evidence/psl02-docker-target-20261212/before-legacy-mobile-393x852.png) | ![Canonical PSL-02 HD Docker Tester at the corrected primary port, mobile](evidence/psl02-docker-target-20261212/primary-3013-hd-mobile-393x852.png) |

The corrected primary port was then independently checked on desktop and mobile after the compose switch. [Banana Tree V3.1 in the HD scene](evidence/psl02-docker-target-20261212/after-banana-v3-1-in-map-desktop-1280x900.png) shows its authored `[43,4]` placement. [WAT-14 open](evidence/psl02-docker-target-20261212/after-wat14-open-desktop-1280x900.png) and [closed](evidence/psl02-docker-target-20261212/after-wat14-closed-desktop-1280x900.png) captures show the state change. Manual review confirms the map is visibly distinct from Legacy; the mobile view still needs art review for irrigation-pipe continuity, and the Banana Tree camera capture does not place the player in the same frame for a scale judgment.

## Remaining gates

- Visual composition is demonstrated in the game, but owner approval is pending. Some scene-scale and environmental continuity judgments still need human review.
- Only the sampled crop and irrigation interactions passed. Full gameplay parity, Legacy saves, economy, inventory, NPC routes, account-backed saves and engine-level behavior are not validated.
- Runtime candidates remain in the isolated Project Lab / local Docker path. Nothing was promoted to Production; no Vercel endpoint was touched.
- The broader intake still requires per-function spatial contracts, runtime checks and visual review. This correction removes the wrong-target blocker; it does not mark all 248 candidates complete.

## Evidence files

The [evidence manifest](evidence/psl02-docker-target-20261212/evidence-manifest.json) records byte size and SHA-256 for screenshots, QA reports, scene manifests and Docker inspection. `runtime-target-validation.json` contains the before/after comparison. `runtime-primary-tester-validation.json` records the independent post-switch check of port 3013. `candidate-batch-validation.json` lists the 51 pre-existing owner rows and nine surface materials checked by the runtime loader.
