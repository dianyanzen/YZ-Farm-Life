# Player and developer content boundary

Policy adopted on 22 November 2026. Documentation language clarified on 3 December 2026.

Player data is projected through an explicit field allowlist. Developer information belongs in separate, authorized tools and storage. Files under `public/` remain accessible over HTTP even when the UI does not render them; never store confidential information there.

## Content layers

| Information | Player-facing game | Developer or writer |
|---|---|---|
| Name, occupation, portrait | Readable presentation without IDs | Exact canonical values, ID, portrait key and fingerprint |
| Daily life and origin story | Concise, relevant, no invented birthplace claims | 12 categories, draft status, provenance and confidence |
| Proposed family relationships | Withhold until narrative and lore review | Character Bible review material, not automatically canonical |
| Inactive dialogue and quests | Do not present as part of the player's journey | `sideQuestConcept`, `threeActBeats`, expansion plans |
| Encounters, friendships and missions | Saved events and approved mappings only | Points, flags, IDs, phases, tests and migrations |
| Runtime or development status | Never used as character labels | Logs, QA, code, documentation and build checks |
| Network and save errors | Impact and practical recovery | Console, HTTP status, traces and diagnostics |
| Cameos P01/P02 | Sourced public facts and brief fictional context | URLs, provenance, source conflicts and privacy safeguards |
| YZ Phone → Kronik | Events recorded in the save | Save contract, timestamps, branching and idempotency |

## Warga interface contract

- `src/lib/game/public-wargapedia.ts` is the sole Warga presenter. `wargaPlayerView` selects suitable information and formats display names without changing canonical names. Do not render `Object.entries(profile.sections)` in the player UI.
- `src/app/game/phone-wargapedia.tsx` and `src/app/game/encyclopedia/encyclopedia-client.tsx` must present consistent content. Search by name or occupation, without showing NPC IDs as player labels.
- All 248 characters may be read as part of the world. General profile access is distinct from story secrets or unlocked events; there is no need to explain the absence of a level requirement.
- Kedekatan may show progress only after a recorded encounter. Avoid labels such as "belum terkait ke legacy", "belum ada quest runtime" or "12 dimensi".
- Editors use documentation, code or authenticated server review endpoints. Do not add query-string debug modes to the player interface.

## Editorial boundary

Developer documentation is written in English. Game dialogue, UI, narration and cultural terms remain Indonesian or Sundanese as authored. Only edit player-facing strings when the task explicitly includes that work. For such tasks, use Humanizer contextually across dialogue, HUD, notifications, help, menus, signs, home/storage/farm interactions, maps, missions, Kronik, errors and accessibility. Preserve each NPC's voice, gameplay implications and readable bubble length.

| Technical draft (not for display) | Appropriate player treatment |
|---|---|
| "A03 · NPC canonical, 12 kategori, approval draft" | "Ryan Andryana Achadiat — Pengelola irigasi" |
| "Belum ada hubungan permainan yang terhubung" | Omit the relationship card until an encounter exists |
| "Gagal memuat save: Error 500 ..." | "Catatan perjalananmu belum bisa dibuka. Coba masuk lagi." |
| "Quest belum terintegrasi di runtime" | Do not display the quest as active |
| "Profil terbuka pada Lv. 0" | Show the profile without a level explanation |

## Read-only inspection

From the repository root:

```bash
npm run chars:inspect -- A03 --view=player
npm run chars:inspect -- A03 --view=developer
npm run chars:inspect -- A03 --view=developer --full
```

Player mode uses `wargaPlayerView`. Developer mode reports 12 sections, null counts and provenance with `--full`. Both read published JSON only; neither opens private server files. Never copy developer output into the player UI.

## Review and follow-up

Review the 248 dossiers by profession and artwork group. Earlier generated text contains repeated phrasing; admit only reviewed passages. The linter at `scripts/game-narrative/audit-game-copy.mjs` detects mechanical regressions, but editorial review and browser testing remain necessary. Move genuinely private information out of `public/` into authorized server storage. Hiding a React field is not access control.

## Public world map exception (29 November 2026)

A curated promotional `/maps` page may show versioned expansion plans, marked Coming Soon, with a note that plans can change. This does not authorize playable zone activation or disclosure of QA notes, private NPC data, credentials, player data or editor content. Use a public field allowlist and a versioned snapshot rather than dumping a research registry. See [PUBLIC_WORLD_MAP_STANDARD.md](PUBLIC_WORLD_MAP_STANDARD.md). Coming Soon appears only on hover, focus or tap of reserved cells.
