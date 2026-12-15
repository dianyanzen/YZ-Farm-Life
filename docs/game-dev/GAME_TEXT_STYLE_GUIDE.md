# Player-facing writing guide

Originally adopted on 22 November 2026; editorial language boundary clarified on 3 December 2026.

Player-facing writing should feel at home in Kota Bandung and remain readable on mobile screens. Use Kota Bandung for the public hook, login, and product identity. Keep Pasirluyu where it names an actual place in the world or a scene in the story. The Humanizer skill supports editorial work during development; it does not invoke AI at runtime. This English guide does not authorize a translation or rewrite of existing game text. Indonesian remains the game language, including its Sundanese expressions and local terminology.

## Editorial principles

1. Establish context before writing: speaker, location, weather, time, mood, available actions and what the character actually knows.
2. Give NPCs distinct voices, concerns and goals. Avoid uniform greetings, vague metaphors, generic help and obligatory moral conclusions.
3. Keep technical jargon out of player-facing UI. Use "Belum tersimpan", not "Gagal save"; use "Catatan perjalananmu belum bisa dibuka", not "Error 500 / JSON". Avoid draft, backend and Lv. 0 status labels.
4. One label is enough. Keep names and occupations in profile headers; do not repeat NPC codes, technical categories or levels in dialogue bubbles.
5. Allow silence, hesitation, humor and incomplete knowledge. Not every resident needs to offer advice or praise.
6. Distinguish established fictional background from events that have actually happened. Warga can show approved lore; Kronik records choices, days, missions and events from `GameState`.
7. Preserve accessibility. Use YZ Phone → Panduan for controls and concise action feedback.
8. Write original dialogue. Claims about real Bandung history or geography require sources; fictional residents remain fictional.

## Writing by interface

| Interface | Prioritize | Avoid |
|---|---|---|
| Public entry, login, loading | A recognizable Bandung welcome, plain account actions, and short loading text | Generic adventure copy, fictitious feature promises, or marketing language in errors |
| Dialogue | Contextual character speech | Quest instructions or levels in NPC speech |
| Warga | Name, portrait, occupation and relevant background | Raw 12-category data, IDs, draft and implementation status |
| Kedekatan | Recorded relationship and conversation progress | Raw point ratios, legacy status or invented schedules |
| Kronik | Events recorded in the save | Proposed stories presented as past events |
| Storage and inventory | Items the player owns, can use or transfer | Unimplemented developer catalogs |
| Maps and signs | Available directions and access | Inactive expansion lists |
| HUD | Time, land, money, harvest and actions | Engine internals |
| Error, login and save | Clear impact and recovery steps | Exceptions, tokens, stack traces, SQL and save dumps |
| Fictional IKD | In-world character identity | Real government population records, NIK or PIN |

## Editorial workflow

When separately authorized to edit gameplay writing, inventory active strings in `src/app/game/`, `src/lib/game/model.ts`, `src/lib/game/personal-quests.ts`, `src/lib/game/phone-story.ts`, `src/lib/game/signposts.ts` and YZ Phone components. Distinguish dialogue, world UI, system messages and developer copy. Prioritize long, generic, repetitive, misleading or internally focused text. Use `.agents/skills/humanizer/SKILL.md` and `yz-farm-dialogue`; use `yz-farm-encyclopedia` for Warga. Preserve IDs, calculations, rewards, choices, quest prerequisites, timers and save schemas.

For authorized player-copy edits, run `npm run test:game:copy`, `npm run test:game:humanizer`, `npm run test:game:phone`, `npm run test:game`, `npm run typecheck` and small-viewport review. Automated tests cannot establish natural writing quality.

## Indonesian examples (preserve original wording)

- Home interaction: "Pakaian kebunmu tersusun di lemari." Avoid explaining that a costume feature is unimplemented.
- Loading error: "Catatan perjalananmu belum bisa dibuka. Progres lama tetap aman; coba masuk lagi." Keep exceptions in developer logs.
- Warga: "Ryan Andryana Achadiat — Pengelola irigasi." Avoid displaying "A03 · 12 kategori · status draft".
- Missions: characters explain what they need; choices, notes and technical objectives belong in the appropriate UI.

Apply this review to any copy a player sees or hears: storefront, splash, login, onboarding, accessibility labels, buttons, errors, HUD, YZ Phone, Warga/Kronik, signs, item descriptions, shops, choices, subtitles, quests, empty states, and generated combinations of strings. In QA, read them in the actual screen and state. Keep the action and its consequence plain; give only named NPCs their individual voices. Review incrementally without flattening dialogue that already sounds lived-in. Mass-generated Character Bible prose is not automatically approved for display; do not expose it through `Object.entries`.

## Public web map exception (29 November 2026)

The public promotional `/maps` page may show curated expansion plans with the label Coming Soon, without promising access or dates. In-game maps and signs continue to reflect playable access. Use player-friendly language and avoid QA/GIS terminology. Coming Soon appears only on hover, focus or tap of reserved cells; dashed lines provide the persistent visual indicator.
