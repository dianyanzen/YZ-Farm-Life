# Fase 2 — Farming, Irrigation, Animal & Fishing Scale Audit Plan
29 November 2026 — STANDARD & PLANNING ONLY. Extends MASTER_ASSET_SCALE_STANDARD.md and Phase 1. No change to code, art, collision, economy, save or deployment. All numeric new dimensions are provisional design/blockout targets for actual validation.

## 1. Scope and evidence
Phase 2: 1,082 path candidates in asset-scale-phase-1-2-queue-20261129.json, 165 overlap Phase 1; covers crop/reference, animals, fish, farm tools, effects, terrain and relevant infrastructure/market products. 189 shared plant-template entries in catalog require review, not 189 confirmed runtime defects. Existing map is a triage snapshot; reconcile current tree, consumers and instances before actual measurement. Model WORLD 32×16, 20px grid; source canvas, world visible, ground footprint, collider, hit target and icon separate.

## 2. Farming — active cucumber lifecycle
Source: src/lib/game/model.ts (blob 3b64522945cd7028455e3284eec498e8d46fe64a), modular-outdoor.ts (cddc11c070983a11f76399bad9c440f869f17b38), draw-world.ts, phaser-world.ts. FARM_PLOT_COUNT=48, state Plot{x,y,stage,watered,harvests}. Current code supports timun in gameplay, not a generalized planted-species inventory. Stage -1 hoed, stage0 seed, stage1 growing, stage2 growing, stage3 ripe; alternate images selected by (x+2*y)%3. Ground soil wet/dry separate. Current Canvas and Phaser draw crop at x+2,y+1,16×18 world px; this is display rectangle not measured visible alpha. Phaser soil 20×20. Existing variants stage0–2 and ripe primary/alt => 8 selected crop paths. Additional historical stage3 files must be inventoried, not automatically activated. Regrowth after harvest returns stage1 and retains watered or irrigation state; at existing max harvests removes plot; do not alter maximum or economy during art audit.

| Logical state | Proposed visible W×H world px | Contact/function |
|---|---|---|
| empty/hoed soil dry or wet | tile 20×20 logical extent | no plant, align soil |
| seed/stage0 | 3–6 × 3–6 | root near same ground point |
| young/stage1 | 6–10 × 6–10 | readable young/regrowth |
| growth/stage2 | 10–14 × 10–16 | root fixed, leaves spread naturally |
| ripe/stage3 | 12–16 × 14–18 | fruit distinct; not just gold marker |
| regrowth | stage1 profile as current code | plant remains, fruit removed |
| exhausted | plot removed by existing model | no stale art; till again |
These are target visible dimensions, not 8 observed values. Preserve actual plant anatomy; use uniform scale based on species reference rather than fit each stage to same silhouette. Soil/plant instance ownership and no shared asset rules apply; alternate pattern is legacy use to audit, not an exception. Need stable root pivot, each variant stage and actual wet/dry consumers. Held harvest, ground item, product icon separately; no changing count because art shows several fruits.

### Padi, jagung and expansion
Phase7 redesign manifest contains 4 individual padi and 4 jagung source/runtime pairs, canvas 20×24, status integrated-candidate-visual-runtime-qa-pending. Runtime paths in public/game/atlas/plants are gallery/reference namespace; verified active plotArtKeys selects cucumber, not those species. Do not claim new playable crops.
- Provisional padi stages visible: 3–6×3–6, 6–10×7–12, 9–14×12–18, 10–16×16–22.
- Provisional jagung: 3–6×3–6, 5–9×9–14, 8–13×16–23, 10–16×22–32. Tall target may require canvas >20×24 in future gameplay variant, with anchor/occlusion; do not stretch or overwrite reference art.
- Other commodities: classify growth morphology (ground, leafy, stalk, vine/trellis, bush, tree, root). Build species profile per crop, stage, variant, seasonal/state and regrowth behavior only when mechanic approved; never multiply full collection before active needs. Audit source licensing, 189 shared template entries and actual use. Reference sheets must not be cut.
- Ajir/trellis independent; target height relative to mature crop with stable ground point. Harvest fruit size depends on species, not crop silhouette. Inventory icons UI domain.

## 3. Irrigation and farmland infrastructure
Current irrigateGarden requires field facing (2,8), opens/closes, waters all planted stage>=0 that are dry; nextDay maintains wet through open irrigation or rain. Planting and repeated harvest preserve watering while open. No need new save fields for visual fixes. Current drawIrrigationChannel draws faucet at (40,152),20×20 display; physical object not necessarily 20×20 visible. Phaser generates channel canvas using same draw function. Inspect keran open/closed SVG, canal/water surface, berm, rice-bed scenery, bridge, gate, sluice, watering effects, seeds/tools and ground paths.
| Object | Initial design baseline |
|---|---|
| faucet | visible 6–10×10–15 px; same base in open/closed state; existing tile hotspot unchanged until verified |
| channel/water | width determined by existing tile grid/blueprint; connected segment, no arbitrary shrinking |
| water splash | 5–12×3–8 world px near target; duration/event sync |
| bridge/titian | >=1 tile walkable; common path preferred 2 tiles |
| fence/gate | per-instance ground footprint, same open/closed geometry |
Do not resize faucet via hotspot or alter irrigation logic. Separate visual occlusion and interaction. Test all stages including ready and regrowth, open/close, rain, plant while open, harvest max cycles, leave/reenter, save/reload. No double watering charge or unintended state change. Keep sluice cutscene/quest continuity.

