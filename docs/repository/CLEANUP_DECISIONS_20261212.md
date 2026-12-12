# Repository cleanup decisions, 12 December 2026

This pass consolidates navigation and status documents on a separate main-based worktree. No asset, runtime file, build output, remote branch, tag, workflow, PR or issue is deleted or closed. The audit found no tracked cache/build/log output that met the deletion criteria. Return to [project progress](../3d/PROJECT_PROGRESS.md).

## Repository snapshot

[GitHub inventory](evidence/github-inventory-20261212.json) records default `main` at `12ffc2ca9d63b1839742a3070f476d3c18f989ab`, 84 remote branches, two open draft PRs, three open issues and three active workflow definitions at the first snapshot. A [pre-publication recheck](evidence/github-recheck-20261212.json) found 85 branches and draft PR #35, a two-document checkpoint explicitly prepared for this cleanup; it is reused as the consolidated PR. `git ls-remote --tags origin` returned no tags. Local refs and remote branches are different inventories: the [Git audit](GIT_INTEGRITY_AUDIT_20261212.md) covers 124 local refs and 38 worktrees. The source integration branch remains at `7e3f8e42eba3042062aac562c654b3090ec00c28` with dirty local work preserved.

The initial local cleanup checkpoint is `codex/repository-docs-cleanup-20261212`. Publication continues the existing draft PR #35 on `chatgpt/docs-policy-reconciliation-20261212`, preserving its two commits through `47b7d7a472f8d5e749f20c9a9a12f11e1ac3ee47`. No competing PR is created. It starts at main rather than the integration tip, so reviewing this proposal does not implicitly merge asset/runtime work. Existing source changes remain in their owning worktrees. Commit messages use `[skip vercel]`; the unchanged `vercel.json` has `git.deploymentEnabled=false`. No Vercel request or setting change is part of this task.

## File decisions

| Path / group | Previous purpose and last known consumer | Current dependency evidence | Decision and effect |
| --- | --- | --- | --- |
| `tmp/A01-HD-128-frames.zip` | Historical A01 frame source | `tools/a01-glb-renderer/import_assets.py` names this source; import tools accept file inputs outside static text graphs | RETAIN. Import source is not disposable build output |
| `tmp/A01-HD-Prototype.zip` | Historical HD prototype package | `scripts/deploy/assemble-psl02-tester.mjs`, previous inventory and remote smoke; Tester landing link and `lab/hd-rendering.html` fetch `/assets/A01-HD-Prototype.zip` | RETAIN. Packaging and dynamic fetch remain consumers |
| `tmp/A01-HD-Transparent.zip`, `tmp/Passing Step Adventurer Slice.png` | Original/manual A01 candidates | No complete replacement/hash/rights chain established; manual file-input tooling can consume paths without literal references | OWNER DECISION REQUIRED before removal. Preserve recoverable source |
| `tmp/asset-remediation/*-QA.md` | Historical A01 intake/rejection evidence, baselines `c465049a...` and `525494ea...` | Dated quality findings and rollback/provenance, not generated runtime payload | ARCHIVE IN PLACE with current-progress backlink; preserve findings |
| `docs/game-dev/REPOSITORY_CLEANUP_20261127.md` | Earlier source cleanup and atomic migration audit | Historical counts, removed paths, rollback and retained source reasoning | ARCHIVE IN PLACE; do not treat old inventory as current |
| `docs/game-dev/MAIN_SOURCE_CONSOLIDATION_20261128.md` | One-time source consolidation authority and rollback | Historical source-only merge, not standing release permission | ARCHIVE IN PLACE with dated source link and active-progress backlink |
| Detailed evidence checkpoints formerly repeated in `AGENTS.md` | Specific QA runs and old Tester promotion | Immutable SHA records still useful; active rules should not look like current runtime status | Move text to a dated documentation archive, retain backlinks and current evidence publication rules |
| `game-assets/`, `public/game/`, Lab assets and masters | Runtime, originals, fallback, calibration and rollback | Dynamic owners, catalogs, manifest assembly and old PR changes remain relevant | RETAIN. No media deletion, deduplication or re-encoding |
| `docs/game-dev/evidence/`, integration P0 evidence and `qa-evidence` | SHA-linked QA history | Referenced by progress and source diagnosis | RETAIN. Evidence ref must not merge/deploy; no raw evidence duplication |
| Duplicate Git blobs (licenses, SQL, registries, runtime/master paths and historical packages) | Different provenance, owners or consumers can have equal bytes | Byte equality alone cannot prove dependency freedom; runtime derivation and historical restoration still matter | RETAIN pending per-path review. No generic deduplication |

The audit checked tracked paths for dependency directories, cache/build folders, `.log`, `.pyc` and `.tsbuildinfo` outputs. None were eligible. It inspected package/build configuration, workflows, Tester assembly/inventory, source loader/fetch paths and documentation references, and compared the complete changed-file sets of the open PRs. PR #21 also proposes a root artwork deletion; that proposal is not inherited here. The [PR file inventory](evidence/open-pr-file-inventory-20261212.json) records the exact merge-base comparisons. A filename search is only a candidate filter; unresolved manual/dynamic consumers are reasons to retain a file.

