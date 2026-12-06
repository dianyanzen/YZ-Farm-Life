# PSL-02 HD asset production queue — 5 December 2026

Baseline: 397c24d18e8a32d1f75b2c636f9c30fd94cb72b8. Scope: isolated Tester candidate, no geography, collision, gameplay, save, database or deployment changes. Camera 25 degrees; world 1920×960, 48×24 grid, A01 reference 58 world px. Preserve 48 farm plots, CIK and existing deck/road geometry.

The lab declares 17 object owners. Eight have 22 pinned individual environment parts (home, shed, warung, benchN, benchS, table, coop, feeder); admission remains separate. Nine have no pinned environment parts: nursery, faucet, tank, compost, banana, tree1–tree4. Banana and mango masters already exist; extra ground objects require atomic review. The 145 deterministic ambient plant placements and up to 12 butterflies are procedural visual-only, not admitted independent art.

| Priority | Owner / material | Work |
|---|---|---|
| P0 | CIK water | Generated water-master.png; repeat/edge, color and runtime review |
| P0 | CIK bank | Independent material, no vegetation or rocks baked in |
| P0 | R01 road | Asphalt distinct from earlier footpath |
| P0 | STRUCT-004 deck | Audit existing art; independent deck/rails if required, no extra crossing |
| P0 | nursery, faucet, tank, compost | Audit catalog; four separate owner-specific masters if unmatched |
| P1 | tree1–tree4, banana | Distinct trees; reconcile mango/banana masters, no cross-owner reuse |
| P1 | grass, footpath, croton | Existing masters; seam/atomic review and owner assignment |
| P1 | 48 farm plots | Reconcile per-plot dry/tilled/wet and crop states; no mass generation before scale calibration |
| P2 | Ambient foliage, flowers, insects, props | Reconcile placements and per-instance ownership before production |
| P2 | Animals and NPCs | Audit canonical assets and activity design; no roster or gameplay changes |

One entity/material per file, original master bytes, SHA-256 and Git blob, alpha for objects, foot anchor, display size, ownership, footprint, interaction clearance, depth and runtime export. Compare in existing Tester. No promotion until visual and technical QA passes. No new deployment or URL.


## Extended inventory — 6 December 2026

Use the [209-type master asset inventory](../../game-assets/catalog/psl02-master-asset-inventory.json) and [ImageGen execution queue](PSL02_IMAGEGEN_EXECUTION_QUEUE_20261206.md) as the owner-requested planning and Codex handoff views. The scoped placement/release rules above remain binding. New YWIS W01–W14 masters are already present at baseline 99e36cb95fbd9726dc985d3518c89a9ace7d7bd9; review them first, then nursery and compost. No automatic regeneration or runtime admission.
