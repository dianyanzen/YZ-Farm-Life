# Fase 1 — Character & Held Item Scale Audit Plan
29 November 2026 — STANDARD & PLANNING ONLY. No runtime edits, artwork generation, Codex dispatch, or release. This is a detailed extension of MASTER_ASSET_SCALE_STANDARD.md and HELD_ITEM_SCALE_STANDARD.md. Targets are design baselines; actual measurements remain NOT_RUN unless explicitly attributed to existing QA evidence.

## Evidence and coverage
- Main catalog + active candidate branch codex/issue5-engineering-20261129: see asset-scale-phase-1-2-queue-20261129.json for 1,102 Phase 1 paths, including reference/legacy/master/candidate/public paths, not 1,102 active objects. 165 paths overlap Phase 2. Reconcile tree, current hashes, consumers and instances before execution.
- A01 plan (blob 742a8780e38a0142ad777abab3daac45f0c6fadf): 84 motion + 101 activity-body = 185; 16 legacy props, 8 expression, 2 special portrait slots, 1 conditional avatar without active consumer. Master package separately includes four body, face, eight expressions and two special portraits (15). Twelve held item states are separate. 197 pending candidate bodies/items, four rejected historical attempts; no runtime approval inferred. Do not add counts of overlapping master/portrait slots.
- Candidate A01_RUNTIME_QA.md (blob e1e1ae8989166ad0bfa7572e616c2327093060c4) reports 208 exported PNG, 185 body +12 item +11 portrait; runtime QA mode loopback, legacy fallback. Sit four candidates standing; Sleep-1/3 standing, Sleep-2 v02 reclining but inconsistent. Existing documentation reports sample render and gameplay tests, not visual admission. Owner screenshot confirms oversized coffee. Main still legacy.
- Legacy cast.json has 32 characters; canonical npc-public-roster.json has 248; do not auto-match legacy and canonical IDs. Prioritize observed active characters Yanzen A01, Ryan A03, Ayu A04, Nani C01, Widi C07, Inggit C08 and market Iyan W026; verify actual placements and approvedLegacyId. Preserve individual identity, no batch generation of 248.

## 1. Body and motion contract
World tile 20px; A01 reference standing anatomical H=29 world px. Canvas is not visible bounds. Equivalent standing tolerance 0–1 px. No normalization by pose bounding height, zoom, stretch, mirror or cutting. Measure landmarks head crown, eye line, shoulders, pelvis, hands, feet, torso/limb lengths against canonical direction reference and verify actual anatomy; same source resolution alone does not prove equivalent scale.
| Group | Slots | Canvas | Contact |
|---|---:|---|---|
| basic |12|24×32|foot [12,30]|
| walk/run |48|32×40|foot [16,36]|
| weight eight headings |24|32×40|foot [16,36] plus intentional world offset|
| hoe/seed/water/harvest/fish/faucet/take |84|24×32|foot [12,30], action target + grip where appropriate|
| sit |4|24×32|hip/chair contact to calibrate, not standing foot default|
| sleep |3|24×32|mattress contact to calibrate across sequence|
| eat/drink |10|24×32|body reference + grip/mouth|
The plan currently lists foot [12,30] for sit/sleep; this is historical metadata to reconcile, not a final contact definition. No forced upright legs or body rescale. Preserve relative motion timing, stance, foot contact and character depth in both engines.
NPC profiles: canonical reference per individual, age/body shape variation allowed. No universal NPC height imposed. Review same-scale lineup and NPC near player/counter/door, then establish individual height/landmark values, no inferred heights from portrait. Eight emotion framing: stable head scale, eye-line, margins, aspect and fallback; 256×256 A01 QA texture is not a universal UI size.

