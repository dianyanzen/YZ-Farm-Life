# A01 Basic up/02 — manual revision 01 rejection / QA

Issue #10 / draft PR #12. Baseline 525494ea99e58b0514f99d1328f86c8173c0771e. User-supplied Pixel Farmer Walking Away.png. No binary upload or runtime change.

- Actual PNG decode: 1024×1536 RGBA, alpha 0..254, 1,153,082 fully transparent pixels, maximum border alpha 1. Visible bounds at alpha >50: [260,74,743,1495]. SHA-256 4f42d80a4bc65340181c1e625eba99f5ef8939881f919621c2d74433270c1fc2; expected Git blob 9c93472e350fc491e50965e9270b13ca12130665.
- Source dimension FAIL: whole-png-motion-export.mjs requires exactly 1086×1448; official exporter/preflight BLOCKED by dimensions, not executed on this candidate. No resize, crop, stretch, or gate relaxation.
- Fresh GitHub normalized decode with repository inspectMotionPixels: up/00 28px [7,2,17,30] PASS; up/01 28px [7,2,17,30] FAIL neutral height; old up/02 27px [7,3,17,30] FAIL height.
- Initial visual rear view and alternate foot contact PASS: screen-left boot lifted with outsole visible, screen-right boot supporting, satchel left and strap upper-right to lower-left. Fidelity REVIEW_REQUIRED: larger head silhouette, missing mid-back strap buckle, rear trouser pockets not distinct, boot heel and sole design differ. Compare exact body-back master before approval; master binary was unavailable in previous connector read.
- Previous prompt arm instruction needs refinement: with left leg trailing behind, left arm should swing forward away from viewer and right arm backward toward viewer in normal contralateral gait; depth is not conclusively established in a single rear view. Review Up-00 phase as a pair; no index remapping without evidence.
- Status SOURCE_DIMENSION_FAIL / INITIAL_FOOT_PHASE_PASS / FIDELITY_REVIEW_REQUIRED. Preserve original file. Request independent artwork at calibrated canvas and correct anatomy; full peer duplicate check, normalized export, formal owner approval, sequence/renderer QA and release NOT RUN. No staging or deployment.
