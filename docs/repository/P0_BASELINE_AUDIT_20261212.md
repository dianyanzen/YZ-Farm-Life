# P0 baseline audit, 12 December 2026

The primary local Tester still serves the committed HD page. Read-only HTTP observation at 16:24 ICT returned scene `psl02-hd-living-map` with renderer `Project Lab PSL-02 Canvas 2D`. The complete page response matches the committed page after reproducing the identity script injection in the pinned static server. No container, source package, image, asset or deployment was changed.

Return to [project progress](../3d/PROJECT_PROGRESS.md). Machine-readable evidence: [runtime observation](evidence/p0-runtime-observation-20261212.json) and [16-file hash verification](evidence/p0-evidence-hash-check-20261212.json).

## Provenance chain

| Meaning | Value |
| --- | --- |
| GitHub default main | `12ffc2ca9d63b1839742a3070f476d3c18f989ab` |
| Integration branch tip / evidence commit | `7e3f8e42eba3042062aac562c654b3090ec00c28` |
| Recovered HD base | `f59f46d557fb27d506d301502e93532d0efcfe52` |
| Scene source commit in package | `6d4291b14687987e35cf891fc5caecc6292b407e` |
| Lab scene Git tree | `88a6771bd4bbfaf95747d7b0a9974654e1629cbf` |
| Scene page Git blob | `5136c99666e34e7c0f04d718f8a4d9db4a5b8198` |
| Shared model Git blob, historically called `gameSha` | `227fa5466bf6bb695825d342bf0ad3dfedffcc27` |
| Build ID | `3bc64ced482350ae63f6feb12f2810c7e9def8bad3094a1b8c6b713d83be0658` |
| Map revision | `psl02-living-map-f59f46d5-integrated-6d4291b1` |
| Page source SHA-256 | `d898594c2c3550386d81409b3d3e3dbd649b5cab8f065362d41cd123ecc55824` |
| Served page SHA-256 after identity injection | `df9b531cf10bdbeaff730b22f315c8d6d6835c7343693d207a2117480fa9a976` |

`gameSha` is the blob of `src/lib/game/model.ts`; it is not a commit for the complete game. The package reports workspace `sourceDirty=true` and `projectLabSourceDirty=false`. Treat that as scoped scene provenance, not a clean whole-workspace build. The manifest field `treeSha256` contains a 40-character Git tree ID despite its name. The file-index SHA-256 is a separate 64-character digest.

The [pinned packaging script](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/tools/asset-factory-v4/runtime/build-hd-project-lab-tester.mjs) packages committed scene paths; the [server](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/tools/asset-factory-v4/runtime/psl02-hd-static-server.mjs) injects build identity after the CSP meta element. This explains the different source and served page hashes. This audit compared the entire resulting response, not only a scene-name substring.

## Historical result versus current observation

The [P0 diagnosis](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/game-dev/PSL02_DOCKER_RUNTIME_TARGET_20261212.md) documents the old Legacy Phaser target and its correction. The [primary-port validation](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/game-dev/evidence/psl02-docker-target-20261212/runtime-primary-tester-validation.json) records desktop/mobile results at the scene source above: 48 reachable plots, 78 core checks, clear footprints, hoe/plant and faucet interactions, boundary checks and no recorded browser/network errors. Those checks were not rerun in this editorial task.

The [batch report](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/game-dev/evidence/psl02-docker-target-20261212/candidate-batch-validation.json) supports 51 sprite loads and nine surface loads with loader hash checks. It does not establish that every row was drawn in an active owner slot. The old matrix's `allOwnerSlotsBound=true` is therefore not carried forward as a proven fact. Full technical QA, semantic Legacy replacement and owner visual approval are separate states in the [matrix](../3d/ASSET_INTEGRATION_MATRIX.json).

The current observation checked `/__health`, `/build-identity.json`, `/runtime-scene-manifest.json` and `/lab/psl02/`. It did not fetch and rehash all 532 package files or inspect gameplay in a browser. The historical Docker record describes the pinned Node image, read-only package mount, 512 MiB memory cap and one-CPU limit; this audit does not claim those settings were re-inspected live.

## Evidence integrity and limits

All 16 entries in the pinned [evidence manifest](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/game-dev/evidence/psl02-docker-target-20261212/evidence-manifest.json) match committed Git blob bytes and sizes. Verification used `git show <commit>:<path>` as a byte buffer and SHA-256, avoiding Windows checkout line-ending conversion. It preserves the original before/after desktop/mobile screenshots without republishing or editing them.

Still open: whole-map visual acceptance, fence/soil/scale/pipe defects, a complete per-asset contract ledger, inventory/economy/NPC/save parity, and clean reproducible package verification. Successful evidence hashing and page identity are not artistic approval or a release PASS.
