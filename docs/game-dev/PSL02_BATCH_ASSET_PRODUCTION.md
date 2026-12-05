# PSL-02 batch asset production

Owner workflow decision, 5 December 2026. Scope: PSL-02 only, existing Tester lab. Planning and candidate staging, not production admission or release approval.

## Sequential asset admission — superseding owner decision, 5 December 2026

The owner has replaced batch delivery with a one-asset-at-a-time workflow to prevent mixed, mislabeled or visually contaminated candidates. The batch remains a planning queue only. Do not start the next generation until the current asset is resolved and its accepted candidate upload has been verified, or a blocker has been explicitly recorded.

For each asset: reconcile existing consumers and sources; assign the unique owner and ID; generate one isolated object in one image; inspect it visually and technically; regenerate or fix failures; verify alpha, dimensions, edge cleanliness, absence of unrelated objects or baked terrain, fidelity, provenance, unique bytes and hashes; upload the accepted individual master and candidate metadata to GitHub; verify the remote bytes and path; then advance the queue. Never crop composite outputs into production assets. Keep rejected outputs separate from accepted candidates. Preserve existing files and follow the retention policy. Do not label a file approved if calibration, visual review or technical checks remain pending.

A per-asset candidate commit is now authorized within this scope. Store masters outside public runtime delivery and keep candidates isolated from official runtime consumers. Per-asset upload does not authorize per-asset deployment, replacement of approved artwork, bypassing visual approval or activating gameplay. Compare the pilot against A01 and the environment in the existing Tester lab before mass HD production. Integrate and test scale, pivots, collision, occlusion, interaction, desktop/mobile and performance before Tester promotion. Official release remains subject to all gates. If the available connector cannot transfer exact binary bytes, record BLOCKED and preserve the verified candidate for a supported transfer; never substitute a placeholder, fabricated hash or textual PNG.

## Verified starting inventory

Source: main, `experiments/pasirluyu-hd-vertical-slice/world-v2.html`, D.objects and ENVIRONMENT_ASSETS; frozen package inventory in `scripts/deploy/psl02-tester-previous-inventory.json`. This is a source audit of HD V2, not an audit of every branch or the latest deployed pixels. The candidate has 17 object instances, 19 footprint boxes including two farm blocks, 48 plots and 13 approach targets. There are 22 registered artwork parts for eight objects: home (5), shed (3), warung (9), benchN (1), table (1), benchS (1), coop (1), feeder (1). Preserve these as candidates pending visual review; do not infer final visual approval from technical hashes.

## P0 queue — missing artwork bindings in HD V2

These nine objects currently have procedural fallback in this lab. Search the existing catalog and inspect candidates before authoring new files. Missing bindings do not prove the art is absent from the repository. IDs and coordinates below come from D.objects; all footprints are 1×1 logical tiles.

| ID | Existing anchor tile | Candidate artwork | Priority |
|---|---|---|---|
| nursery | 15,1 | Seedling nursery/tray; establish independent component ownership before splitting | P0 |
| faucet | 10,12 | Outdoor farm water tap | P0 |
| tank | 10,13 | Farm water storage tank | P0 |
| compost | 43,15 | Compost container | P0 |
| banana | 43,4 | Individual banana plant | P0 |
| tree1 | 39,9 | Individual tree, species to be reviewed | P0 |
| tree2 | 43,9 | Distinct individual tree | P0 |
| tree3 | 42,12 | Distinct individual tree | P0 |
| tree4 | 45,13 | Distinct individual tree | P0 |

Pilot candidates: banana, tree1, faucet. Use existing 25-degree camera direction as calibration reference, original warm Sundanese stylized chibi artwork, isolated transparent background, no labels or other objects. HD V2 reference is 58 world px standing character and 40 world px tile; these are lab targets, not a new production scale contract. Define exact displayed dimensions and pivots by comparison in the lab rather than guessing from generation canvas size. Preserve ground footprints and target access.