## PR, issue and ref decisions for the owner

| Item | Actual status / overlap | Recommendation | Consequence of closing or deleting now |
| --- | --- | --- | --- |
| [PR #35](https://github.com/dianyanzen/YZ-Farm-Life/pull/35) | Open draft checkpoint; original head `47b7d7a472f8d5e749f20c9a9a12f11e1ac3ee47`; README and deployment policy | Reuse for the consolidated cleanup; preserve both original commits and their policy changes | Remains draft for owner review; no merge or closure |
| [PR #33](https://github.com/dianyanzen/YZ-Farm-Life/pull/33) | Open draft; head `36e3a0b8104e63d46a0055e99b5ddeb184209e71`; seven art/scale/skill documents | Continue its detailed policy review; reconcile AGENTS with this cleanup and the current 2D HD direction. Do not bulk-merge or close automatically | Could discard the A01 brief and unresolved detailed policy work |
| [PR #21](https://github.com/dianyanzen/YZ-Farm-Life/pull/21) | Open draft; head `49caf42bf7161e5c8d003cf0aac144e22f7b39df`; 946 changed files / 578 commits reported by GitHub; mergeable=false at audit | Split/reconcile unique source refactors from asset/Lab history after this cleanup. Its broad diff does not match a narrow cleanup description | Closing before preservation risks losing unique work; merging wholesale imports unrelated changes |
| [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10) | Open; current PSL-02 integration and release backlog | Keep as the single integration backlog; this progress document supplies the current execution order | Closing would hide open gameplay and visual gates |
| [Issue #34](https://github.com/dianyanzen/YZ-Farm-Life/issues/34) | Open; Server 7 V4 factory/technical evidence; overlaps #10; body still describes earlier integration work | Retain as a scoped technical evidence task under #10; consider closure only after its remaining gates are mapped and preserved | Premature closure obscures motion/resource and actual-runtime limitations |
| [Issue #7](https://github.com/dianyanzen/YZ-Farm-Life/issues/7) | Open geographic/reference work, broader than PSL-02 cleanup | Keep reference/planning-only scope; do not combine it with asset intake or activate reserved areas | Closure needs owner decision about remaining geographic work |
| `main` and `qa-evidence` | Permanent source and evidence roles | RETAIN; never merge/deploy `qa-evidence` | Loss of source/evidence contract |
| `codex/server7-master-integration-v4-20261212` | Current V4/P0 source, evidence and dirty local WIP | RETAIN, reconcile only after cleanup approval | Loss of the verified HD source chain |
| `codex/psl02-living-map-20261208` | Remote `f59f46d5...`; local worktree `bf1a4706...` differs | RETAIN both histories; compare unique local changes before any retirement | Existing HD map work could be lost |
| `codex/hd-replacement-pr29`, older integration, Dot and asset branches | Historical visual/layout or source alternatives; exact tips in inventory | RETAIN pending per-ref ancestry, consumers, worktree and owner decision | Visual baselines and unique alternatives may still be needed |
| Remaining remote branches | 85-head rechecked inventory is not semantic/dependency approval | Use the [per-branch decision inventory](evidence/branch-decisions-20261212.json); even zero unique commits do not authorize deletion | Checkout, workflow or rollback references may depend on the name |
| Remote tags | None returned by live remote listing | No action | No tag retirement proposed |

## Workflow decisions

All three definitions were `active` in GitHub. This is enabled state, not evidence of a passing run. `character-studio-smoke.yml` and `oss-readiness-audit.yml` are manual `workflow_dispatch`; keep them as experimental/audit tools. The Blender smoke installs a distro Blender and cannot certify Blender 4.5.17 production compatibility. `yz-farm-life-stage1.yml` runs scoped QA on selected PR paths and pushes to main/migration. It contains no deployment step. Keep its checks intact; AGENTS changes can trigger it. No workflow was run manually, disabled, deleted or altered.

## Required decisions and boundaries

The owner still needs to decide detailed PR #33 reconciliation, how to extract PR #21's unique refactors, any proposed closure of #34 after scope mapping, and future archive/retirement of uncertain assets or refs. This PR requests no immediate asset/ref deletion. Git object repair requires a separate preservation and recovery task; branch retirement is blocked by the unresolved local integrity failure.

The reported 248 incomplete candidates remain a classification queue. The [matrix](../3d/ASSET_INTEGRATION_MATRIX.json) keeps all 251 source intake rows, recorded loaded candidates and preserved Legacy probes separately. Its status fields do not grant admission or visual approval. Next action after cleanup approval: lock the existing HD source/package/runtime baseline as specified in [project progress](../3d/PROJECT_PROGRESS.md#execution-order).
