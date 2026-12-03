---
name: yz-farm-dialogue
description: Editorial review of Indonesian player-facing dialogue, quests, YZ Phone, HUD, signs, inventory, chronicles, tutorials and errors in YZ Farm Life. Preserve NPC voices and gameplay contracts.
---

# YZ Farm Life: narrative and player copy

Use this skill during development and editorial review, not as an AI filter in the browser. Read `../humanizer/SKILL.md`, `docs/game-dev/GAME_TEXT_STYLE_GUIDE.md` and `docs/game-dev/PLAYER_DEVELOPER_CONTENT_BOUNDARY.md`.

Developer documentation is English. The game remains Indonesian, with Sundanese expressions and local terminology intact. A documentation-only task never authorizes player-copy changes.

## Current sources

1. Inspect active scenes and components in `src/app/game/`, `src/lib/game/model.ts`, `src/lib/game/personal-quests.ts`, `src/lib/game/phone-story.ts` and save state. A documented story may not yet exist in the engine.
2. Preserve canonical identities from `game-assets/catalog/npc-public-roster.json` and `public/game/data/npc/{ID}.json`. Many traits, origins and family relationships in the 248 Character Bibles remain proposals, not recorded player memories.
3. `game-assets/catalog/cast.json`, `game-assets/characters/profiles/index.json` and the examples Ryan (A03), Nani (C01), Inggit (C08) and Ayu (A04) describe active legacy flows. Verify compatibility and require `approvedLegacyId` for mappings to the canonical roster.
4. Read `docs/game-dev/STORY_SYSTEM.md` and `docs/game-dev/PASIRLUYU_LIVING_WORLD.md` for design background; `docs/game-dev/YZ_PHONE_WARGA_KRONIK.md` describes the phone runtime.

## Three distinct registers

- Character speech reflects personal habits, motives and limited knowledge. NPCs can refuse, hesitate or be uncertain; they do not recite system instructions.
- Player UI is concise, accessible and grounded in the world. Describe available actions and consequences without NPC IDs or implementation status.
- Developer and QA prose may be technical and explicit, in documentation, authorized debug tools and server logs.

## Before changing player-facing text

Identify speaker, setting, time, weather, knowledge, conversational purpose, choices and consequences. Preserve `NpcId`, `storyId`, `questId`, `phase`, `requires`, `excludes`, `setFlags`, `reward`, `price`, `coins`, `day`, placeholders and save structure. Do not change mechanics or values through copy editing.

Find individual voices through behavior: Ryan attends to water flow, Nani remembers belongings and the farm, Inggit watches stock, and Ayu understands seedlings. Avoid a single speech template. When explicitly authorized to edit game copy, change only problematic active passages; remove unnecessary repetition, policy language, moralizing endings and intrusive praise. Preserve Indonesian wording and Sundanese idiom. Do not invent private details about public figures or copy Harvest Moon dialogue. Source factual claims about Bandung.

Review dialogue in mobile and desktop layouts; check choice variations, refusals and subsequent story behavior.

## Merchants and scope

Follow `docs/game-dev/SUNDANESE_COZY_MERCHANT_STANDARD.md` for shared interaction, transactions, expressions and dialogue patterns while retaining individual voices. Atomic assets, canonical IDs and QA rules in AGENTS.md apply.

Review dialogue, expressions, choice reactions, quests, Kronik, Warga, inventory, storage, HUD, signs, maps, guides, shops, home, sleep, harvest, notifications, save errors and empty states when in scope. Prioritize active writing over unused expansion dialogue. For Character Bible or encyclopedia presentation, also use `../yz-farm-encyclopedia/SKILL.md`; Warga uses `wargaPlayerView`, not all 12 raw categories.

## QA

For authorized game-copy changes, run `npm run test:game:humanizer`, `npm run test:game:copy`, `npm run test:game:phone`, `npm run typecheck`, `npm run test:game` and relevant UI tests. Linters detect mechanical patterns; human editorial review remains necessary. Do not claim complete editorial approval from a successful build.
