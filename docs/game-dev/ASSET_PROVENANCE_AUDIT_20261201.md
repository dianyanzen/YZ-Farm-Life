# Asset provenance audit — 2026-12-01

Status: **IN REVIEW — no blanket public redistribution approval**.

## Owner statement
On 2026-12-01 the owner described the project's asset sources as image generation ("imagen") or open-source image creation. This is a project-level statement of general production method, not a file-level assertion of a particular AI provider, model license, asset license, authorship, or consent. The statement concerns artwork; it does not establish audio, video, geographic data or private reference rights. Using open-source creation software does not itself license the output.

## Evidence and scope
- [Catalog](../../game-assets/catalog/asset-database.json): 3421 rows, 1924 distinct recorded Git blob groups, 3197 rows requiring source records in 1745 groups.
- [Summary manifest](asset-provenance-audit-summary-20261201.json): reproducible inventory of catalog labels, owner statement, evidence candidates and unresolved groups. The catalog declares an older base commit; actual tracked bytes and completeness require separate checks.
- 12 pending A01 runtime frames have the same recorded blob as an original-artwork master. They are evidence candidates, not newly approved rights; verify against Git tree before promoting metadata.
- [A pack provenance](../../game-assets/characters/gba-v2/PROVENANCE.md) and [C pack provenance](../../game-assets/characters/gba-v2-c/PROVENANCE.md) document OpenAI ImageGen outputs and private references; no public reuse grant is established for those references or packs.
- [Pasirluyu field atoms](../../game-assets/catalog/pasirluyu-field-atoms.json): 16 production records with source/runtime paths and checksums. Validate actual bytes and review underlying rights.
- [Source catalog](../../game-assets/catalog/sources.json): reviewed Kenney CC0 packs, shortlisted sources not established as integrated, and three custom free-commercial sources with no standalone redistribution. Do not infer incorporation from shortlisting or license all project artwork as CC0.
- [Asset pipeline](ASSET_PIPELINE.md): preserve the existing per-file evidence and third-party notices.

## Reproducible audit
From the repository root:
```sh
node --test tests/asset-provenance-audit.mjs
node scripts/game-assets/audit-asset-provenance.mjs --check
node scripts/game-assets/audit-asset-provenance.mjs --check --verify-tree
node scripts/game-assets/audit-asset-provenance.mjs --details --verify-tree
```
The detail report lists all catalog groups and evidence candidates on demand; do not publish raw audit outputs to public issues. The tree check verifies listed catalog paths/hashes only, not coverage of every tracked file or Git history. `--strict` intentionally exits nonzero while source records remain unresolved; it is not a substitute for rights review. Do not weaken existing QA gates.

## Classification and publication
Keep the existing generated catalog unchanged; use this audit as an independent evidence layer. Do not propagate a license based solely on filename, image similarity, AI use, open-source software use, or a matching catalog label. Record actual generator/source, version, date, reference rights/consent where applicable, license text and attribution, exact file hash, reviewer and permitted distribution. Group identical bytes for efficiency, retain per-path restrictions and resolve conflicting metadata. For original and AI-generated work, keep rights review separate from the software MIT proposal. Unresolved evidence stays pending. No files removed, no license activated, no deployment authorized.

## Remaining owner/local tasks
Only after remote evidence search: confirm unresolved sources, permission for identifiable character references, intended distribution license, and perform final clean-clone/tree/rights review. Review audio, video and map provenance independently.