P1 after pilot: remaining P0 bindings, then evaluate terrain, riverbank, road and bridge surfaces and vegetation against approved geography. Keep water and road seams, bridge dependencies and farming access unchanged. P2: density and decorative details only after layout approval; establish one owner per instance and collision/occlusion rules. Do not add new buildings, NPCs, portals, animals or gameplay merely to reach an arbitrary asset count. The earlier conversational 130-file estimate is not an inventory or a commitment.

## Evidence and limitations

No generated binary, image QA, calibration approval, runtime integration, browser test or deployment is established by this document. Existing assets may be reusable subject to ownership and fidelity checks. Record actual generated and accepted counts separately; report rejected/missing inputs and Git transfer blockers. Follow AGENTS.md, atomic asset skill, ART_DIRECTION.md and the deployment policy.

## Sequential checkpoint — banana-01 (5 December 2026)

Status: LOCAL_CANDIDATE / GIT_BINARY_TRANSFER_BLOCKED / LAB_CALIBRATION_PENDING. The earlier composite and terrain-bearing outputs are rejected. Revised isolated banana artwork has no baked soil, rocks or grass. PNG RGBA 1312×1199; alpha range 0–255; visible bounds (37,12,1275,1183), exclusive right/bottom; one connected nonzero-alpha silhouette after clearing alpha below 16 and three tiny disconnected remnants. No crop, resize or assembly. Original generated source SHA-256 `0fdbb6c5d49fe09197bc42bd7ffebb3b32ed8a828478faa78b515df5a43f76f6`; cleaned candidate `banana-01.png`, 1,251,101 bytes, SHA-256 `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef`. Expected Git blob SHA-1 `2c9e6bbacc1fe8fbf25f5d7ff6c04a03284e3c1d` (computed locally, not a verified remote blob). Proposed isolated candidate path: `game-assets/masters/psl02/candidates/banana-01.png`. Connector lacks direct transfer from generated local file to binary Git blob in this session. Binary not committed; no runtime binding, scale approval, calibration or deployment. Preserve candidate for exact-byte transfer and verify before advancing the queue. Fruit and blossom are integral to this static plant candidate; harvest functionality or separate states are not authorized by this artwork.

## Sequential checkpoint — tree-01 (5 December 2026)

Owner follow-up: check GitHub before each next generation; proceed with one remaining asset when the previous transfer blocker is recorded. The root tmp inventory and proposed banana candidate path were checked; banana-01.png was not present. Its local SHA-256 still matches the previous checkpoint. Do not regenerate it.

Status: LOCAL_CANDIDATE / GIT_BINARY_TRANSFER_BLOCKED / LAB_CALIBRATION_PENDING. One young mango tree (tree1), without fruit, baked ground or unrelated objects. PNG RGBA 1312×1199, visible bounds (75,25,1241,1182), exclusive right/bottom. Cleared alpha below 16 and removed 21 tiny disconnected components; retained the largest silhouette, no crop, resize or assembly. Cleaned candidate `tree-01.png`, 1,393,927 bytes, SHA-256 `d9a87625e9943c6ecee328e8c76ca397b5705ef3332b8bd18e8ae9440db081a6`; original generation SHA-256 `5a200d4c3ac0345809f764d8ffd3a78b45866e048e6cb5a5f75fa01c58550f83`. Expected Git blob SHA-1 `a66577ad16b0fa76c6d92358a51904406c0c1544` (local computation only). Proposed candidate path `game-assets/masters/psl02/candidates/tree-01.png`. Visual isolation and technical alpha checks passed; in-game scale, lighting and occlusion remain unverified. No binary committed or deployed. Retain both candidates individually and verify exact bytes when transfer becomes available. Next pilot: faucet.

## Sequential checkpoint — faucet-01 (5 December 2026)

Status: LOCAL_CANDIDATE / GIT_BINARY_TRANSFER_BLOCKED / LAB_CALIBRATION_PENDING. Before generation, checked main tmp inventory and proposed candidate directory; banana-01 and tree-01 were absent from both. Recomputed both local SHA-256 values and matched prior checkpoints. The owner-authorized sequential continuation after recorded transfer blockers remains in effect.