## 2. Held prop audit (P0)
Existing exporter fits whole source into 20×20 item canvas; grip uses center [10,10], renderer draws native size. Read candidate exporter and yanzen-sprite.ts; actual source bounds from intake. Estimates below use uniform min(targetW/sourceW,targetH/sourceH); rounding/alpha threshold may affect actual runtime output by pixels. This is not direct measurement. All 12 estimates exceed at least one dimension of design maximum (including non-displayed food empty state). Do not infer all 12 visibly appear in gameplay.
| Item | full estimated W×H | partial estimated | empty estimated | target max W×H |
|---|---|---|---|---|
| Kopi hitam |13.28×12.26|13.32×12.45|13.32×12.46|7×6|
| Teh hangat |13.39×10.46|13.03×10.40|14.06×10.09|7×6|
| Bala-bala |14.35×12.82|14.36×12.83|14.38×11.67|6×5|
| Nasi tutug |12.55×10.21|12.85×10.34|12.55×8.18|11×8|
Cup held target 5–6×5–6; no saucer. Snack 3–5×3–5; plate/bowl 8–10×5–7; spoon 2–3×5–7. Item food empty is not rendered once finished; container empty remains where pose needs it. If current rice pose raises a plate over face, use separate plate/table plus utensil profile only after design approval; no new SKU-specific body. Keep product icons/HD/table cup references separate; Ryan/Widi table coffee full/empty are not player held sprites.
- Phone 3–4×5–7; seeds 4–6×4–7; small harvest 3–6×3–6; gembor 9–12×7–10; basket/sack 10–16×8–14. Long tools derive shaft/grip and target from function. Proposed blockout for hoe 18–26 world px shaft/tool length, rod 20–30 world px projected extended length (verify existing directional geometry), sickle 8–13, shovel 18–26; these are provisional length ranges, not approved final art. Use projection/foreshortening and pose, not force all directions equal bbox.
- Tool registry is authoritative for playable state: active hoe, water and fishing_rod; seed/harvest are farm actions, not additional unlocked tools. Planned tools are not newly activated by this audit. Size profiles for planned tools to be assigned when designed.
- Register gripPivot and handSocket per actual state/frame/direction; top-left=actor origin + hand socket − transformed grip. Rotating item around grip; no hardcoded -10 or legacy guessed offsets for new pose. Hold/lower no face overlap; bite/sip local mouth contact only, eyes visible. Contact tolerance initial 1 world px; occlusion layer matches hand/body. Cup full/partial/empty share physical dimensions and grip within 0–1 px, not same file. Change content, not container. Asset Studio shows at actual scale 1×/4×, side-by-side sequence with bounds and pivots; not a source atlas.

## 3. Consumer and test matrix for later execution
- src/lib/game/yanzen-sprite.ts, a01-runtime-qa.ts (candidate), character-activities.ts, fishing-visuals.ts; src/lib/game/draw-world.ts and phaser-world.ts; src/app/game/game-client.tsx, dialogue-panel.tsx, phone-wargapedia.tsx, encyclopedia and cutscene consumers. Enumerate dynamic keys and per-instance ownership.
- First inspect coffee in Inggit warung, then tea/snack/rice, 4 farm props, fishing hand/rod/float, phone and other active props. Cover hold/raise/bite/sip/lower, interruption, missing texture fallback, save/reload, inventory/reward/coins applied once; don't change economics. Test all body sequences including sit and sleep, not just one representative pose or URL preload.
- Evidence gates: source and actual PNG hash/alpha/pixel size; scale and anatomy; contact/socket; face and layer; temporal continuity; functional interaction; Canvas/Phaser desktop/mobile at equal world zoom; before/after screenshot/video; explicit visual approval. Status per gate PASS/FAIL/BLOCKED/NOT_RUN/NOT_APPLICABLE. No approval by metadata.
- Existing tests to reconcile: test:game:studio, game-motion-frame-contract, game-starter-room-ui, game-portraits, game-fishing-anchored/v2, candidate render matrix. Plan regression and new dimension assertions, then qa:release only when implementation authorized.

## 4. Execution order when authorized
P0 coffee/tea and all consumption state scale/pivots, body scale, Sit/Sleep anatomy/contact. P1 other held tools and active NPC dimensions, portrait framing. P2 legacy/reference migration and expansion NPC planning. Preserve all masters/legacy until dependency audit and owner approval. Current phase output is planning, all new actual measurements NOT_RUN; do not dispatch Codex or deploy from this document.
