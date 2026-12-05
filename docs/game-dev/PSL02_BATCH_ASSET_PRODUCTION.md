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
