# Git Reconciliation Inventory — 8 December 2026

## Baseline and action

- Fetched `origin` and confirmed `origin/main` = `438077045a194b398b2ee6e647f41f225fa0adbd` (`Add flexible local PSL-02 Docker QA`). The clean canonical worktree `YZ-Farm-Life-main-438077-20261207` remains on that exact SHA.
- Reconciled the latest PSL-02 placement branch into isolated branch `codex/psl02-audit-consolidation-20261208`: 25 commits after checkpoint `35fc421b6884df26ddd27192040d79547137e087`, whose tree is the merged PR #29 tree. Cherry-pick completed without conflicts. These changes are staged for review on a branch and are not yet in `main`.
- No reset, clean, force checkout, force push, worktree removal, or deletion of user assets was performed.

## Core repository worktree inventory

At audit time, the repository had 29 Git worktrees: 13 clean and 16 dirty, with 13,488 paths reported by `git status --porcelain` across the dirty worktrees. Counts include ignored-by-policy generated render packages and a temporary release worktree with many missing tracked paths; they are not a count of 13,474 independent source edits. Everything remains in place.

| Worktree | Branch / HEAD | Working tree |
|---|---|---:|
| `YZ-Farm-Life-work` | `release/full-game-20261127` / `ec5a7abd` | dirty: 4 paths |
| `YZ-Docker-PSL02-QA-20261207` | `codex/docker-flex-main-20261207` / `b605aceb` | dirty: 3 paths |
| `YZ-Docker-QA-main-426eb97` | `codex/docker-tester-origin-policy-20261207` / `3058e1a9` | clean |
| `YZ-Farm-Life-a01-pipeline` | `codex/a01-deterministic-pipeline-20261128` / `51b1112a` | dirty: 19 paths |
| `YZ-Farm-Life-alive-integration` | `codex/psl02-living-game-20261207` / `5ff4131e` | clean |
| `YZ-Farm-Life-atlas-reference` | `docs/world-atlas-hydrography` / `bd85e981` | clean |
| `YZ-Farm-Life-character-studio` | `experiment/yz-character-studio-20261201` / `3d500329` | dirty: 26 paths |
| `YZ-Farm-Life-citywide-v2` | `feat/world-atlas-v2-unified-bandung-20261129` / `04a2fa13` | dirty: 2 paths |
| `YZ-Farm-Life-issue5-engineering` | `codex/issue5-engineering-20261129` / `05c319da` | dirty: 219 paths |
| `YZ-Farm-Life-issue5-release` | `release/issue5-end-to-end-20261129` / `7e29d2bf` | dirty: 68 paths |
| `YZ-Farm-Life-main` | `detached` / `c9badf01` | dirty: 8 paths |
| `YZ-Farm-Life-main-438077-20261207` | `main` / `43807704` | clean |
| `YZ-Farm-Life-main-audit` | `fix/phase7-main-qa-windows-20261128` / `eb6047bd` | dirty: 1 paths |
| `YZ-Farm-Life-main-synced` | `main-local-preserved-2251239` / `2251239e` | dirty: 16 paths |
| `YZ-Farm-Life-pr21-sync` | `refactor/professional-source-cleanup-20261204` / `cdf4ebcc` | dirty: 12 paths |
| `YZ-Farm-Life-pr6-qa` | `codex/pr6-studio-qa` / `d5d823e9` | clean |
| `YZ-Farm-Life-public-map-release` | `release/public-world-map-20261129` / `04a2fa13` | clean |
| `YZ-Farm-Life-remote-agent` | `tools/yfl-remote-agent-20261205` / `0f7d6b64` | clean |
| `YZ-Farm-Life-security` | `detached` / `bf3dbbe9` | clean |
| `YZ-HD-Replacement-PR29` | `codex/hd-replacement-pr29` / `a8e1b36d` | dirty: 528 paths |
| `YZ-MCP-Gateway-Docs` | `docs/server7-mcp-gateway-qa-20261207` / `a668e370` | clean |
| `YZ-PSL02-Asset-Implementation-20261207` | `codex/psl02-asset-implementation-20261207` / `40264f42` | dirty: 18 paths |
| `YZ-PSL02-Audit-Consolidation-20261208` | `codex/psl02-audit-consolidation-20261208` / `feb25a54` | dirty: 817 paths |
| `YZ-PSL02-GitHub-Tester` | `detached` / `5bd89674` | clean |
| `YZ-PSL02-PR29-ExactHead-20261207` | `codex/psl02-final-sync2-20261207` / `35fc421b` | dirty: 4221 paths |
| `YZ-Remediation-20261202` | `codex/issue10-remediation-20261202` / `e0ec820b` | clean |
| `YZ-Tester-e0b13be3` | `detached` / `6f564824` | clean |
| `YZ-YWIS-HD-GitHub` | `detached` / `49caf42b` | clean |
| `yz-release-725431bcf8364f1aa5476155ba23c79b` | `detached` / `3092ce0a` | dirty: 7535 paths |