One isolated galvanized farm faucet assembly (faucet), red handle, no terrain or unrelated objects. PNG RGBA 1159×1358; alpha range 0–255; visible bounds (206,124,916,1261), exclusive right/bottom. Alpha below 16 cleared, one connected silhouette retained; no crop, resize or assembly. Cleaned candidate `faucet-01.png`, 627,194 bytes, SHA-256 `0acdeafe86122a82ff69df415f7d8f3ba7cc567c70ad7717b32d8c65653cc7cf`; original source SHA-256 `14b2017076b4b52301b3dfc2fc2360c7363906f4ace018ce6740e3089a6f5249`. Expected Git blob SHA-1 `4c3fdb7b19e3304b2e7ddf88165e3ef3b2eff365` (local computation only). Proposed path `game-assets/masters/psl02/candidates/faucet-01.png`. Visual isolation and technical alpha checks PASS; scale, ground pivot, water outlet hotspot, interaction and occlusion require Lab review. Three local pilot candidates, zero binary transfers verified. No runtime changes, replacement or deployment. Next generation candidate: tree2 (tree-02.png), subject to existing asset reconciliation and GitHub check; pilot calibration remains pending.

## Sequential checkpoint — tree-02 (5 December 2026)

Status: LOCAL_CANDIDATE / GIT_BINARY_TRANSFER_BLOCKED / LAB_CALIBRATION_PENDING. Checked main tmp, tmp/asset-remediation and the proposed candidate directory before generation; none of the previous three candidate PNGs were present. One isolated guava tree (tree2), with a distinct open canopy and mottled trunk, without fruit, baked terrain or unrelated objects. Species selection is a proposed visual variation, not a gameplay or harvest change. PNG RGBA 1312×1199, alpha range 0–255, visible bounds (30,15,1254,1143), exclusive right/bottom. Cleared alpha below 16 and ten disconnected single-pixel components, keeping the largest eight-connected silhouette; no crop, resize or assembly. Cleaned candidate `tree-02.png`, 1,389,104 bytes, SHA-256 `bb52780018514543bdae01bdcd70afc11d213be6b2672a17c7afcdd10142680d`; original SHA-256 `d876759f7ab7d61f9d8f29bf3b6ce5f52164e6450aef6917cd15650f4ad01329`. Expected Git blob SHA-1 `0489b293efb1c2ac71d34c2b669e5dc0de5a877e` (locally computed, not verified remotely). Proposed path `game-assets/masters/psl02/candidates/tree-02.png`. Initial visual isolation and alpha QA PASS; final visual consistency, scale, pivot, occlusion and lab approval pending. Four local candidates; no verified binary transfer or deployment. Next: tree3 (tree-03.png), subject to repository check and pending calibration.

## Sequential checkpoint — tree-03 (5 December 2026)

Status: LOCAL_CANDIDATE / GIT_BINARY_TRANSFER_BLOCKED / LAB_CALIBRATION_PENDING. Checked main tmp and the proposed candidate directory before generation; prior candidate PNGs were not present. Single isolated young jackfruit tree (tree3), glossy dark-green foliage, no fruit, baked terrain or unrelated objects. Species is a proposed visual variation, not a harvest mechanic. PNG RGBA 1312×1199, alpha range 0–255, visible bounds (90,22,1221,1179), exclusive right/bottom. Cleared alpha below 16; one eight-connected silhouette of 625638 pixels remained, no detached components above threshold. No crop, resize or assembly. Cleaned candidate `tree-03.png`, 1,353,209 bytes, SHA-256 `e3c6c8b749a6aea1abb760a2bf802438c366cee3f6d562f6df621ccda2d218ba`; original SHA-256 `caccb10f0067dbca6c3eb80150c694415d2a2b1408947c91d8d151fa3a5cc85d`. Expected Git blob SHA-1 `39d0a35b43b94b503b7e6c3d6b418b090f80102d` (locally computed only). Proposed path `game-assets/masters/psl02/candidates/tree-03.png`. Visual isolation and technical alpha QA PASS; final species differentiation, visual scale, pivot and occlusion require Lab review. Five local candidates, zero confirmed binary transfers; no runtime change or deployment. Next: tree4 (tree-04.png), following repository check and pending calibration.
