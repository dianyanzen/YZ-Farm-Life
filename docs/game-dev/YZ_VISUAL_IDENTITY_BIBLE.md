# YZ Farm Life visual identity and asset design bible

Original design decision: 23 November 2026. Updated visual direction: 3 December 2026. This standard covers the game, including buildings, interiors, markets, terrain, farming, waterways, NPC world sprites, furniture, props, in-world UI, effects and expansion. The separate agricultural administration application is outside scope.

The individual-asset requirement of 24 November remains binding: one file per entity/instance, variant, frame and expression, including masters and runtime. No spritesheets, atlases, combined-source cutting, shared files across owners or runtime packing. Lock Yanzen's body scale and foot contact. Retain legacy artwork until dependency review, replacement QA and rollback are complete. See [Atomic Assets & Yanzen Scale Standard](ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md) and [yz-farm-atomic-assets](../../.agents/skills/yz-farm-atomic-assets/SKILL.md).

## 1. Visual identity

YZ Farm Life evokes the warmth of Bandung's Sundanese village life through original, high-resolution stylized artwork. Detail is selective; places and activities must be recognizable on a phone screen.

The latest direction is adult chibi characters and compact miniature buildings, furniture, vegetation and animals. Harvest Moon informs the experience and readability, not asset copying. Preserve approved dialogue portraits independently from the in-game sprite redesign. Calibrate the new character and representative environment in the existing lab before mass production. See ART_DIRECTION.md and WORLD_SCALE_AND_PROPORTION_STANDARD.md. This is a design target, not a new runtime scale contract.

- Give doors, paths, active objects, shops, water and NPCs clear silhouettes.
- Give each house, shed, warung, shop, field and market a distinct identity within one perspective, detail, material, shadow and palette family.
- Let function determine architecture: working space and transport access in sheds, storefront and storage in shops, service and seating in warung, plausible rooms and thresholds in homes.
- Leave intentional negative space. Do not fill every tile with props, furniture or effects.
- Draw on Bandung and West Java roof tiles, rain eaves, drainage, fences, terraces, yard plants, kampung lanes and markets without attaching every cultural symbol to every object.
- Keep existing art that already meets the standard; newness and resolution alone do not establish quality.

### A01 cinematic continuity (15 December 2026)

New and revised A01 cinematics must preserve the black pangsi, right-hip batik, left-hip satchel and tarumpah sandals of the owner's HD character direction. The earlier V2 navy-vest outfit is historical for this purpose. See the pinned reference images, face continuity and release gates in [Cutscene production standard](CUTSCENE_PRODUCTION_STANDARD.md). Existing dialogue portraits and approved media are not automatically replaced.

## 2. Visual language

| Dimension | Standard |
|---|---|
| Medium | Coherent HD stylized / pixel-inspired game art, not realistic objects mixed indiscriminately with small sprites |
| Perspective | Shared square grid and original 2D HD pixel art; top-down ground with readable front facades; cardinal built footprints and character views |
| Palette | Warm earth, wood, cream, foliage green, terracotta and muted teal/blue water; brighter accents serve narrative and interaction; calibrate final values visually |
| Materials | Consistent form and lighting response for wood, stone, tile, glass, water, soil, vegetation and metal |
| Lighting | Coherent environmental source, grounded building contact shadows, consistent day/afternoon/night system |
| Outlines | Consistent detail and stroke weight at display size |
| Density | Detail at focal and functional areas; restful floors, roads, soil and water; no arbitrary decoration percentage |
| Mobility | Doors, furniture and props follow common actor scale; legacy 24×32 frame and 20 px grid remain baseline until reviewed migration |
| In-world UI | Readable signs, fences, markers and interaction cues at actual mobile size |
| Function | Active objects recognizable through their design and action feedback, without excessive blinking or glow |

Avoid mass filler foliage, repetitive crop patterns without rhythm, rows of purposeless crates or sacks, multiple kiosks merged into one silhouette, excessive neon/saturation, stacked signs, double shadows, clashing materials, baked checkerboards and 48×48 upscales presented as final HD buildings.

Aim for a clear silhouette, one focal point per small area and one or two secondary accents where relevant. Give floors, roads and soil breathing room; variation should reflect function. Break crop repetition with plausible soil, weeds and paths. Reserve extra detail for meaningful locations.

## 3. Location composition

**Rumah Yanzen.** Modest but recognizable home with terrace, direct farm access, functional furniture and workspace, and a clear relationship to the shed. Avoid a souvenir shop or luxury villa disconnected from the game's economy.

**Gudang Yanzen.** Practical storage and work area, transport paths, racks and workbench. Organize seeds, tools, irrigation equipment and crops without blocking the actor. Make doors and field access clear.

**Ayu General Store.** Larger than a small stall, with categorized products, readable signs and clear frontage. Preserve actual trade functions; artwork does not activate new categories. Ayu's private home is a separate building.

**Widi Fishing Shop.** Rods, bait, fish containers and river equipment rather than generic seed-stall decoration. Connect naturally to the river and fishing trade.

