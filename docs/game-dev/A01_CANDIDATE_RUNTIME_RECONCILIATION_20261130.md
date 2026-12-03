# A01 candidate vs runtime reconciliation — 30 November 2026

Scope: Issue #10, incremental QA engineering only; no artwork approval, runtime promotion, or deployment. Main baseline inspected after merged PR #11 (018dd669a23a4fea51055d3c5b3257a854d3ffd4).

## Evidence

Compared yanzen-identity-v2-plan.json (blob 2863bd2147b8ced1949f1b66b0d672fcc6a1b81a), yanzen-a01-production-intake.json (cfa8d1770b94ecda0930413df3559e0961ece680), asset-database.json (cc3a8080dca63aab1fa7eeff8a914f4c716025b4), consumables plan (9b3c5919784c6d9677bd5f2347c2bbead486b450), and motion contract.

| Scope | Required | Active matching intake | Matching Git blob in index | Existing source/runtime pairs in index | A01 v2 runtime approved |
|---|---:|---:|---:|---:|---:|
| Basic |12|12|12|12|0|
| Walk |24|24|24|0|0|
| Run |24|24|24|0|0|
| Weight |24|24|24|0|0|
| Activity body |101|101|97|91|0|
| Consumable state |12|12|12|not assessed|0|

All 84 motion candidate hashes are unique within the motion catalog; all 72 walk/run/weight candidates have matching indexed Git blobs. Do not request blanket regeneration of those 72. The historical 72 missing count refers to canonical source/runtime pairs, not absent authored intake. 185 body/motion and 12 consumable candidates are represented by matching active metadata, not an artistic PASS.

Four current sit candidates are absent from the asset index, but direct repository file reads returned the exact intake Git blob SHA: A01-sit-1 6aa85f59555a2f14013846280d2ff776233b8bed; sit-2 5260704f970df78ed02371f3fbc3758d9e001907; sit-3 9547b5a983b2ada731ab71e571bc66b2f5d506d0; sit-4 d1dfe4cbc9abadd1183e6b820d2947145b9abe58. Regenerate derived indices with existing builders on full checkout, then check. Do not hand-edit index or regenerate sit artwork solely because an index is stale.

## Engineering correction

- Reconciliation now exposes candidateCoverage by motion, activityBody and consumables, with explicit meanings of historical runtime pair counts. Pending intake is checked by existing byte-hash validation before counting. No approval inferred.
- Regression test checks actual canonical source/runtime pair counts against independent filesystem reads instead of requiring 72 and 10 gaps forever. Required slot counts, error checks, intake metadata/hash assertions and strict release validators are retained.
- Candidate branch only; no change to production consumer, catalog approval, save, or gate.

## Verification

PASS: catalog/index cross-comparison, recalculation of candidate coverage (84/84, 101/101, 12/12), four sit blob lookups, readback of changed files. NOT RUN: Node full-checkout pipeline tests, index builder, strict atomic/motion/fidelity, visual/motion QA and release tests. Catalog/hash correspondence is not a fresh SHA-256 audit of all PNG bytes or a visual review.

Next: run targeted npm run assets:a01:reconcile and node tests/game-a01-production-pipeline.mjs on clean candidate checkout. Rebuild/check asset indices. Review actual poses at runtime zoom and motion sequence, obtain required visual approvals, then implement hash-bound production admission preserving provenance and existing consumers until replacement passes. Continue Issue #10; no Vercel until final full release QA.
