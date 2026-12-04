# YZ Farm Life development documentation

Start with [AGENTS.md](../../AGENTS.md) and the [deployment policy](../DEPLOYMENT_POLICY.md). The standalone game repository dates from 26 November 2026; the primary integration PR #19 merged on 3 December. Main is an unreleased source candidate, with release remediation tracked in Issue #10.

| Domain | Primary references |
|---|---|
| Editorial standards | [Documentation standard](DOCUMENTATION_STANDARD.md), [AI Game Studio](AI_GAME_STUDIO.md) |
| Individual assets and scale | [Atomic assets](ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md), [World scale](WORLD_SCALE_AND_PROPORTION_STANDARD.md), [Yanzen animation audit](YANZEN_ANIMATION_SCALE_AUDIT_20261124.md) |
| Visual design and curation | [Art direction](ART_DIRECTION.md), [Visual identity](YZ_VISUAL_IDENTITY_BIBLE.md), [Retention](ASSET_REDESIGN_LIFECYCLE.md), [Historical visual audit](ASSET_VISUAL_AUDIT_20261123.md), [Asset library](ASSET_LIBRARY_MASTER.md) |
| A01 character production | [V3.1 Meshy handoff](A01_V3_1_MESHY_HANDOFF_20261204.md) |
| Merchants and portraits | [Merchant standard](SUNDANESE_COZY_MERCHANT_STANDARD.md), [Active NPC portraits](ACTIVE_NPC_PORTRAIT_STANDARD.md) |
| Narrative and UI | [Writing guide](GAME_TEXT_STYLE_GUIDE.md), [Humanizer pipeline](HUMANIZER_DIALOGUE_PIPELINE.md), [Player/developer boundary](PLAYER_DEVELOPER_CONTENT_BOUNDARY.md), [Story system](STORY_SYSTEM.md) |
| NPCs and Warga | [NPC publication](NPC_PUBLICATION_POLICY.md), [Warga and Kronik](YZ_PHONE_WARGA_KRONIK.md), canonical JSON and character wiki |
| Quests and cutscenes | [Quest assets](QUEST_ASSETS_ACTIONS_PASIRLUYU.md), [Cutscene concepts](NPC_QUEST_CUTSCENE_CONCEPT.md), [Production](CUTSCENE_PRODUCTION_STANDARD.md) |
| Migration and cleanup | [Migration](STANDALONE_GAME_MIGRATION_20261126.md), [Cleanup](REPOSITORY_CLEANUP_20261127.md), [Web boundary](WEB_INTEGRATION_BOUNDARY.md) |

Use the relevant skill and domain contract rather than scanning every file for every task. Use Node 24, `npm ci`, `npm run qa:check` or `npm run qa:release`. Fixture tests do not prove live login/save.

## Source hierarchy

Runtime behavior is established by code and tests. The 248 canonical identities come from the roster; Character Bible JSON is the source for individual profiles and the wiki is derived. Legacy cast data applies only to approved active story links. Kronik records saved events. Catalog inclusion does not establish playable NPCs, quests or locations.

Historical GDDs, maps, blueprints, references, tool notes, audits and migration reports provide context. Older 16 px, atlas/cutting/shared-asset, agricultural monorepo, routine preview and version instructions are superseded. Preserve historical evidence and existing assets until dependency review. English developer documentation must not alter Indonesian narrative or player-facing text.
