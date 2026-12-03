# Audit konsolidasi 48 branch — 3 Desember 2026

## Snapshot dan metode

- Source candidate d6fcc619372d131336b3a0bc4515b069a2436b52; current main 771dcd63e675d6ee22c14c251aec891d5e56d001. Main had one independent HD World V2 checkpoint, reconciled in d6fcc61 using the newer checked-in Tester inventory, identical HTML/smoke, and preserved docs. No deployment.
- Verified previous retirement evidence: [PASS, 100 → 60 branches](https://github.com/dianyanzen/YZ-Farm-Life/blob/qa-evidence/qa-evidence/repo-consolidation/2026-12-03/2026-12-03T08-39-48-873Z-e0ec820b3743-dbb1f817/summary.json). 48 branches had unique ancestry; remaining 12 were the two permanent refs, active integration and nine other refs with included history/dependencies.
- Compared all 48 exact branch heads against candidate using GitHub compare and recursive tree entries (mode + SHA). For 300-file capped comparisons, expanded exact merge-base vs branch tree (536 NPC and 400 old cloud integration paths). Counts are branch-local changed paths, not a deduplicated asset count; overlapping history is expected. “Same” means exact path + blob + mode, “absent” means branch path missing from candidate, “different” means path exists with different content. No branch-side deletion remains unmatched in these observed comparisons. A matching path does not prove behavior or QA; absent path may be intentional retirement; a differing path does not establish regression.
- Reviewed specific historical docs for A01 deterministic pilot, atomic-character manifest, experience roadmap, trade, road seams, and local-first release. This is full branch inventory/tree audit, not exhaustive semantic review of all differences or permission to restore legacy content.
- The existing verified independent bare archive covers the prior exact 100-head snapshot; do not assume it covers newly modified heads. No deletion here. Never add out-of-scope farming or private historical content as merge parents solely to reduce branch count.

## Decision groups

- ENGINEERING: 3
- SECURITY_DEPLOY: 3
- ASSET_P0: 4
- LEGACY_DEPLOY: 1
- EXACT_CONTENT: 1
- WORLD: 9
- LAB: 1
- FARM_EXCLUDED: 8
- NPC_PRIVACY: 6
- GAMEPLAY: 8
- NARRATIVE: 2
- CINEMATIC: 2

EXACT_CONTENT: one branch (four identical changed files) safe for ancestry consolidation; no license activation. FARM_EXCLUDED: preserve historical backup, no source port, no modifications to the other repository. Other groups require scoped comparison of actual current behavior, rights, and tests before retirement; don't blindly restore old paths. Archive-only proposals are not deletion approvals.

## Exact branch ledger

| Branch | Pinned SHA | Unique commits | Changed paths | Same | Absent | Different | Group | Next decision |
|---|---|---:|---:|---:|---:|---:|---|---|
| audit/karpathy-full-code-review-20261101 | `f231a72c6df784cb1be515b83445f5b549e57429` | 1 | 1 | 0 | 1 | 0 | ENGINEERING | Historical audit; review current relevance before adopting findings |
| chore/docker-npc-exporter-20261121 | `2a66f1661aae4c758968928726ebc34c4a3b22e3` | 11 | 16 | 4 | 6 | 6 | SECURITY_DEPLOY | Old exporter and Docker workflow; review private data boundary and current API |
| chore/karpathy-engineering-reference | `d98d569e4000998a24b615c857b73f331cd8f10c` | 4 | 4 | 0 | 3 | 1 | ENGINEERING | Review historical guidance; do not overwrite AGENTS |
| codex/a01-deterministic-pipeline-20261128 | `51b1112a148b5f182f14c186c57b808e8151a653` | 2 | 14 | 0 | 12 | 2 | ASSET_P0 | Review old individual front PNG and four deterministic pilot frames; not approved runtime |
| develop/yz-farm-life | `7e386f38ed9ef35be29258bedaf573d1896e5dc2` | 3 | 3 | 0 | 3 | 0 | LEGACY_DEPLOY | Obsolete split-repo deployment; do not restore old branch workflow |
| docs/chatgpt-codex-sync-20261121 | `fdf492718a36fa1013aa6716619aac5a47356275` | 5 | 15 | 0 | 11 | 4 | ENGINEERING | Recover experience-first design principles; historical AI handoff docs require review |
| docs/open-source-readiness-20261201 | `7611182d0aa07dd3ed6087891365245945645e6d` | 4 | 4 | 4 | 0 | 0 | EXACT_CONTENT | All four changed files byte-identical; record ancestry without tree changes |
| docs/world-atlas-hydrography | `46fde5b3f0c659b5472356de6d9a29ebe6b96613` | 28 | 120 | 83 | 0 | 37 | WORLD | Preserve current V3/V4; inspect changed metadata/dossiers without expanding scope |
| experiment/a01-hd-rendering-lab | `5d4c247e8cdf8ea4dfa1588ef6bf33ceee8256bf` | 1 | 1 | 0 | 1 | 0 | LAB | Historical HD lab; existing Tester legacy deployment retained |
| feat/bon-visual-spotlight-20261025 | `ce9aabae462c19472e6a94935cdd2fd83984952e` | 8 | 8 | 2 | 5 | 1 | FARM_EXCLUDED | Outside game scope; preserve archive only |
| feat/char-bible-248-audit-20261122 | `3e2a539d110ce4b5dbcb1f91673740338dfbed64` | 10 | 9 | 0 | 9 | 0 | NPC_PRIVACY | Historical Bible documents and portrait audit; rights/privacy review, no raw republishing |
| feat/farm-operations-v2 | `d08ee21e06e68eab199f464f995d377ec7875935` | 2 | 31 | 6 | 20 | 5 | FARM_EXCLUDED | Outside game scope; no farm routes/schema restored |
| feat/fishing-wait-bite-animation-20261123 | `6250fd26f68ab626e270b4df8f7fc3139ecb9870` | 172 | 48 | 22 | 0 | 26 | GAMEPLAY | Compare fishing contract and current wait/bite behavior; regression review |
| feat/game/asset-category-folders-20261121 | `03a21ba35d0ed944ebdf5984d634df61011d08c8` | 2 | 298 | 274 | 0 | 24 | ASSET_P0 | Keep current 3619-media index; compare derived index/rules, no old catalog overwrite |
| feat/game/asset-library-database-experience-20261121 | `e479dbc77664109e7fc1163cba331fd76976d306` | 8 | 161 | 151 | 0 | 10 | ASSET_P0 | Review catalog rules and provenance; no legacy sheet restoration |
| feat/game/character-bible-12-dimensions-20261121 | `1a2da4c420343a971187ad9807fe803171a385a4` | 8 | 81 | 71 | 0 | 10 | NPC_PRIVACY | Compare 12-dimension contract; preserve current public/private separation |
| feat/game/clock-sleep-market-chatgpt-20261121 | `e12b0daf55f243b11690782e41a6374b6665b81d` | 2 | 18 | 0 | 12 | 6 | GAMEPLAY | Old market props and clock hypothesis; review current mechanics, no blind asset restore |
| feat/game/humanizer-agent-skill-20261121 | `ca8de38bfaf7ef7fdbcc873487cd4d588340683b` | 2 | 12 | 3 | 0 | 9 | NARRATIVE | Compare skill and narrative policy; preserve current text |
| feat/game/yz-phone-warga-kronik-humanizer-20261121 | `bf9148ddb10ab35db38b54658702c5d8cd63aee9` | 12 | 18 | 0 | 0 | 18 | NARRATIVE | Regression review YZ Phone and story continuity |
| feat/game-humanized-warga-editorial-rules-20261122 | `2332fd12143a037cb811bae2c1bf2bc8de86159c` | 14 | 34 | 12 | 0 | 22 | NPC_PRIVACY | Review editorial/private boundary; no downgrade |
| feat/merchant-assets-sluice-cutscene-20261122 | `b24c6320f7221ce0c5b67cd0b201b2e4ae75a517` | 25 | 16 | 3 | 0 | 13 | GAMEPLAY | Review commerce/cutscene; legacy shop atlases not approved for new use |
| feat/npc-248-private-bible-enrichment-20261122 | `22f74bb2fbc23376e0395a42e6a005029223b2b6` | 101 | 536 | 501 | 0 | 35 | NPC_PRIVACY | Compare roster and private boundary; no import of raw Bible or NPC activation |
| feat/pasirluyu-indoor-ux-layout-20261123 | `9c886b555f222f5c6b97ba8ae893b0c48387f21c` | 134 | 60 | 1 | 40 | 19 | WORLD | HD v3 pack and old interior layout; review overlaps with V6/V9 and V4 |
| feat/pasirluyu-world-v1-scale-20261123 | `f1ab930ef64535bfbfb67f8900a0e5cc871a1223` | 108 | 56 | 1 | 39 | 16 | WORLD | Old scale/layout; preserve current V4; do not restore packed art |
| feat/sluice-user-video-cinematic-standard-20261122 | `4fe4ac9feb8b0d812b8c355bd9d4e14f8c9770b5` | 135 | 39 | 15 | 0 | 24 | GAMEPLAY | Check current cinematic provenance and trigger/fallback |
| feat/upload-premium-raster-assets-20261025 | `bb26eef39d2408271b313fbdad2d7026475910a1` | 1 | 15 | 6 | 6 | 3 | FARM_EXCLUDED | Old farm branding and routes; preserve archive only |
| feat/widi-fishing-specialist-20261122 | `22ad153304a62aa8790043e3f1357ace0e694034` | 58 | 28 | 5 | 0 | 23 | GAMEPLAY | Check Widi identity, fishing role and current dialogue |
| feat/widi-portrait-remotion-memories-20261122 | `6014462c6ce8bf86c8877f4d27e62e492570fe5d` | 53 | 33 | 3 | 7 | 23 | CINEMATIC | Remotion source and legacy video; review rights, do not activate workflow |
| feat/yanzen-home-native-assets-20261124 | `7005a96f6656e622d2e912f673ed3e5b4d165780` | 174 | 73 | 1 | 52 | 20 | WORLD | Review old interior artwork/pack against current version |
| feat/yanzen-home-shed-kdm-redesign-20261124 | `b3728a4f7629101f15cea95bbfd2ab24ef2f51bb` | 10 | 15 | 11 | 0 | 4 | WORLD | 11 files exact; inspect 4 engine/UI differences and collision |
| feat/yanzen-home-walkability-20261123 | `d38ee4c89f9dd64b1585d287a3812b4d51034909` | 152 | 63 | 1 | 43 | 19 | WORLD | Historical walkability; compare latest collision tests |
| feat/yanzen-modular-housing-20261123 | `eb9bba2d34896588900a265f16a094fd3ffc6371` | 92 | 51 | 1 | 34 | 16 | WORLD | Older modular layout/HD pack; review current standard |
| feat/yanzen-shed-native-assets-20261124 | `bbea56fb7b35ba0e3a9df83e0052d614287c153c` | 188 | 81 | 1 | 60 | 20 | WORLD | Most extensive old interior branch; compare native artwork and provenance before reuse |
| feat/yz-atomic-character-frames-20261124 | `e826f4e3d2f4f708146ed9de9e49d391ce46d90d` | 16 | 205 | 0 | 197 | 8 | ASSET_P0 | 192 legacy-derived individual SVGs marked NEEDS_INDIVIDUAL_REDRAW; not acceptable shortcut for current atomic gate |
| feat/yz-life-phaser-migration-20261119 | `9c7fa4edb0809e953cb85d449d7130ee96f95c4d` | 1 | 9 | 0 | 9 | 0 | NPC_PRIVACY | Legacy imported story/NPC JSON; inspect rights and runtime-only mission rule before reuse |
| fix/additive-operations-preserve-existing | `8b6c43d7e29f6311f41ae6b2fd01a6f65c2f7ef2` | 1 | 13 | 0 | 13 | 0 | FARM_EXCLUDED | Farm operations boundary; do not reintroduce |
| fix/ayu-seed-trade-copy-and-postmerge-audit-20261123 | `c138435523ddf07f844704fe6ed22f15aca6f8bc` | 12 | 8 | 2 | 2 | 4 | GAMEPLAY | Recover trade invariants and audit current test compatibility |
| fix/dialogue-market-portrait-mobile-20261122 | `ee82d36581f9a330b943357f107b71a696599126` | 8 | 7 | 1 | 0 | 6 | GAMEPLAY | Mobile portrait/dialog regression review |
| fix/npc-canonical-private-roster-20261122 | `f5e241f6ab72d8c902dcbdc5ebd2a63cd41ea484` | 68 | 31 | 12 | 0 | 19 | NPC_PRIVACY | Compare canonical roster and new editor-only private API; no downgrade |
| fix/security-deployment-20261101 | `4196ed798d9346e869183a48193f935ca138d284` | 7 | 5 | 0 | 4 | 1 | FARM_EXCLUDED | Old farm migration/auth; no database migration or deployment |
| fix/vercel-hobby-game-playtest-20261122 | `d766fefb965dbc398a8c62ca5e4450794d3db9e7` | 6 | 5 | 0 | 0 | 5 | SECURITY_DEPLOY | Review current manual deployment and anonymous Tester/auth boundary; no old config restore |
| fix/viewport-contained-sluice-cutscene-20261122 | `ddc2d831c1a0399736de1c9bc9eef5d9c6299a08` | 147 | 40 | 17 | 0 | 23 | GAMEPLAY | Viewport, skip/fallback and mobile regression |
| fix/widi-portrait-quest-memory-hd-cinematic-20261122 | `9a409a6db23018d1c8e908f8fa72609a482e93fc` | 99 | 52 | 7 | 25 | 20 | CINEMATIC | HD cinematic parts/Remotion; inspect provenance and current asset, retain legacy archive |
| fix/yz-brand-mobile-20261026 | `82ae9dde29c0d92a3d452e09964b368eae6c4b69` | 19 | 14 | 7 | 2 | 5 | FARM_EXCLUDED | Mixed old farm branding and auth; no blanket restore, verify game branding separately |
| fix/yz-pasirluyu-road-seams-20261119 | `a28b517f64f560f2940dc5f60da3d37275868b35` | 8 | 8 | 0 | 2 | 6 | WORLD | Recover seam invariants as historical QA reference; validate current V4 contract |
| integrate/yz-farm-life-vercel-20261121 | `b8483c6b542f762286d8381d45b53b66546f7439` | 1 | 400 | 105 | 269 | 26 | SECURITY_DEPLOY | Old cloud adapter, legacy portraits; private/rights and auth review; no mass import |
| refactor/unified-farm-ui-20261025 | `f3909cdf5dd3ddbad8013949190dbc2247e07dc3` | 16 | 12 | 0 | 11 | 1 | FARM_EXCLUDED | Farm UI; out of scope |
| test/finance-reconciliation-guardrails | `d299282c4f83717730a65606ec719a5396c2b1c9` | 3 | 2 | 0 | 2 | 0 | FARM_EXCLUDED | Farm finance tests; out of scope |

## Priority

1. Recover and validate A01 candidate artifacts and production contracts, with specific attention to deterministic pilot and old 192-frame SVG migration. Neither implies runtime coverage or fidelity approval; old SVG manifest explicitly states legacy source and redraw requirement. No spritesheet cutting or automatic runtime admission.
2. Validate current asset catalog, private resident API, provenance, save and release gates. Review old deployment workflows only against current two-domain policy and internal HTTP Docker. Do not restore farm-specific migrations or workflows.
3. Review gameplay regressions by grouped domain, not 48 separate implementations. Restore only genuinely missing tests/features needed by current release. Historical road seam, trade and world visual contracts must be checked against latest behavior.
4. Retire refs only after reviewed disposition, archive verification, exact SHA, no live dependencies, and main ancestry or approved archival policy. The current cleanup script only retires main ancestors. It must not be used to delete unique heads. Do not start new map/character/cinematic experiments before Official. No full-release QA, visual or runtime approval claimed.

The original experience-first roadmap existed only on docs/chatgpt-codex-sync at fdf4927, not the current candidate; restore its applicable design intent in EXPERIENCE_FIRST_ROADMAP.md, without its obsolete multi-repo migration/PR instructions.
