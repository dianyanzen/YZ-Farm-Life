# PSL-02 Project Lab → Runtime Progress

Status: **CANONICAL HD SCENE SERVED BY PRIMARY LOCAL DOCKER TESTER; FULL LEGACY REPLACEMENT NOT READY**.

## Current canonical source

- Project Lab is the canonical development source. Docker receives a reproducible package built from committed `lab/psl02` files.
- Recovered map baseline: branch `codex/psl02-living-map-20261208`, commit `f59f46d557fb27d506d301502e93532d0efcfe52`.
- Current integrated Lab source: commit `6d4291b14687987e35cf891fc5caecc6292b407e`; tree SHA `88a6771bd4bbfaf95747d7b0a9974654e1629cbf`.
- Scene `psl02-hd-living-map`; revision `psl02-living-map-f59f46d5-integrated-6d4291b1`.
- Main Tester: `http://127.0.0.1:3013/lab/psl02/`.

## P0 runtime-target correction — 2026-12-12

The previous port-3013 service mounted `YZ-V4-Docker-Package-20261212` and ran the Legacy Phaser 32 × 16 × 20 map. Its source identity was `3af43f5a0b3057d4c5ff2fe31ea47ea56635bb96`, dirty, with no HD scene identity. That diagnosis and the desktop/mobile before captures are recorded in `docs/game-dev/PSL02_DOCKER_RUNTIME_TARGET_20261212.md`.

`compose.asset-factory-v4.yml` now pins the runtime image and mounts the package generated from the Project Lab source read-only. The same primary port 3013 now redirects to the HD scene and reports scene ID `psl02-hd-living-map`. The duplicate temporary port-3014 container was stopped. The previous progress entry that identified port 3013 as HD based on the older `c6a6f81...` package is superseded.

## Current scene and integration proof

- 48 × 24 logical cells; build identity contract `core.T=40`, world 1920 × 960. The current renderer projects using 20 internal units per cell; final displayed scale against the character still needs visual review.
- 48 farm plots, all 48 reachable; 35 footprints clear; no overlaps; 13 targets; 797 reachable cells; 78 Project Lab self-tests.
- River collision blocks traversal, bridge approach is walkable and map boundary is blocked.
- Scoped gameplay check: hoe and plant tile `[9,8]`; seed count 12 → 11. WAT-14 at `[11,12]` opens and closes irrigation.
- Current HD candidates: Banana Tree V3.1 at `[43,4]`, FRM-09 nursery at `[7,6]`, and WAT-14 open/closed states at `[11,12]`. Existing Banana Tree BLEND, GLB and eight directional renders are preserved.
- Browser check on the primary Docker port passed on desktop and mobile: no browser errors, failed requests, off-origin requests or horizontal overflow.
- `productionReplacement=false`; owner art approval remains pending.
- The existing PSL-02 loader batch contains 51 HD candidate images and 9 HD surface materials; the primary Docker run loaded and SHA-checked all 60. This records technical availability, not 60 approved Legacy replacements.

## Known limits and blockers

- The PSL-02 scene shares crop rules and farm projection from the Legacy codebase, but it owns its HD layout, scale, placements and collision. Full Legacy save, inventory, economy, NPC, authentication and interaction parity has not been proven.
- Automated map and runtime checks do not constitute artistic approval. Player-relative scale, visual continuity, and overall Legacy identity still need owner review.
- 248 intake candidates remain to be reconciled against function and spatial contracts. Existing mapped assets should be reused when the role fits; no bulk Legacy replacement is authorized by this technical pass.
- Production replacement count remains zero. No Vercel endpoint was changed.

## Evidence

- Primary comparison report: `docs/game-dev/evidence/psl02-docker-target-20261212/runtime-target-validation.json`.
- Post-switch port-3013 report: `docs/game-dev/evidence/psl02-docker-target-20261212/runtime-primary-tester-validation.json`.
- Build identity, Lab scene manifest, integration manifest, Docker inspection and screenshot SHA-256 manifest are in the same evidence directory.

## Next work

1. Review the candidate placements and player-relative scale in the corrected primary Tester.
2. Continue the next existing HD asset family in Project Lab using exact function, ground anchor, collision and depth contracts; rebuild the same Docker Tester.
3. Re-run desktop/mobile gameplay and visual checks for each batch, update `ASSET_INTEGRATION_MATRIX.json`, and retain Legacy fallbacks.
4. Keep full Legacy mechanics/save compatibility and owner visual review as explicit gates before any Production promotion.
