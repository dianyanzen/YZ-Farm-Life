# PSL-02 Project Lab progress

Updated 14 December 2026. The owner requested consolidation of all open PR work into `main`. Documentation-only changes can merge after review; runtime and integration descendants still require dependency review, native regression and Docker QA. Vercel remains frozen under Issue #10. The candidate is unreleased; owner visual approval and full Legacy gameplay parity are open.

Project Lab is the canonical HD replacement source. Docker validates packages built from that source. Legacy owns gameplay rules, identities, inventory, economy and save compatibility; its layout and collision are not automatically the HD world's spatial contract. Use the existing Lab and preserve Banana Tree V3.1, FRM-09 and WAT-14. The visual direction is original 2D HD pixel art with the established Sundanese identity.

## Read and update in this order

| Purpose | Active reference |
| --- | --- |
| Working rules and scope | [AGENTS.md](../../AGENTS.md) |
| Asset direction, identity and fidelity | [Art direction](../game-dev/ART_DIRECTION.md), [visual identity](../game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [fidelity](../game-dev/ASSET_FIDELITY_STANDARD.md) |
| Ownership, scale and placement | [Atomic asset rules](../game-dev/ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md), [world scale](../game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md); apply the current HD direction in AGENTS before older 3D-first proposals |
| Per-asset status | [ASSET_INTEGRATION_MATRIX.json](ASSET_INTEGRATION_MATRIX.json) |
| Lab, package and Tester provenance | [P0 baseline audit](../repository/P0_BASELINE_AUDIT_20261212.md) and the [existing V4 contract at the integration checkpoint](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/3d/V4_LAB_TO_RUNTIME_CONTRACT.md) |
| QA and release | [Deployment policy](../DEPLOYMENT_POLICY.md); source-only merges are allowed after review, while release and all Vercel activity remain blocked |
| Repository decisions | [Cleanup ledger](../repository/CLEANUP_DECISIONS_20261212.md), [Git integrity audit](../repository/GIT_INTEGRITY_AUDIT_20261212.md) |

## Verified checkpoints

| Layer | Revision or result | Scope |
| --- | --- | --- |
| Default `main` at audit | `12ffc2ca9d63b1839742a3070f476d3c18f989ab` | Base of the isolated cleanup worktree; does not contain the later V4 integration |
| Integration branch / evidence | `7e3f8e42eba3042062aac562c654b3090ec00c28` | Existing source and evidence retained on `codex/server7-master-integration-v4-20261212` |
| Packaged scene source commit | `6d4291b14687987e35cf891fc5caecc6292b407e` | Scene source used by the recorded P0 build; distinct from the later evidence commit |
| Lab tree | `88a6771bd4bbfaf95747d7b0a9974654e1629cbf` | Git tree, not a full repository commit |
| Scene / renderer | `psl02-hd-living-map` / `Project Lab PSL-02 Canvas 2D` | Primary local Tester at port 3013 |
| Live observation, 12 December 16:24 ICT | HTTP 200; scene metadata and complete served page match the pinned source with the documented identity injection | Read-only check; no browser gameplay rerun |
| P0 evidence integrity | 16/16 committed blobs match the manifest's size and SHA-256 | [Hash results](../repository/evidence/p0-evidence-hash-check-20261212.json) |

The P0 browser evidence at the recorded source revision reports 48/48 reachable farm plots, 78 core checks, 35 clear footprints with zero overlaps, 13 targets and 797 reachable cells. It covers a hoe/plant interaction, a seed decrement from 12 to 11, WAT-14 open/closed behavior, river/bridge boundaries, and desktop/mobile checks. The loader reported 51/51 candidate sprites and 9/9 surfaces available with matching hashes. These are historical scoped results, not a new full-game PASS or proof that all loaded images appear in a visible scene slot. See the [baseline audit](../repository/P0_BASELINE_AUDIT_20261212.md).

## Intake and unresolved gates

The source intake contains 251 rows for 245 owners. All 251 lack runtime size; 203 have a null ground anchor and 48 have text labels such as `center`, `bottom-center` or `NOT_VALIDATED`. Its summary claims 251 missing anchors, so the matrix records that discrepancy instead of copying the summary count. None of these rows establishes a complete measured contract. The reported queue of 248 remaining candidates has no stable subset list in the checkpoint. Keep it as an unreconciled classification queue; do not infer that three rows passed complete QA. The matrix retains all 251 IDs and joins 59 intake IDs to the recorded loader batch (50 sprites and nine surfaces). Banana Tree V3.1 is a separate reconstruction candidate. An ID join does not establish source-byte equality: the intake rows have no source SHA-256 field.

No asset receives a complete technical or visual approval from the load test. Preserve both Legacy registry probes as historical probes. Production replacements remain zero in the evidence, and a meaningful replacement percentage awaits a function-matched Legacy slot denominator.

Open gates include full-map visual review, fence joins, continuous soil, A01-relative tree scale, mobile irrigation pipe continuity, asset-specific spatial/function contracts, and owner visual approval. Inventory, economy, NPC behavior, authenticated saves and Legacy save compatibility remain NOT VALIDATED. The Git object store also has a missing historical tree; the [read-only diagnosis](../repository/GIT_INTEGRITY_AUDIT_20261212.md) remains unresolved.

## Execution order

| Step | Reviewable deliverable | Done condition |
| --- | --- | --- |
| 1. Repository consolidation | Review open PRs, inventories, decision ledger, active references and archived checkpoints | Merge only changes reviewed against current `main`; preserve unique work; keep runtime changes behind dependency review and applicable native/Docker QA. This is not release approval |
| 2. Lock the HD baseline | One provenance record connecting scene commit, Lab tree, shared game source hashes, package digest, port 3013 and QA evidence | Rebuild the existing package from a clean pinned scene, verify served identity and byte inventory, rerun its scoped desktop/mobile guard. Record full game commit separately from the current model blob. Resolve the Git integrity repair plan before history/branch cleanup |
| 3. Review the whole map | Desktop/mobile zone walkthrough and defect register, using original 2D HD pixel art direction | Review all zones, including fence joins, soil continuity, tree/A01 scale and mobile pipes; fix in Project Lab and retain before/after evidence. Owner decisions remain explicit |
| 4. Complete needed contracts | Zone-prioritized entries in the existing matrix and source registry | Each selected candidate records source/hash, actual function, display size, orientation, pivot, footprint, depth and renderer caller; load plus in-game checks pass before admitting the next batch |
| 5. Validate gameplay parity | Separate Legacy-to-HD inventory, economy, NPC and save regression results | Exact source revisions, synthetic save fixtures, behavior assertions and failures recorded; owner visual approval remains an independent promotion condition |

After the source-documentation consolidation, step 2 is to lock and reproduce the existing PSL-02 HD baseline. Merging source documents does not authorize deployment. The current cycle prohibits Vercel, Production, Server 10 and changes to operational services.

## Historical records

The [previous progress record](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/3d/PROJECT_PROGRESS.md), [previous matrix](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/3d/ASSET_INTEGRATION_MATRIX.json), [P0 diagnosis](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/game-dev/PSL02_DOCKER_RUNTIME_TARGET_20261212.md) and its [evidence manifest](https://github.com/dianyanzen/YZ-Farm-Life/blob/7e3f8e42eba3042062aac562c654b3090ec00c28/docs/game-dev/evidence/psl02-docker-target-20261212/evidence-manifest.json) remain immutable references. This main-based documentation consolidation preserves those sources and the existing Lab. Reconcile any needed documentation into the designated integration source before runtime implementation resumes; do not copy unverified runtime work into main.
