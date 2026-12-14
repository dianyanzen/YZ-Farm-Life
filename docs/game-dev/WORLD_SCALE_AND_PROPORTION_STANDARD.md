# YZ Farm Life world scale and proportion contract

Original contract: 23 November 2026. The owner's 3 December decision adopts HD stylized chibi characters and miniature environments as the next visual target. Existing runtime dimensions remain the baseline until a reviewed migration. This document does not itself change assets, collision or game state.

The 24 November individual asset rule applies: distinct files for each entity, instance, variant and frame. No new spritesheets, atlases, combined-source cropping, shared images or runtime packing. See [Atomic Assets & Yanzen Scale Standard](ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md) and [yz-farm-atomic-assets](../../.agents/skills/yz-farm-atomic-assets/SKILL.md). Preserve legacy assets until dependency checks, QA and rollback are complete.

## Scale principles

1. Maintain perceived character size across the farm, river, market, lanes, home, shed, resident houses and shops. Camera zoom may vary; character-to-world ratios must remain consistent.
2. Separate frame size from visible body size. Legacy idle frames are 24×32 px and gait/turn frames 32×40 px; padding does not imply taller anatomy. Measure alpha bounds and foot anchors.
3. Start buildings and furnishings with a logical tile footprint. Avoid oversized beds and crates, doors too small for actors or inaccessible shelves.
4. Compare indoor and outdoor scenes at the same logical zoom and actual mobile display size. Perspective may change the silhouette, but perceived scale must remain coherent.
5. Never stretch assets nonuniformly. The historical 320×320 to 232×244 projection has unequal x=.725 and y=.7625 factors. Revise the artboard or use aspect-preserving padding; no combined-source cropping for new production.
6. The actor anchor is the foot contact with ground/floor. Collision uses the foot footprint, not the entire sprite. Furniture, shadows, occlusion and z-depth use consistent anchors in Canvas and Phaser.
7. The existing logical baseline is 20×20 px tiles, 24×32 idle frames and 32×40 gait/turn frames. Verify code for each revision. A larger master or canvas does not establish larger anatomy.

## HD stylized calibration

Use high-resolution masters and coherent stylized adult chibi proportions. Compact buildings, oversized readable roofs, simplified furniture, vegetation and animals should be evaluated relative to the same character height. Natural layout and accessible routes remain mandatory. Calibrate original 2D HD pixel art on the shared square grid, using 58 visible standing world px per 40 world-px tile for the PSL-02 pilot. Record canvas size, visible body bounds, display size, pivot and footprint independently. Preserve existing dialogue portraits. Set final ratios in the lab before mass production; do not hardcode proposed visual ratios into production collision or grids.

## Interior placement in existing HD locations

Use the PSL-02 house and shed as the first calibration. A01 stands about 29 world pixels tall on a 20-pixel tile. Keep the same body scale in every direction. Size rooms by the usable floor and keep the camera framing stable across poses. Check both corners and the south threshold in portrait and landscape.

- Define each owner once. Record the room, visible box, floor-contact depth, solid tiles and any parent surface. Align constructed furniture with the wall axes. Hang wall props from a beam or rest them on a support. Table objects move and fade with their parent.
- Place complete artwork by the visible lower midpoint. Keep its aspect ratio. Only floor and wall materials fill their architectural rectangles. Preserve the original source and transparent margins.
- Put the exit on the same centerline as its approach and mat. Keep at least one continuous walkable tile to every interaction. Group related furniture and reserve clear space for the player to face the target.
- Derive inspection and tap destinations from the same footprints as collision. Sort furniture at the base, place contact shadows under it and fade occluding furniture when the player is behind it. Check every legal starting tile, blocked saves, day and evening light, touch, keyboard and round-trip persistence before approval.

For the current implementation see src/lib/game/yanzen-room-layout.json, src/app/game/hd-room.tsx, tests/game-hd-room-layout.mjs and the room-review mode of tests/game-hd-docker.mjs.

## Related standards

Use [Master Asset Scale & Dimension Standard](MASTER_ASSET_SCALE_STANDARD.md) and its machine profiles/audit queue for world, attachment, UI, audio and reference categories. Target dimensions are not measured outcomes. Use [Held Item Scale & Attachment Standard](HELD_ITEM_SCALE_STANDARD.md) for coffee, tea, food, farming tools, fishing equipment and other held objects. Measure visible bounds against body anatomy, grip sockets, face occlusion and both renderers. Canvas size is not visible object size.

## Historical problem evidence (23 November)

- `src/lib/game/phaser-world.ts` loaded stage1.png at 24×32 and yanzen-gaits.png / yanzen-turns.png at 32×40, with texture switching but no explicit common visible-height normalization.
- `src/lib/game/world-layout.ts` projected 320×320 to 232×244; a 97×147 bed source rectangle became approximately 70×112 world pixels. Those are crop dimensions, not measured physical bed size.
- `model.ts` collision and interaction coordinates must correspond to feet and actual furniture.
- Measure current screenshots and alpha bounds before changing these values.

## Initial size hypotheses

These historical logical candidates are starting points for blockout, not final collision measurements.

| Object | Goal | Candidate |
|---|---|---|
| Player | Consistency across actions and scenes | Legacy silhouette target around 24×32 px; frame padding may differ |
| Door | Readable, accessible entrance | Approximately 1–1.5 tiles wide, visual height follows facade perspective |
| Single bed | Proportional to avatar with side access | About 2–2.5 tiles wide and 3.5–4.5 tiles long; evaluate bounds and perspective |
| Workbench | Accessible and balanced with chair | About 2–3 tiles wide |
| Shelves/cabinet | Wall placement without blocked doors | 1–2 tiles of depth; visual height separate |
| Circulation | Reachable objects | At least one genuinely walkable tile; preferably two in communal spaces |

A historical 112 px bed crop does not prescribe physical size. Validate routes and visuals before setting collision.

## Scale Lab

Before regenerating artwork, compare individual idle, walk and fishing frames, NPCs, bed, chair, table, chest, door and a 20 px tile in the engine. Use separate assets, not a production sheet. Compare farm, home, shed and resident interiors at identical logical zoom, with actual mobile screenshots.

Measure `visibleAlphaBounds`, `groundAnchor`, `displayBoundingBox`, `footprintTiles`, `collisionTiles` and `zFootY`. Establish a common data contract for Canvas and Phaser; build silhouette blockouts and test sleeping, storage, door access and decoration placement. Obtain owner review before producing or replacing HD masters.

Pilot order: (1) Yanzen on farm/home/shed; (2) home interior, including bed, workbench, cabinet, chest, routes, collision, prompts and depth; (3) grounded home exterior, yard, road and shed access; (4) shed after home validation. Later review resident homes/lanes, Ayu/Widi/Inggit/market, river/gate, farm/plots/vegetation and UI. Preserve useful landmarks.

## Acceptance

Require stable perceived actor scale, proportional accessible furniture, separate collision/depth, usable beds without standing on them, correct doors/routes, no stretched ratios, smear, baked checkerboards or clipping, and old save compatibility. Inspect farm beside house, bed/desk interior, shed/tool rack and resident interior on desktop/mobile, idle/moving and day/night. Canvas and Phaser must agree. Run type checking, game tests, reference checks and manual before/after review; hard failures block runtime integration under the applicable policy.

Priorities: P0 actor height and furniture measurement, P0 home blockout, P1 furniture collision and doors/roads, P1 shed, P2 market/lanes/river/farm after audit. This complements YZ_VISUAL_IDENTITY_BIBLE.md and ASSET_REDESIGN_LIFECYCLE.md.
