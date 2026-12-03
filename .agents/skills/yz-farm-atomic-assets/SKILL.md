---
name: yz-farm-atomic-assets
description: Enforce individual asset files and animation frames, unique visual ownership, and consistent Yanzen body scale and foot anchors. Use for artwork, characters, NPCs, animation, tiles, buildings, furniture, HUD, effects and loaders.
---

# YZ Farm Life individual asset contract

The owner's 24 November 2026 decision is a hard requirement for all new, revised, migrated and final runtime artwork. Read AGENTS.md, `docs/game-dev/ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md`, `docs/game-dev/YANZEN_ANIMATION_SCALE_AUDIT_20261124.md`, `docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md` and `docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md`. Historical atlas optimization guidance is superseded.

Follow the original-detail lock in `docs/game-dev/ASSET_FIDELITY_STANDARD.md` (28 November) before reproducing existing artwork. A deliberate, owner-approved redesign is a new candidate, not an excuse to reduce detail in a fidelity reproduction. The master scale audit (29 November) uses `docs/game-dev/MASTER_ASSET_SCALE_STANDARD.md`, `docs/game-dev/asset-scale-profiles-v1.json` and the path-level queue `docs/game-dev/asset-scale-audit-map-20261129.json`. Reconcile the catalog first; the queue is not runtime registration or QA evidence.

## 1. Individual ownership

1. Every visual entity, variant and animation frame has an independent file. Do not produce or load spritesheets, atlases, multi-item grids, composite furniture sprites, source-rectangle slicing such as `drawImage(sx,sy,sw,sh,...)` or expression cropping via `background-position`.
2. Separate objects, characters, skins, actions, expressions, variants and instances may not share a file. Give each its own identity, metadata and intentionally authored artwork; duplicating identical bytes to evade the rule is prohibited. Inventory repeated map objects and migrate per instance.
3. Separate floors/walls, roofs/occluders, shadows, doors, furniture, tools, crops, terrain materials, signs, plants, individual fish, NPC emotions, effects and every frame/direction/action into PNGs with alpha (or another approved independent format). One complete character pose, including clothing, is one entity.
4. Generate or paint one entity or frame at a time. Multi-panel references or storyboards may aid review but cannot serve as canonical production sources or runtime assets.
5. Preserve character identity, occupation, facial age, palette, narrative and saves during faithful format migration.
6. Legacy atlases remain until references are migrated and dependency checks and rollback are complete. Mark them `LEGACY_BLOCKED_FOR_NEW_USE`; never add a new dependency.
7. No evasion through data URIs, multi-object SVG, CSS masks, WebP grids or temporary runtime packing. A texture cache storing one file for one owner is permitted; cross-owner aliasing and texture packing are not.

## 2. File identity and manifests

Paths reflect owner, object, variant/action, direction and frame index, for example `characters/A01/walk/down/frame-0001.png`, `locations/yanzen/interior/bed-01.png` and `locations/yanzen/interior/chest-01.png`.

Record `assetId`, `ownerId`, `objectId`, `sourceFile`, `runtimeFile`, `frameIndex` (if animated), `action`, `direction`, `variant`, `canvasSize`, `visibleAlphaBounds`, `footAnchor`, `bodyReferencePx`, `drawOffset`, `displaySize`, `footprint`, `hotspot`, `zDepth`, `sourceSHA256`, `runtimeSHA256`, `status`, `consumers` and `qaEvidence`.

One runtime file belongs to exactly one asset ID. Multiple render passes for the same physical entity may use its own file. Keep high-resolution masters individual; layered PSD working files for one object are allowed. Load each file through `load.image` or its equivalent and build animations from independent frame URLs, without `load.spritesheet`.

## 3. Anatomy and scale

Historical measured alpha bounds: idle 29–30 px (72 stage1 frames including Yanzen), gait 28–33 px (48), turn 30–33 px (24), reference 30 px. Source: `character-frame-bounds.json` on `feat/pasirluyu-indoor-ux-layout-20261123`. These are silhouette heights, not necessarily anatomical heights.

Keep neutral standing height, head/torso/leg scale, shoulder width, identity, clothing and proportions consistent. Natural bends or steps may change silhouette height; never rescale the entire character per frame. Use one foot-contact world coordinate in Canvas and Phaser, logical 20 px tiles and alpha-derived pivots/offsets. Frame padding does not determine body size. Do not change zoom or scale during actions or scene transitions.

Separate independent body, effects, fishing rod and float artwork. Fishing requires unique body frames for casting, waiting, bite, reeling, success and failure; position line and ripples relative to the hand and water. Review idle, walk, run, turn, hoe, seed, water, harvest and fishing indoors/outdoors in the same scale lab. Historical 48×48 action canvases must not change body size.

Measure alpha bounds with a documented threshold, ground contact, upright head height, foot pivot, frame displacement and shoulder/hip proportions. Record per-animation histograms, comparisons at world zoom and Canvas/Phaser/mobile recordings. Equivalent stances must not pop by more than 1 px under the legacy scale contract; evaluate bends and genuine movement by pose. Do not relax the current validator to admit a new HD candidate. Approve a revised scale contract only after calibration.

## 4. Production workflow

1. Audit actual source, use, provenance, quality, dimensions, cropping/placeholders and direct/dynamic references.
2. Assign a unique asset ID, function, owner, perspective, reference scale and footprint/collision blueprint.
3. Author one entity or pose at a time with transparent background and consistent visual reference.
4. Preserve individual masters, export runtime files and update manifests; check alpha and reject baked checkerboards.
5. Integrate per-file loaders, foot-based depth, footprint colliders and correct triggers/hotspots.
6. Check duplicate paths/art, provenance, pose metrics, file existence, coverage, memory and requests. Use scene-level lazy loading and individual compression, not packing.
7. Review routes, functionality, clipping, interaction, both renderers, desktop/mobile, day/night, existing saves, economy and quests using screenshots/video.
8. Promote only after QA and approval. Preserve legacy backups; removal requires zero dependencies, owner approval and rollback.

## 5. Hard failures and reporting

Reject composites, atlases, slicing, cross-owner paths, missing independent frames, distorted body scale, unintended floating feet, depth clipping, collision or door failures, incorrect hotspots, image 404s and gameplay/save regressions. Genuine airborne motion needs evidence and review, not per-frame adjustment. Track legacy violations separately; never claim repository-wide compliance before code and binaries are migrated. No mass deletion.

Report KEEP/POLISH/RECREATE/LEGACY, individual files and owners, old-to-new references, bounds/anchors, visual evidence, QA, SHA and factual deployment status. Follow the current deployment policy and skill; docs-only work does not deploy. Keep developer terminology out of the game.
