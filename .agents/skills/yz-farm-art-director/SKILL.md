---
name: yz-farm-art-director
description: Review, design, produce, harmonize and manage YZ Farm Life artwork, including architecture, interiors, markets, environments, props, tiles, sprites and expansion areas. Protect style coherence, proportions, collision, provenance and asset retention.
---

# YZ Farm Life art direction and asset lifecycle

Use for visual concepts, artwork production, environmental layout, scale, readability, assets and map expansion. Follow AGENTS.md and `docs/DEPLOYMENT_POLICY.md` for scope and deployment; historical staging instructions no longer define current targets.

## Current visual direction

The current direction is original 2D HD pixel art with adult chibi characters and compact Sundanese architecture. Calibrate scale on the square grid and align built assets to cardinal axes. Read ART_DIRECTION.md for the active authoring and review rules. Aim for the warmth and readability of classic farming RPGs, with original artwork and local identity. Preserve established dialogue portraits. HD describes asset quality, not realistic anatomy or building proportions. Validate a representative character and environment set in the existing Tester lab before mass production. This is an art-direction decision, not runtime approval.

## Clean gameplay presentation (owner decision, 6 December 2026)

Use the latest Golden HD farm concept for environmental composition only. Its sample UI is excluded. Use Legacy's cleaner gameplay presentation: no minimap or permanent map overlay, floating player name/portrait/status card, or floating top Menu control. Keep essential status in a compact separate strip and tool/action/inventory/menu access in the dedicated responsive lower control area or equivalent desktop controls. Preserve the mobile D-pad, both orientations, existing menu functionality, dialogue portraits, geographic data and saves. Do not use a virtual joystick. Verify unobstructed playfield, accessible controls and menu in desktop/mobile screenshots. See ART_DIRECTION.md; older HUD examples do not override this rule.

## Binding standards

The 24 November atomic asset rule applies to all new artwork. Read `.agents/skills/yz-farm-atomic-assets/SKILL.md` and `docs/game-dev/ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md`. No spritesheets, atlases, multi-object cutting, source rectangles, runtime texture packing or shared files across distinct owners/frames/instances. Optimize with scene-level lazy loading and independent files. Legacy assets are retained pending migration and QA.

Maintain consistent Yanzen body scale and foot pivot in idle, walk, run, turn, planting, watering, harvesting and fishing. Do not stretch frames or alter anatomical scale between poses. See `docs/game-dev/YANZEN_ANIMATION_SCALE_AUDIT_20261124.md`.

Use the 29 November master scale standards, `docs/game-dev/MASTER_ASSET_SCALE_STANDARD.md` and `docs/game-dev/asset-scale-profiles-v1.json`, to classify dimensions, scale, pivots/attachments, UI/media, consumers and placement. `docs/game-dev/asset-scale-audit-map-20261129.json` is an audit queue, not runtime registration or proof of QA.

## Required references

Read relevant sources before acting:

- AGENTS.md for game scope, canonical NPCs, saves and runtime.
- `docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md`, `docs/game-dev/ART_DIRECTION.md`, `docs/game-dev/ASSET_REDESIGN_LIFECYCLE.md`.
- `docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md` for interior/exterior scale, furnishings, anchors and Scale Lab.
- `docs/game-dev/ASSET_VISUAL_AUDIT_20261123.md` for historical screenshot evidence.
- Historical HD housing references `docs/game-dev/HD_ASSET_STANDARD.md` and `docs/game-dev/HD_WORLD_LAYOUT_AUDIT_20261123.md` may exist only on older branches; verify availability before relying on them.
- Current runtime: `src/lib/game/model.ts`, `src/lib/game/modular-outdoor.ts`, `src/lib/game/phaser-world.ts`, `src/lib/game/draw-world.ts`, media catalogs and tests.

## Design principles

Audit scale, placement, function and existing artwork before generating replacements. Large source resolution does not guarantee readability in-game. Give buildings a clear function, occupant identity, access, footprint, entrance, ground contact and coherent materials. Keep the character's perceived size consistent across locations and actions; calibrate beds, storage, tables and doors against actual display and collision.

Separate interior floor/walls, props behind/in front of the player, interactive objects, collision/hotspots and optional roof, weather and light. Concentrate detail around purposeful areas and leave routes visually clear. Do not change gameplay, routes, NPCs, quests, saves or catalogs silently through artwork. Keep useful masters; removal requires evidence and separate approval.

## Merchant standard

Follow `docs/game-dev/SUNDANESE_COZY_MERCHANT_STANDARD.md` (26 November). Widi is the baseline merchant interaction; Iyan stands independently in front of the stall. Ayu and Widi use market frontage; Inggit may serve from behind the warung counter. Keep shared transaction, catalog, input, expression and dialogue contracts while preserving each NPC's voice. Individual expression files, canonical identities, scale and current release gates remain mandatory. Do not redesign dialogue portraits in the chibi world pass.

## Production and review

1. Inspect actual files, screenshots, metadata, resolution, alpha, consumers, both renderers and mobile views.
2. Diagnose scale, footprint, palette, perspective, clutter, collision and rendering defects before selecting redesign.
3. Brief the function, occupant, local style, materials, detail, focal point and negative space. Compare approaches for material decisions.
4. Block out footprint, entrance, spawn, routes, depth, collision and prop locations before generation.
5. Produce high-resolution individual masters with clean transparent layers and consistent references. Reject checkerboards, watermarks and accidental text.
6. Register individual runtime files, versions, hashes, scales, shadows, variants, fallback and category indexes.
7. Review Canvas/Phaser, desktop/mobile, 1:1 screenshots, approaches, interactions, quests, NPCs, day/night, saves, dependencies, type checking and game tests.
8. Report defects and evidence; promote only under the current deployment policy and required visual approval. Never claim READY before verification or delete a master without approval.

For each asset record `assetId`, location, function, master/runtime dimensions, consumer, issue, confidence, KEEP/POLISH/REDESIGN/FUTURE_KEEP/ARCHIVE/REMOVE_CANDIDATE, risk, action and QA. For large audits, inventory first.

Stop destructive changes if a master is missing, canonical key mismatches, dynamic references are unknown, collision or doors are untested, rights are uncertain, mobile readability fails or old assets remain in use. Continue independent review or isolated corrections. No mass deletion.

Report concept, visual references, comparisons, manifest/code changes, tests, SHA, deployment status, limitations and next steps. Keep developer details separate from player presentation.
