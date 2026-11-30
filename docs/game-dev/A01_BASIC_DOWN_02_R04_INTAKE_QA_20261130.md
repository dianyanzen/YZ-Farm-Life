# A01 Basic down/02 — revision 04 intake QA

Asset ID: motion:A01/basic/down/frame-02. Issue #10 / draft PR #12. Baseline 1852ed0c9a0157048d17a8cd7c218db81b3eb0fc.

Local generated individual candidate: tmp/A01-basic-down-02-r04.png (pending manual binary upload; no PNG added by this commit). SHA-256 f83194d93b9c7c3cd6742c0137d5d1e617d28e1b8930571f67a21cb69bf65459; expected Git blob SHA 46d5a3f062a7fcd32604cabd73479972df5fad53. Preserve exact bytes.

## Evidence

- Local Pillow decode PASS: 1086x1448 RGBA, alpha 0..255, 1,150,388 fully transparent pixels, border alpha max 0. Single full-body pose; no crop/mirror/stretch applied to generated file.
- Independent Python reproduction of fixed-scale nearest-neighbor whole-image export (scale 29/1407; alpha >50; canvas 24x32; anchor [12,30]) yields source visible bounds [281,11,791,1424], runtime visible bounds [7,1,17,30], height 29, visible pixel count 172; dimension/height/anchor/edge checks PASS locally. Not execution of official Node preflight.
- Fresh GitHub normalized PNG decode for down/00,01,02: heights 29/29/29, bounds [7,1,17,30], [7,1,16,30], [7,1,17,30] and visible pixels 159/164/156. Candidate visible pixel count differs from all three, so their visible masks cannot be identical; other 81 peers not checked.
- Initial visual assessment: anatomical right foot (viewer left) leads; left arm advances; satchel on canonical left hip. Boot lace/detail and head proportions differ somewhat from existing motion peers; final fidelity REVIEW_REQUIRED. User-provided full-body reference Git blob d7a5de50c2ef5ec6db4bddb3c97f744f75d04ba0 differs from canonical body-front blob de21f06ae44096154d6145965c947cc79722ab38; exact master binary still unavailable via connector. Do not assert exact reference identity or approval.
- Official full-checkout preflight, 83-peer duplicate audit, formal owner visual approval, sequence playback, Canvas/Phaser desktop/mobile, index regeneration and release NOT RUN. No replacement, staging, promotion or deployment. Do not move to next artwork as if this slot passed final QA.

## Next action

Upload the exact PNG to tmp/ via existing main inbox instructions (skip Vercel), reconcile this single file into QA checkout, verify both hashes, run `node scripts/game-assets/preflight-a01-basic-replacement.mjs motion:A01/basic/down/frame-02 tmp/A01-basic-down-02-r04.png`. Confirm canonical reference and sequence visual fidelity, address any failed check before staging. No validator changes.
