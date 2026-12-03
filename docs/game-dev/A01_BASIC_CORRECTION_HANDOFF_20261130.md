# A01 Basic correction handoff — 30 November 2026

Issue #10 / Draft PR #12. Baseline fa953bb08df5c3b1a762d5d9b810a9b7c4b1b36c. No new artwork, activation or deployment. Exact master PNG retrieval BLOCKED: private GitHub connector returns empty base64, including body-front; project/Library search did not surface exact binaries. Do not invent likeness or replace pixels without actual references.

## Scope

12 Basic slots: 4 KEEP candidates, 3 REAUTHOR, 5 REVIEW_REQUIRED (including up/01). Three height failures; down/02 passes height but fails gait. Preserve existing candidates and legacy runtime. Contract: frame 00 left-step, 01 neutral, 02 right-step; runtime 24x32, anchor [12,30], source 1086x1448, fixed scale 29/1407, alpha >50; neutral 29–30 px, dynamic 28–33 px. Prefer 28–29 on equivalent Basic step poses, without changing existing gate or per-frame scale.

| Slot | Current height | Required action | Body master |
|---|---:|---|---|
| down/02 | 29 | Right-step: anatomical right foot leads (viewer left), left arm advances; opposite to down/00. | body-front.png |
| right/02 | 27 | Right-step; compare right/00 and right/01, resolve near/far anatomy before drawing. Reverse arm/leg polarity, not the whole image; preserve boots and profile. | body-right.png |
| up/01 | 28 | Compare rear master and neutral stance first. Both feet planted, natural torso and head. Reauthor only if confirmed source defect; no stretch. | body-back.png |
| up/02 | 27 | Opposite contact to up/00; left boot lifted if up/00 has right lifted. Verify anatomical right-step semantics and arm counter-swing. | body-back.png |

Leading, planted and lifted feet are not interchangeable concepts. Review phase 00 against actual anatomy; if mislabeled, document and resolve pair without changing runtime indices silently. Basic left/02 accessory visibility remains REVIEW_REQUIRED.

## Per-frame artwork brief

Attach exact matching body master under game-assets/masters/characters/A01/identity-v2/, faulty frame and sibling 00/01 as appropriate (source hashes in correction queue). Generate individually: one transparent RGBA PNG A01 v2; preserve swept black hair, cream rolled sleeves, navy pocket vest and original fasteners, brown cargo trousers/belt/boots, canonical right-shoulder-to-left-hip satchel. Apply the slot-specific action above, natural planted foot and counter-swing. Preserve actual master design and proportions, 1086x1448 canvas and source density, no background/shadow/text/props, crop, mirroring, sprite sheet or shared artwork. Master comparison required before production. No programmatic final art.

## Safe intake

1. Recover exact PNG bytes on authorized checkout. Compare master, existing candidate, and legacy original. Save individual proposed file under tmp/.
2. Run `node scripts/game-assets/preflight-a01-basic-replacement.mjs motion:A01/basic/down/frame-02 tmp/A01-basic-down-02.png` (substitute slot/path). Read-only preflight checks current 84 source/normalized records, fixed-scale export, existing pixel gate, source hash duplicates, visible duplicate against 83 peers, and unchanged current visible pixels. No approval or staging. Existing peer height exceptions do not grant approval and do not prevent testing another frame.
3. Review proposed/master/old at source and 1x/2x. Only after visual review and technical preflight, run `npm run assets:a01:stage-frame -- <assetId> <tmp/file.png>`. Preserve superseded artwork. Regenerate corresponding normalized candidate and manifest with existing whole-PNG exporter workflow; rebuild derived indices. Refresh normalization before next preflight if metadata changed. Re-run stored-motion audit and strict gates.
4. Diagnostic 00→01→02→01→00 only; verify actual Canvas/Phaser sequences on desktop/mobile. No automatic runtime timing change. Formal fidelity/owner approval and full QA remain mandatory before activation.

## Evidence

Six synthetic decision cases executed using the same assess function in connector JavaScript: eligible, source duplicate, height failure, peer visible duplicate, missing fingerprint, and unchanged current visible pixels. PASS for logic only. Script Node CLI self-test is available via `node scripts/game-assets/preflight-a01-basic-replacement.mjs --self-test`; not run in actual checkout. Actual PNG decode/preflight, visual comparison, corrected artwork, normalized rebuild, runtime and release NOT RUN/BLOCKED. No change to existing artwork, intake, runtime or gates. This checkpoint is a technical safeguard and production handoff, not completed Basic correction.
