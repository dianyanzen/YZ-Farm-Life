# A01 stored motion scale audit — 30 November 2026
Issue #10 / PR #12. Baseline 8cad46aa69232839a41d9156209e3593ca74dcab. QA candidate only.

Reconciled all 84 normalized entries (manifest blob ce4c73648a058c06aff160afeaf5ea9c7c7664cb) with active plan/intake and complete Git tree. Zero source/path/blob/canvas/anchor/approval mismatches; 84 distinct source and normalized Git blobs. Historical exact pixel audit: 59 pass / 25 blocked on height only. Five actual stored PNGs re-decoded in this session with the existing whole-PNG decoder and exact production inspectMotionPixels: basic/up/01 (28, blocked), walk/right/01 (29, pass), run/left/00 (25, blocked), run/up/01 (26, blocked), weight/down/02 (26, blocked). All five bounds and error classifications agree with manifest.

| Action | Required | Technical historical pass | Height blocked | Height range | Max consecutive height delta (including loop) |
|---|---:|---:|---:|---|---:|
| basic |12|9|3|27–29|2|
| walk |24|24|0|28–29|1|
| run |24|11|13|25–29|3|
| weight |24|15|9|26–29|3|

All motion sources are 1086x1448; fixed scale 29/1407 (no per-frame stretch). Intake stager records bounds at alpha >1, normalized exporter at alpha >50; all 84 source bounds differ, so do not compare the two as identical measurements or change source metadata silently.

## Exact height review queue
Frame IDs below are zero-based.
- Basic: right/02 (27), up/01 (28 neutral), up/02 (27).
- Run: left/00–05 (25,27,26,26,25,27); right/00–05 (26,26,27,26,25,26); up/01 (26).
- Weight: down/00–02 (27,27,26); down-left/02 (27); left/00 and 02 (27,27); up-left/00 (26); up/02 (26); right/02 (26).

Priority: review neutral up/01 and isolated basic deviations first; then entire side-running cycles (lean and knee flexion may explain shorter bbox, but head/torso/limb landmarks and planted contact must be examined), then launch/turn/brake with actual sequence. Weight sequence is not necessarily a repeating animation; loop delta here is diagnostic only. Do not globally rescale, mirror, regenerate all 84, or weaken production height gates. Keep 59 as technical candidates, not approved artwork. If a shorter pose is anatomically valid, document hash-bound visual evidence and request an explicit pose-specific contract decision; otherwise reauthor the individual source and re-export.

## Engineering
Added read-only npm run assets:a01:stored-motion:audit. It checks the persisted normalized files (not just tmp), source SHA-256 and Git blob identities, normalized bytes, dimensions, exact existing pixel contract, stored bounds, and visible SHA-256 duplicate fingerprints across all 84; emits per-frame status and action summary, exits nonzero when blocked. Does not grant approval or write files. Existing strict gates unchanged.

PASS: Git tree/metadata reconciliation and five PNG samples above. NOT RUN: full new Node command on full checkout, full SHA-256 duplicate audit, owner visual/anatomical review, Canvas/Phaser playback, release QA and deploy. No runtime changes or asset edits. No claim of production readiness.
