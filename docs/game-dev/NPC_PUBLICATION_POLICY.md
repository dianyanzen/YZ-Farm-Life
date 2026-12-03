# Warga profile publication policy

Effective 22 November 2026; security boundary updated on 1 December and editorial language confirmed on 3 December. The owner permits publication of fictional identities and lore for 248 NPCs as game-world documentation. This does not authorize disclosure of private server files, user saves, access keys or nonpublic personal information.

## Sources and boundaries

- Canonical identities: `game-assets/catalog/npc-public-roster.json` (ID, name, occupation, portrait and SHA fingerprint); public index at `public/game/data/npc/index.json`.
- The 12-category Character Bible uses `public/game/data/npc/{ID}.json` and `docs/game-dev/characters/{ID}.md`. Proposed fictional origins, families, education, memories and traits are development material, not real-person records or events the player has experienced.
- `wargaPlayerView` in `src/lib/game/public-wargapedia.ts` selects appropriate stories. Do not render developer IDs, provenance, source claims, audit/null details, approval, runtime status or proposed quests.
- Actual relationships and Kronik come from `GameState` and approved legacy mappings only. Do not automatically replace canonical identities with older cast.json records.
- For cameos P01/P02, present only sourced public biographical facts as facts; dialogue and encounters are fictional and imply no official political endorsement. Do not invent motives, psychology or private details.
- Private approved and draft Bibles are restricted to editors in `GAME_BIBLE_EDITOR_USER_IDS`. `/api/game/resident-bible/[id]` returns approved content for authorized editors; `?draft=1` permits draft access for those editors. Players use the fictional public catalog. Editorial approval is not publication authorization. Earlier rollout guidance allowing player access to approved private Bibles is superseded. Public JSON remains public even if the UI hides fields.

## Interface rules

Show names, occupations, portraits, concise stories and recorded progress. Do not expose IDs such as `A03` or labels such as "NPC", "12 kategori", "draf", "belum terintegrasi", "save" or relationship-level instructions. Curate repetitive generated text before adding it to the player projection. Developer fields may remain in appropriate published JSON only if safe to publish; do not automatically render them. Do not remove validation or change the four canonical identities to simplify a dialogue or book.

Keep player-facing Warga content in Indonesian and preserve Sundanese expressions and local names. Developer documents use English. Documentation editing does not authorize rewriting lore or changing profile data.

## Verification

Run `npm run chars:public:check`, `npm run test:game:humanizer`, `npm run test:game:copy`, `npm run test:game`, `npm run typecheck` and desktop/mobile browser inspection when changing this system. See PLAYER_DEVELOPER_CONTENT_BOUNDARY.md and the yz-farm-encyclopedia skill.
