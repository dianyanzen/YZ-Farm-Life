---
name: yz-farm-encyclopedia
description: Design and audit Warga and encyclopedia presentation while separating player copy from the 12-category Character Bible. Protect canonical identities and saved progress.
---

# Warga and the YZ Farm Life encyclopedia

Use this skill for resident lists, profiles, portraits, identities, public lore, relationship panels and links to Kronik. Read `../yz-farm-dialogue/SKILL.md`, `../humanizer/SKILL.md` and `docs/game-dev/PLAYER_DEVELOPER_CONTENT_BOUNDARY.md`. Follow the current deployment policy for release work.

Documentation is English. Warga, dialogue and all other game content remain Indonesian, with Sundanese expressions intact. Do not edit player content as part of documentation work.

## Architecture

- Canonical 248: `game-assets/catalog/npc-public-roster.json` with locked fingerprints; browser index at `public/game/data/npc/index.json`. IDs and portrait keys are code identifiers, not player labels.
- Published dossiers: `public/game/data/npc/{ID}.json` includes the 12 categories, `fieldProvenance`, `visualEvidence`, `approval`, quest concepts, continuity and source notes. Public files are accessible; never put PII, tokens, passwords or private reviewer notes there.
- Player presentation: `src/lib/game/public-wargapedia.ts` provides `wargaPlayerView` and `WARGA_PLAYER_FIELD_POLICY` for `src/app/game/phone-wargapedia.tsx` and `src/app/game/encyclopedia/encyclopedia-client.tsx`. Display only appropriate, relevant fields.
- Saved progress: `game.bonds`, `game.personalQuests` and `game.story` come from saves. Canonical links require `approvedLegacyId`.
- Private editor: `/api/game/resident-bible/[id]?draft=1` requires server authorization. The December security consolidation requires an editor allowlist; validate this boundary before release. Never call it automatically from Warga or add a developer toggle to the player interface.

## Player experience

1. Use one Warga menu, without duplicate Wargapedia tabs or raw category headings such as `01_core_identity` through `12_continuity_current_state`.
2. Present readable names, occupations, portraits, name/occupation search and clear navigation. IDs such as A03 belong to keys, URLs and test attributes.
3. Show meaningful daily life, supported visual traits and fictional origins without unsupported birthplace claims. Do not expose every Bible field.
4. Avoid developer labels such as "bisa dibaca tanpa level", "semua informasi terbuka", "data berasal dari save", "konsep", "draf", "legacy" and "quest belum aktif". Display profiles directly; omit empty relationship notices before an encounter.
5. Show relationships and missions only when saved and correctly mapped. Do not invent schedules for inactive NPCs or imply that viewing a profile is an encounter.
6. For real-person cameos P01/P02, use sourced public education/background information and accessible references. Identify fictional scenes and dialogue briefly. Do not invent psychological claims or political endorsements.
7. Apply Humanizer during authorized editorial review, never as a runtime API. Preserve occupations, established story and individual voices.
8. Optimize mobile portrait layouts: concise pages, keyboard/focus support, portrait alt text, natural loading/error messages and protection against stale profiles during navigation.

## Developer review

Authorized reviewers may inspect all 12 categories, identity/fingerprint, provenance, confidence, linkage, save schemas and QA. Record `source`, `claimType`, `requiresReview` and approval status. Never overwrite canonical profiles from the player projection.

## Acceptance

Run `npm run chars:public:check` for roster/categories/portraits, `npm run test:game` for legacy separation, saved relationships and UI copy, `npm run test:portraits:ui` and Warga browser checks for lists, details, portraits, empty states, search, level-independent access and developer-text leakage. Also run `npm run test:game:copy` and `npm run typecheck`. Human review across professions and portrait groups is required. Avoid unnecessary new Vercel routes.
