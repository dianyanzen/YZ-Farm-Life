# Individual assets and locked Yanzen scale

Mandatory policy adopted on 24 November 2026. Applies to all game scenes, branches, candidate migrations and final runtime assets. The separate agricultural administration application is outside scope.

## A. Individual ownership

One visual entity, one owner and one variant/direction/frame require one independent file.

| Prohibited | Required alternative |
|---|---|
| Spritesheets, tile sheets, atlases, runtime contact sheets and multi-frame WebP | Individual transparent frames, tiles, effects and variants |
| House images containing active beds, chests or shelves | Separate floor/walls, roof/foreground and individual furniture |
| Six-building shop atlas | Independent houses, shops, doors and facades |
| Sprite extraction using `drawImage(sx, sy, sw, sh,...)` or `backgroundPosition` | Direct individual image paths; camera viewport clipping remains permitted |
| Textures shared across characters, jobs, entities or instances | Unique owner-specific artwork, not shared aliases or duplicate bytes |
| Cutting objects from a generated grid | Author one object or pose per file from the start |
| Automatic runtime atlas packing | Individual optimization, area preload, lazy loading, HTTP caching and disk/memory profiling |
| Per-frame scaling to satisfy bounding-box height | Fixed body scale, correct foot anchor and alpha offset; correct anatomy at source |

A single character pose may contain the body and clothing. Rods, line, float, shadows, VFX, furniture, doors and independent item icons remain separate assets. Masters and runtime exports are separate. Multi-panel QA previews are not production artwork.

Each assetId/ownerId identifies a unique file. Similar motifs require explicit instance records and review; do not duplicate identical art merely to satisfy unique paths. Mark legacy packed dependencies LEGACY_BLOCKED_FOR_NEW_USE, retain temporarily for compatibility and migrate one cluster at a time without harming gameplay or saves.

## B. Paths and manifest

```text
public/game/assets/
  characters/A01/
    idle/down/frame-000.png
    walk/down/frame-000.png
    run/left/frame-000.png
    turn/up/frame-000.png
    hoe/right/frame-000.png
    fish/cast/down/frame-000.png
  characters/<canonical-npc-id>/<action>/<direction>/frame-NNN.png
  locations/yanzen/
    exterior/house-main.png
    exterior/front-door.png
    exterior/roof-foreground.png
    interior/floor-base.png
    interior/walls.png
    interior/bed-01.png
    interior/wooden-chest-01.png
    interior/computer-desk-01.png
  items/<item-owner-id>/...
  terrain/<location-id>/<tile-or-instance-id>.png
```

Manifest fields: `assetId`, `ownerId`, `objectId`, `variant`, `direction`, `animation`, `frameIndex`, `runtimeFile`, `sourceFile`, `sourceSha256`, `runtimeSha256`, `canvasW`, `canvasH`, `visibleAlphaBounds`, `pivotFoot`, `worldOffset`, `displayW`, `displayH`, `collisionFootprint`, `interactionHotspot`, `zFootY`, `provenance`, `qaStatus`.

Require unique assetId and runtimeFile, one entity/frame per file and no `sheetRect`, `cropSource`, `frameOffsetInAtlas` or `sharedTextureOwner`.

## C. Body scale and animation

### Historical measurements, 23–24 November 2026

Source: `src/lib/game/character-frame-bounds.json` on `feat/pasirluyu-indoor-ux-layout-20261123`.

- Reference visible height: 30 px, alpha > 50; foot baseline target `tileY*20 + 18`.
- Idle: 72 stage1 frames across multiple characters, 29 px (43) and 30 px (29). These are not all Yanzen.
- Yanzen gait: 48 frames; 28 px (2), 29 px (9), 30 px (8), 31 px (24), 32 px (3), 33 px (2).
- Yanzen turn: 24 frames; 30 px (5), 31 px (7), 32 px (5), 33 px (7).
- Farming used 48×48 frames mixing body and tool; audit body-only alpha and individual files.
- Fishing used people-frame variations; independent Yanzen cast/wait/bite/reel/success/fail poses were required.
- 24×32, 32×40 and 48×48 are canvas sizes, not body heights. Texture changes, offsets, anchors, perspective and anatomical variation are the concerns.

### Rendering contract

Use one `canonicalBodyScale` across scenes and frames; historical upright reference approximately 30 logical px, later A01 held-item/scale reference 29 px. Verify the applicable current contract. The 3 December HD chibi direction is a separate design target requiring reviewed lab calibration; do not silently replace legacy thresholds.

Every frame records `groundFootPivot`. Keep the world contact point stable across idle, walk, run, turn, tools, fishing and interiors. Measure head–hip–foot anatomy separately from clothing, hat, tools and pose; bends must be anatomically plausible. Canvas and Phaser share the manifest and transform. Offsets such as `tileY*20-12`, -18 and -23 require calibrated metadata. Scale must not pop during portals, actions or frame changes.

Equivalent standing poses tolerate 0–1 px variation in head height and foot contact at equal world zoom. Annotate legitimate bending/leaning or airborne phases; no forced normalization or foot teleport. Measure body alpha separately from tools/effects. Use footPivot and independent attachments rather than composite cropping. Correct erroneous individual frames, not the entire character's scale.

## D. Migration order

P0: individual Yanzen idle/walk/run/turn/hoe/seed/water/harvest/fishing with foot pivot and both renderers; individual Rumah Yanzen floor/walls/door/bed/chest/desk/shelves/cabinet and object collision/hotspots.

P1: Gudang Yanzen and its tools/decor; six housing-market buildings and market objects; active NPCs and individual expressions (eight per character where required). Preserve approved dialogue portraits for the new visual pass.

P2: terrain, plots, commodities, animals, fish, props, effects and other media by owner. P3: Bandung expansion per building/location/instance. These are migration priorities, not automatic approval to create or activate new assets.

Avoid mass rewrites. Verify references in game code, TS, CSS, JSON, SQLite, dynamic resolvers, saves, story and UI before removing a source. Preserve names, quests, economy and save schema.

## E. QA and enforcement

- Inventory PNG/WebP/SVG, load.spritesheet, drawImage source rectangles, background-position, atlas, texture frames and cross-owner aliases. Distinguish camera clipping from sprite extraction.
- Reject duplicate owner/path, multi-frame metadata, source crops, composite masters, missing files/frames and unexplained dimensions. Cross-owner identical content fingerprints are a red flag.
- Scale Lab records per-direction/pose bounds and pivots, transitions at 1:1, 2× and 3×, Canvas/Phaser and desktop/mobile.
- Test door-to-object paths, collision, NPCs, quests, shops, harvest, minigames, old saves, camera, UI, FPS, requests, peak memory and loading.
- Do not claim compliance or production readiness without tests and direct inspection. Preserve legacy sources until all consumers are migrated and removal is approved.

## F. Precedence

This standard supersedes pre-24 November suggestions for atlas building, per-scene sheets, cropping, shared-art deduplication and sprite sheets. Preserve historical documents as evidence. Required skill: `.agents/skills/yz-farm-atomic-assets/SKILL.md`.

Policy adoption did not complete binary/runtime migration. The latest documented strict failures remain release blockers; see Issue #10 and current AGENTS.md.
