# PSL-02 Overhaul V2 — Local Docker QA (2026-12-07)

## Kriteria penerimaan untuk versi HD utama

> HD menjadi versi utama YZ Farm Life yang lebih indah daripada Legacy, tanpa kehilangan mekanik dan kenyamanan bermain yang sudah tersedia di Legacy.

Ini adalah gate promosi, bukan klaim bahwa kandidat Docker saat ini sudah mencapainya. Sebelum HD menggantikan Legacy, buat matriks perilaku per sistem dari renderer/model aktif (`src/lib/game/model.ts` dan UI terkait), lalu buktikan setiap baris pada HD: pergerakan dan kontrol; alat/tas; berkebun dan panen; waktu, hari dan istirahat; ekonomi/pasar; memancing; quest/progres; interaksi NPC; simpan/muat dan kompatibilitas save; serta aksesibilitas dan kenyamanan desktop/mobile. Setiap perilaku harus tetap berfungsi dengan aset dan komposisi HD, lalu dibandingkan pada tugas yang sama dengan Legacy.

Kandidat di laporan ini **belum memenuhi gate tersebut**: ia adalah laboratorium PSL-02 lokal yang menjalankan subset kebun (cangkul, tanam, siram, istirahat, panen), tanpa NPC, ekonomi, memancing, quest, atau simpanan persisten, dan belum terhubung sebagai pengganti renderer Official. Tidak ada penghapusan mekanik Legacy di main, karena tidak ada perubahan pada runtime Official.

## Scope and build

- Isolated worktree: `codex/psl02-asset-implementation-20261207`, based on `36c3d7cb73188e1abaf88f22d5738cf057e36115`.
- Docker candidate: `http://127.0.0.1:3005/lab/psl02/` (`yz-farm-life-asset-20261207-qa`). Source is bind-mounted read-only; container root filesystem is read-only; only localhost port 3005 is published.
- A reusable Docker Compose workflow is now tracked in `compose.psl02-qa.yml` with a small static server at `scripts/deploy/psl02-static-server.mjs`. It publishes only to `127.0.0.1:${PSL02_HOST_PORT:-3002}`; host source edits remain writable and appear immediately through read-only mounts. `YZ_SERVER7_ORIGIN` remains exclusively for Server 7.
- `3003` remains the rollback baseline and `3004` remains an untouched source comparison. No public deployment or production service was changed.
- Current candidate has local uncommitted changes. This is not a Git commit or a public deployment revision.
- Compose verification: `docker compose -f compose.psl02-qa.yml config --quiet` passed; service health was `healthy`; root filesystem was read-only, user was `1000:1000`, and all Linux capabilities were dropped. A temporary host HTML file was changed from “version one” to “version two” and the second response appeared without rebuild or restart, then the fixture was removed.
- The Compose smoke was run at `http://127.0.0.1:3002/` and returned the same 71-core desktop/mobile PASS. The existing LAN listener on `10.32.73.7:3002` was left intact; loopback Docker mapping remained separate.

## Implemented and rendered

- The current nursery and grass masters remain active in their existing render slots.
- Nine existing masters now feed the existing prop renderer: faucet, tank, tank stand, compost, banana plant and four trees. Their locations, behavior/collision contracts and single-object ownership were retained; tree sizes were calibrated against the existing alpha silhouettes. The tank stand is drawn as a support sub-object at the tank anchor.
- Individual 256×256 RGBA runtime derivatives are mapped to their source master hashes and runtime hashes in `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/asset-integration-map.json`.
- The presentation was changed to place the status strip and controls below the world canvas. The floating farm card and minimap are hidden; fixed camera zoom and rotation are retained. Touch landscape framing was adjusted so the world and controls remain visible.
- Three `plot-2-8` soil images were harmonized with the matching `plot-8-9` states to remove the one inconsistent tile style. This is a visual pilot correction; it duplicates bytes across different plot ownership, so atomic ownership and final fidelity are **not approved**.

## Verification

Final command: `node scripts/deploy/smoke-psl02-evaluation.mjs`, pointed only at the local Docker URL.

Result: `PSL02_EVALUATION=PASS | CORE=71 | DESKTOP=PASS | MOBILE=PASS | NPC=0 | EXTERNAL=0`.

The saved evidence records 48/48 reachable plots, 814 reachable tiles, zero console errors, zero external requests, and a successful desktop hoe → plant → water → rest → ripe → harvest loop. Mobile 390×844 records joystick movement with no viewport overflow. The abstract faucet toggle and legacy game rules are preserved; this does not validate physical water simulation or Official runtime parity.

Additional manual QA observed the faucet interaction and player route, loaded the nine replaced assets from Docker with HTTP 200 and matching hashes, and confirmed touch joystick input at 844×390 landscape without scrolling/overflow. The gameplay code smoke does not constitute owner visual approval.

Screenshots are in `C:\Data - Dian Septian\App\YZ-Farm-Life\YZ-PSL02-Asset-QA-evidence-20261207\`:

- `desktop-assets-integrated-water.png` — new tank, stand and faucet in scene, with status and controls below playfield.
- `desktop-east-master-integration.png` — candidate trees, banana and compost in their rendered scene locations.
- `desktop-ripe-crop-final.png` — final desktop gameplay smoke.
- `mobile-390x844-final.png` and `mobile-landscape-844x390.png` — mobile controls and layout.
- `before-426eb97-water.png`, `before-426eb97-east.png`, `before-asset-implementation-water.png` — retained baseline comparisons.
- `summary.json` — previous QA run summary; latest run summary is also saved under the candidate worktree at `tmp/psl02-evaluation-evidence/psl02-evaluation.json`.

## Asset disposition

| Group | Disposition |
|---|---|
| 2 masters already in active scene | Nursery and ground grass retained and hash-mapped. |
| 9 additional masters from main | Installed as runtime derivatives with existing renderer bindings; technical smoke passes. |
| Older nursery master | Still unused; compare against active nursery before replacement. |
| 251 PSL-02 production masters on the separate artwork branch described in the 2026-12-07 audit | Not bulk-installed. The audit reports no approved runtime files or placements; geometry, owner binding, visual scale and anchors require per-item review. |
| Bridge deck/rail/foundation/ramp, riverbank, soil candidates and warung furniture | Candidate-only until source-to-object mapping, pivots, collision, access and occlusion are verified. The worktree does not claim these master files are present in the main checkout. |
| Existing WIS candidates | Not substituted into this scene without matching the audited geometry and interaction contracts. |

The active scene is now using the new faucet/tank/stand/compost/banana/tree artwork, so “assets were created but not applied” no longer describes those objects. It remains true for most of the candidate catalog. This work is not a complete HD asset replacement.

## Status and remaining blockers

| Gate | Result |
|---|---|
| Local Docker desktop/mobile gameplay smoke | **PASS** |
| Plot reachability and basic crop loop | **PASS** |
| External network / NPC regression | **PASS** — zero observed |
| Active master-to-runtime mapping | **PASS** for 11 mapped entries; three soil states retain the atomic-ownership caveat above |
| Per-device visual scale, fidelity and occlusion approval | **BLOCKED / PENDING owner review** |
| 251-manifest completion and runtime registration | **BLOCKED / NOT DONE** |
| Official Canvas/Phaser runtime parity, login/save, Vercel and production release gates | **NOT TESTED** |
| Docker commit/source revision label matching this dirty worktree | **NOT ESTABLISHED** |

Next actionable step: review the candidate screenshots and approve/reject visual scale and identity; then process bridge, bank, soil and furniture candidates one owner at a time with verified pivots/collision before expanding scene integration. Do not promote to Official based on this Tester smoke.
