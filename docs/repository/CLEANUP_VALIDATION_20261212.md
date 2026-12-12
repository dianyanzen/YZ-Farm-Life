# Cleanup validation, 12 December 2026

Scope: documentation, inventory and status consolidation on `codex/repository-docs-cleanup-20261212`, based on main `12ffc2ca9d63b1839742a3070f476d3c18f989ab`. The consolidated publication continues draft PR #35 on `chatgpt/docs-policy-reconciliation-20261212`, preserving its two existing commits through `47b7d7a472f8d5e749f20c9a9a12f11e1ac3ee47`. This is a draft proposal. Return to [project progress](../3d/PROJECT_PROGRESS.md) and [cleanup decisions](CLEANUP_DECISIONS_20261212.md).

| Check | Result and evidence |
| --- | --- |
| Documentation links | Local Markdown destinations and referenced heading anchors checked in every changed/new Markdown file; no missing targets |
| JSON | Every changed/new JSON file parses; per-asset IDs are unique |
| Intake preservation | All 251 source rows retain ID, owner, source path and original anchor value; 59 IDs join the recorded batch, and Banana Tree V3.1 remains a separate candidate |
| Status boundaries | 51 sprite and nine surface loader records retained; no asset receives full technical QA or owner visual approval from those records; two old Legacy probes remain separately identified |
| Source summary discrepancy | 251 missing runtime sizes, 203 null anchors and 48 text anchors measured from rows; the old 251-missing-anchor summary is recorded as inconsistent |
| Historical evidence | Four archive-in-place bodies are unchanged except for the new status/backlink banner; the relocated AGENTS checkpoint text matches the base revision verbatim after newline normalization |
| P0 committed evidence | All 16 file sizes/SHA-256 hashes match the pinned manifest: [results](evidence/p0-evidence-hash-check-20261212.json) |
| Current local page | Metadata and full served page bytes match the pinned source with the server's documented identity injection: [observation](evidence/p0-runtime-observation-20261212.json) |
| Runtime boundary | Diff contains documentation only; no active manifest, package, loader, game source, asset, dependency, workflow or deployment configuration changed |
| Existing WIP | Integration worktree HEAD remains `7e3f8e42eba3042062aac562c654b3090ec00c28`; filename/status list matches the initial audit snapshot. No claim of a before/after byte hash for every untracked file |
| Whitespace | `git diff --check` and final staged diff check return zero |
| Local Git object integrity | FAIL; missing historical tree and affected refs documented in [Git integrity audit](GIT_INTEGRITY_AUDIT_20261212.md). No repair or maintenance attempted |
| Game tests, build and full gameplay/visual QA | NOT RUN for this documentation-only change. Historical results remain tied to their original revision; no release PASS claimed |

The per-asset matrix is documentation metadata, not a loader manifest. Searches of the integration revision's tools, scripts, tests and workflows found no consumer of `ASSET_INTEGRATION_MATRIX.json` or `PROJECT_PROGRESS.md`. No runtime rebuild is warranted by this diff. The served Tester was inspected read-only and remains unchanged by the work.

## Review and reproduction

Compare the cleanup branch against its exact base, parse the ledger and inspect all changed paths:

```powershell
git diff --check 12ffc2ca9d63b1839742a3070f476d3c18f989ab
git diff --name-status 12ffc2ca9d63b1839742a3070f476d3c18f989ab
$matrix = Get-Content docs/3d/ASSET_INTEGRATION_MATRIX.json -Raw | ConvertFrom-Json
$matrix.counts
$matrix.assets.Count # 252; 251 intake rows plus the separate Banana V3.1 candidate
```

For historical evidence, use committed bytes from `git show 7e3f8e42eba3042062aac562c654b3090ec00c28:<path>` and compare SHA-256/size against the pinned manifest. Do not hash Windows text checkout bytes as if they were the committed blob. The P0 report explains why the served HTML includes an identity script absent from the source page.

No file removal was approved by dependency evidence in this pass, so the removed-file dependency set is empty. PR/ref/issue dispositions remain recommendations for owner review. The next action after cleanup approval is the existing HD baseline lock, not a new pilot or mass production batch.