**Warung Inggit.** A compact place to eat and meet, with simple service frontage and seating. Resident homes vary by occupant, function and economy rather than arbitrary visual changes.

**Pasar, gang, bantaran and kebun.** Separate public routes, primary frontage, supporting kiosks, unloading and NPC positions. Keep doors connected to paths; place terraces, pots, laundry and drainage logically. Water, docks, roads, bridges, fishing gear and bankside plants must guide navigation without hiding fishable water. Farm plots and crop stages should remain legible rather than one dense uniform texture.

The 26 November merchant standard (SUNDANESE_COZY_MERCHANT_STANDARD.md) applies to locations, products and interactions. Widi is the shared interaction baseline; Iyan is an independent NPC in front of the stall, Ayu/Widi use frontage and Inggit may serve behind a counter. Preserve distinct voices, transaction logic, canonical NPCs, individual expressions/frames and scale. Require actual runtime QA before release.

## 4. Building blueprint

Before generating artwork, define one canonical `buildingId` with:

- `purpose`, `ownerId` where applicable, `locationId`, economic/narrative context, style family and materials;
- `tileFootprint`, `displaySize`, `masterSize`, `pixelDensity`, `perspective`;
- `foundationAnchor`, `doorThreshold`, `entrySpawn`, `exitSpawn`, `roadConnection`, `frontY`, `contactShadow`;
- `floorPlan`, walking routes, service positions, `collisionPolygons/tiles`, `hotspots`, `zDepth`;
- `layers`: ground/base, floor/walls, exterior/body, roof/upper foreground, furniture behind/front, active objects, shadow/lighting and optional weather;
- `sourceAssetIds`, `runtimeAssetIds`, provenance, dependencies, checksum, fallback, QA status, version and acceptance screenshots.

Start with context and land, then tile blockout, entry/access, collision/routes, character-relative proportions, palette, HD masters, individual runtime layers, device/CI tests and approval. Integration and deployment follow current policy. Do not rely on footOffset and repeated coordinate patches as a substitute for a blueprint. Do not cut independent furniture from a composite background.

## 5. Technical constraints

The legacy logical baseline is 20 px world tiles, 24×32 character frame and 640×320 outdoor world; verify actual runtime. Historical 112 px house and 154 px shop dimensions were tested implementations, not universal standards. Store high-resolution masters separately from alpha runtime files and evaluate at phone display size.

Active props require individual sprites, measured footprints, hotspots and foot-based depth. Players cannot walk through beds or shelves or disappear behind the wrong layer. Maintain Canvas/Phaser parity and responsive UI without clipping controls, subtitles or toasts. Door thresholds, elevation, routes and collision share a coordinate system. All primary corridors and return portals must be reachable and correct.

Day/night, shop opening, weather and seasons must not duplicate objects or mutate saves without a migration. Decorative shelves, chests or displays do not establish mechanics. Preserve canonical NPC keys, saves, quests, economy and the separate agricultural project.

## 6. Acceptance

Hard failures: blocked entrances, disconnected corridors, stuck players, inaccessible active objects, incorrect collision, severe clipping, baked checkerboards, missing asset paths, distorted native ratios, save/game regressions, swapped product/NPC identities or unreadable materials on mobile. These block runtime admission under current policy.

Owner review: excessive clutter, incompatible neighboring styles, buildings too grand for their function, clashing palette, repetitive vegetation, artificial prop placement or incoherent scale. Provide before/after at actual game zoom, exterior/interior, day and evening/night, desktop/mobile, character at doors and furniture, interaction and collision evidence, and test outcomes.

## 7. Design checklist

| Area | Requirement |
|---|---|
| Audit and blueprint | Actual use, location/function, dependencies and access before drawing |
| Identity and context | Canonical owner, building, NPC, products and Bandung/Sundanese context |
| Density and exterior | Purposeful composition and proportional functional buildings |
| Footprint and grounding | Matching ground occupation, foundation and contact shadow |
| Hotspots, interiors and routes | Correct interactions, modular nonwalkable furniture, connected doors |
| Layering and occlusion | Correct actor depth and foreground |
| Materials and palette | Shared lighting, perspective and visual family |
| NPC and quests | Preserve routes, schedules, identity and quest behavior |
| Quality and retention | Visual/test evidence, preserve good art for the same owner, no cross-owner sharing |
| Scale and terrain | Common actor/grid/neighbor scale, paths and seasonal context |
| Usability and variants | Mobile readability, opening states, weather, day/night |
| World coherence | Consistent original art, Canvas/Phaser parity, warm local identity |
| References | No orphaned paths, unreviewed replacements or destructive deletion |

## 8. Related contracts and approval

Use ASSET_REDESIGN_LIFECYCLE.md for retention/replacement/removal, ASSET_VISUAL_AUDIT_20261123.md as historical visual evidence, and AGENTS.md plus yz-farm-art-director for execution. The earlier HD_ASSET_STANDARD.md reference may exist only in historical branches; verify before using it. Resolve conflicts through tested migration and documented policy updates rather than improvisation.

The owner approves fundamental concepts, final palette and major removal after reviewing actual in-game examples. Library candidates are not automatically admitted to runtime.