## Non-worktree Git repositories and refs

- `YZ-Asset-Worker` is a separate repository at `755f90d` on `feat/a01-glb-animation-renderer-20261202`, 54 commits behind its remote tracking ref, with one modified importer and two untracked A01 files. Preserved; this is separate A01 tooling work, not a PSL-02 game merge.
- `Yanzen-E-Farmer.git` is a bare repository at `efb198f`. The project policy keeps the hibernated E-Farmer separate; it was not modified.
- Only open GitHub PR found: [PR #21](https://github.com/dianyanzen/YZ-Farm-Life/pull/21), draft, not mergeable, based on `2251239e03fd241d7b51f3392215626fe603e705`; its current review head is stale relative to the fetched `main`. It remains preserved and must be reconciled and revalidated separately. No blind merge was attempted.
- `origin/fix/psl02-mobile-placement-20261208` ends at `1d972f6978ceed1b9faad3040e007134f487edcf`. It contains the PR #29 candidate history plus the 25 post-checkpoint commits now on the audit branch.
- `origin/integration/psl02-hd-codex-intake-20261207` ends at `1b840b1bd15b5a0067dc4c624799e3212ba677e6`; its 17 post-checkpoint commits are included in the same 25-commit integration. The mobile-placement branch adds the remaining 8.
- Older `candidate/psl02-hd-environment-tester` and `codex/psl02-full-asset-integration` refs share old base history. Their 251-candidate master files are already present in current `main`; their full histories were not replayed to avoid duplicating old runtime and cleanup changes.
- `origin/qa-evidence` is evidence-only under project policy and is not merged. `origin/docs/world-atlas-hydrography` is separate atlas/planning work and is not a PSL-02 runtime change.
- All other local and remote branches remain visible in Git; this inventory distinguishes their checkouts and dirty work from the reviewed PSL-02 candidate. No refs were deleted.

## Preserved local work that is not in this integration

- `YZ-Farm-Life-main` at detached `c9badf01`: three deleted archive files and five untracked GLB candidates. Preserved untouched.
- `YZ-Farm-Life-main-synced` at `2251239e`, branch `main-local-preserved-2251239`: original uncommitted asset-preservation/fidelity/NPC-staging changes retained.
- `YZ-PSL02-Asset-Implementation-20261207` at `40264f42`: 12 modified art/source files plus 6 untracked map/evidence files; visual approval and reconciliation against the new candidate remain pending.
- `YZ-Farm-Life-a01-pipeline`, character-studio, issue5 engineering/release, full-game, atlas, and PR21 worktrees retain their untracked source art, renders, docs, or local changes. See the per-worktree counts above; none was overwritten.
- `YZ-PSL02-PR29-ExactHead-20261207` has local generated `dist-psl02-tester-failed-*` output; it was not mistaken for source or pushed.
- `yz-release-725431bcf8364f1aa5476155ba23c79b` is a detached temporary release worktree at `3092ce0a` reporting 7,535 tracked deletions. It was not cleaned or removed; this unusual state needs a separate owner/source-purpose review before any action.
- The current audit worktree contains generated `dist-psl02-tester` (788 local files) and six ignored QA artifacts. These include the optimized runnable package and are retained locally; only curated JSON and screenshots were copied into the committed audit evidence path.

## Merge decision

The 25 PSL-02 commits are the only newly integrated code in scope and have passed the repository `qa:check`, focused model/asset/geometry tests, and the optimized desktop/mobile/landscape browser smoke. This branch can be submitted as a reviewable PR. The stale draft PR #21, atlas branches, old asset import branches, detached WIPs and separate tools repository are classified and preserved, not silently combined. They still require independent reconciliation; “inventoried” must not be represented as “merged”.
