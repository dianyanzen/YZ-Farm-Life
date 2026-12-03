# Humanizer editorial workflow

Humanizer is a development-time editorial process. The upstream `.agents/skills/humanizer/SKILL.md` is pinned with its license; preserve it unchanged. Apply project-specific adapters in `.agents/skills/yz-farm-dialogue/SKILL.md` and `.agents/skills/yz-farm-encyclopedia/SKILL.md`.

English is the developer-documentation language. Game dialogue, UI and narrative remain Indonesian, with Sundanese expressions preserved. Documentation editing alone never authorizes player-copy changes.

## Scope for separately authorized game-copy work

Review active HUD, controls, tutorial, Warga, Kronik, storage, maps, shops, home, sleep, errors, accessibility, dialogue and quests in `src/app/game/` and `src/lib/game/`. Technical schemas, audits and developer notes retain their appropriate register.

1. Read AGENTS.md, GAME_TEXT_STYLE_GUIDE.md and PLAYER_DEVELOPER_CONTENT_BOUNDARY.md.
2. Locate the actual playable route, string source, preceding game state and available actions.
3. Preserve canonical names, occupations and portraits from `game-assets/catalog/npc-public-roster.json` and the 248 dossiers. The 32-character `game-assets/catalog/cast.json` and 70 historical profiles are legacy sources for active linked scenes, not a replacement roster.
4. Classify character speech, UI, system status and developer copy. Remove jargon, formulaic wording and explanation already conveyed by visuals or actions.
5. Use runtime facts as the story boundary. Do not invent past events, unapproved relationships, locations without active schedules or psychological traits for real-person cameos.
6. Keep diffs focused. Check IDs, flags, prices, rewards, timing, prerequisites, choices, saves, translation boundaries and accessible labels.
7. Review mobile layouts, branching dialogue, profile changes, empty states and network failure. Human editorial judgment remains necessary.

## Warga

The 12 internal categories are for writers, not raw player tables. `wargaPlayerView` selects readable summaries; repetitive generated prose and draft labels are not ready for display. Relationships/missions require recorded save state and approved legacy mappings. Link sources for real-person cameos and identify fictional scenes or quotes briefly. Private editing is not accessible through player query parameters.

## QA for game-copy changes

```bash
npm run test:game:humanizer
npm run test:game:copy
npm run chars:public:check
npm run test:game
npm run typecheck
npm run test:portraits:ui
```

Playwright needs an installed browser and valid fixture URL. A successful Next.js build does not prove tap or keyboard interaction. Passing a linter does not mean all dialogue has been revised.

## Character voice references

- Ryan (A03, pengelola irigasi) notices water flow, explains practical reasons and may reject rushed solutions.
- Nani (C01, pekebun bunga senior) recognizes belongings, gardens and neighbors' habits; she does not volunteer family stories to strangers.
- Inggit (C08, pedagang pasar) manages stock and freshness and offers compromises.
- Ayu (A04, penjual benih) observes and experiments with seedlings rather than speaking like a manual.

These examples guide active legacy scenes; they do not authorize new canonical mappings. Review other examples against the relevant Character Bible and runtime.