## 4. Poultry — existing active system, not general livestock
Model POULTRY feeder (22,13), nest (20,13); feed once/day, nextDay adds one egg when fed, collect stock, sell to Inggit/Iyan, quest Telur buat Warung. Preserve all rules. Current outdoor placement: kandang-ayam x410 y301 scale .75; palung x444 y279 scale .79; ayam-putih x383 y295; anak-ayam x435 y298. Nest eggs display 12×8 at derived nest position. Natural image size and actual visible bounds unknown until measured. Adult/chick are scenic placements in code reviewed; no proof of independent walking/motion AI or multiple simulated animal entities. Do not activate new animal mechanics through this plan.
| Asset | Initial visible W×H / footprint target |
|---|---|
| adult chicken |10–14×10–14 px|
| chick |5–8×5–8 px|
| single egg |3–5×4–6 px|
| nest |12–16×7–10 px; egg display separate if required|
| trough |12–18×6–9 px; stable base, accessible from feeder|
| feed scoop/portion |4–6×3–5 px; held profile if needed|
| feed sack |8–12×10–14 px on ground; held variant by profile|
| coop | blueprint by capacity, door/roof, access and collision; no universal fixed dimensions|
| fence/gate/post | per instance and connection; walkable gate when intended|
Nest egg cluster 12×8 is current display, not single egg size. Distinguish product icon telur-ayam from actual egg and nest contents; pakan-ayam vs feed sack/portion; no count mismatch to stock. Avoid silently adding empty/full trough sprites as active requirement if no corresponding renderer state; plan variants after consumer review. Need audit gate, trough, coop, fence, nest, adult/chick, Iyan feed and egg sale to Inggit. Verify interaction at model coordinate, visual access, route, depth, once/day, nextDay, collect, save, quest reward and no dupe.

## 5. Fishing — actual species vs market
FISH_MARKET: bandeng, kakap_putih, belanak (legacy marine inventory still sellable); lele, nila (actual freshwater catches in Sungai Pasirluyu). Preserve IDs, prices, old save. Current public fish paths lele.png, nila.png; market Widi marine icons and bait separate. Fishing-visuals.ts uses shared world geometry for both engines with FISHING_TILE_PX=20, cast560ms, reel1750ms; directional extended tip vectors up(4,-21), down(12,7), left(-18,-17), right(18,-17) plus motion. Length varies by perspective and timing. Existing Canvas/Phaser draw rod/arm/line/float using geometry, not all individual artwork. Float outer rectangle 4×6; ripple radius roughly 3px; Canvas ellipse vs Phaser circle is a parity review item, not confirmed defect. Procedural geometry is existing runtime, no new packed/cut assets; clarify future independently authored rod/float/FX and data-driven line under atomic rule before production.
| Element | Initial target |
|---|---|
| held/caught small fish | 6–12×3–7 visible px; species silhouette distinct |
| lele/nila | compare actual body ratio and projected length, set individual targets after image review |
| bait pellet | 2–3×2–3 px if shown in world; icon separate |
| rod | projected extended length initially 20–30 px, shorter foreshortened; verify existing direction vectors and active pose |
| float | target 2–3×3–5 px; review current 4×6 baseline at water surface |
| line | approximately 1 px stroke, attached rod tip to float, no disconnected line |
| ripple | radius 2–4 px, perspective ellipse where appropriate |
| splash | 4–10×3–6 px; state-synchronized |
Fishing geometry currently infers wrist mirrored x offset from old pose; QA new artwork must calibrate each actual direction/frame without mirroring artwork. Check shoulder/hand/rod/line/float/water continuity and depth, fish bite/reel success/fail/cancel. Existing fish actions four directions×3 body frames; do not expand artwork without pose/event need. Test dry land rejection, one bait per valid cast, outcome once, no catch after reload/cancel, marine legacy inventory preserved. Do not force fish size or cast radius via sprite scale.

## 6. Audit and later execution gates
Priority A: actual active cucumber/soil + irrigation + tool anchors, then chicken/egg/feeder and fish/rod. Phase1 anatomy/attachment contract is dependency. Priority B: phase7 padi/jagung reference QA, species templates, expansion. Keep existing world positions/collision and art until measured and approved.
For each logical asset/instance: actual source/runtime hash, canvas and visible bounds at alpha>50, world transform, ground/pivot, footprint/collision/hotspot, stage/state transitions, actual consumer, scene, provenance. Report unknown explicitly. Validate dual renderer and 393px/1280px viewport same world zoom; screenshot/sequence and functional proof. Test source: model/field engine, modular-outdoor, fishing-visuals, draw-world/phaser-world, test:game, fishing anchored/v2, starter room and terrain tests; reconcile exact commands from package.json before execution. No new actual measurements performed here, no runtime approval or Codex dispatch.
