# Asset fidelity and individual review

Owner policy adopted on 28 November 2026. Review each master and runtime asset individually. Preserve original detail during migration; the individual asset rule remains mandatory, with no cutting or cross-owner sharing.

## Visual gate

Inspect the original at sufficient resolution before editing. Record identity, silhouette, form, palette, motifs, texture, shading, ornament, accessories, proportions, perspective, function, scale, anchor and consumers. KEEP means leave artwork unchanged. Prefer a technical fix that does not change pixels. Faithful recreation means redrawing one asset with its original detail, not cutting it from a sheet. POLISH addresses demonstrated defects without unnecessary detail loss. Fundamental redesign, canonical character changes or detail removal require owner approval before activation. If faithful reproduction is blocked, record the limitation and continue independent work.

Compare original and candidate at pixel-perfect zoom and runtime scale. Poses may change through natural anatomy and occlusion; identity, clothing, hair, colors and proportions remain consistent within the approved design. Dimensions and hashes alone do not establish golden-master status. Review animation and both renderers before promotion. Assess per asset, execute in batches and use checkpoints to record progress.

## Evidence ledger

Use the existing visual-reviews.json. Add the candidate fidelity record:

```text
{decision, originalPath, originalSHA256, preservedDetails[], changedDetails[{detail,reason,ownerApprovalRequired,ownerApproval?}], missingDetails[], evidence}
```

The reviewed hash must match the candidate; verify the original path and hash. FIDELITY_RECORDED in Studio means structured evidence exists, not automatic approval or runtime QA. Prior standalone reviews without original comparison remain standalone, not fidelity PASS. Record only inspections actually performed. Final activation requires approved fidelity review.

## Duplicate ownership

Use assets:ownership:audit for blob groups. DECLARED_MASTER_RUNTIME_PAIR is a manifest declaration, not proof of use or deletion permission. REGISTERED_IDENTITY_CONFLICT requires correction; OWNERSHIP_UNVERIFIED requires consumer review. All groups remain NO_REMOVAL_AUTHORIZED. Do not merge cross-owner references or infer orphan status from catalog membership alone.

## A01

The owner's original face reference is private. The generated portrait was selected for A01 v2 identity direction, not runtime approval. Follow `docs/game-dev/A01_VISUAL_IDENTITY_V2_MIGRATION.md`. Never publish the original photo, change the roster/story or canonical outfit without authorization, or activate unapproved artwork. Preserve previous artwork and QA candidates.

The 29 November Production First v2 decision permits isolated individual derivatives after reference masters can be decoded and identity, direction and pose understood. Review fidelity and approve the complete package in batches before activation; no per-frame approval requirement. Isolate inconsistent candidates and continue independent batches.

The 3 December HD chibi world-sprite direction is an owner-selected redesign target, separate from faithful v2 recreation. Existing dialogue portraits remain unchanged. Compare the new model and world in Tester before establishing a new approved master; do not label the redesign as fidelity PASS against incompatible old art or relax existing gates.

## Executable gates

`npm run assets:fidelity:audit` audits registered master artwork. `npm run assets:fidelity:strict` fails when a registered asset lacks a current original comparison. Both candidate and original hashes are checked against local bytes. Strict fidelity is a release gate, separate from atomic coverage and human visual/runtime QA. The original snapshot documented 21 candidates without structured comparisons; do not backfill PASS or treat the historical count as a current measurement. Synthetic tests do not replace full-checkout QA.
