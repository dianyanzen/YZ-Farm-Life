# HD Replacement Release — Runtime Consolidation Checkpoint

Status: CANDIDATE / NOT ADMITTED. Owner direction: replace the running legacy game with a feature-equivalent HD game on the existing official domain. Quality first, tool agnostic; select ImageGen, deterministic CPU production, existing assets or hybrid processing based on verified results. Preserve individual ownership, source provenance, approved portraits and mandatory release gates. No new gameplay scope, engine or lab is required for this milestone.

## Exact source comparison (6 December 2026)

| Ref | SHA | Difference against main |
|---|---|---|
| main | b4b14db8ca8402e4fcaecb964b1eb29c3b3793f3 | Unreleased source baseline, not verified live deployment |
| PR 21 | 58bedffcd39310c1bd978212b02d30f013ce3615 | 173 ahead, 15 behind; 716 differing blob paths |
| PR 22 | 0ed1e8973b4133b9cd0f3bfebbe3d4ae69394c7f | 8 ahead, 0 behind; three paths |
| PR 23 (audit baseline) | d61c3e25ba57e1559b288c95e1c74da4613b5d86 | 4 ahead, 0 behind; four tooling paths |

Full non-truncated Git trees compared by path and blob ID. PR 21 and PR 22 differ from main at a shared path, experiments/pasirluyu-hd-vertical-slice/world-v2.html; no blind merge. PR 21 is actively changing during asset production. Its compare endpoint returns only 300 paths, so use tree comparisons rather than treating that cap as a complete diff. No source file removals or branch retirement authorized.

## Runtime integration route

Retain the canonical GameClient, GameState, FieldEngine, authenticated entry, persistence and existing renderers. PR 21 has shared authenticated GameEntry, retains the model's exported declarations inspected at the pinned revision, and retains the package script names/values. These are source observations, not functional tests. PR 22 changes an experimental world and package script, not the official gameplay runtime. Both main and PR 21 retain WORLD 32 x 16, tile 20. HD lab uses 48 x 24, tile 40, body reference 58; it locks the boundary and does not establish working production portals.

Avoid global WORLD replacement. Introduce reviewed scene-specific projection and bindings, keep canonical v1 coordinates until the end-to-end adapter and compatibility gate are established. The new reversible farm projection is a candidate row-major mapping: legacy rectangle [3,8,8,6] to HD rectangles [2,8,8,3], [2,12,6,4], in declared rectangle order. It preserves plot state and does not mutate inputs. No production save version, data or player position changes. Review assignment visually before admission; no automatic relocation of player, portal, quest props, NPC or other scene objects.

## Feature parity acceptance matrix

| Feature | Existing canonical consumer or test | Replacement gate |
|---|---|---|
| Entry, roster, save | src/app/game/page.tsx; tests/game-save.mjs; tests/game-save-api-guards.mjs | Existing accounts and 248 identities; save roundtrip and isolation |
| World, four scenes, portals | src/lib/game/model.ts; tests/game-bandung-world.mjs; tests/game-terrain-navigation.mjs | Preserve six directed portal routes, locked future exits and traversability; HD scene transition not implemented |
| Farm, irrigation | model.ts; tests/game-starter-irrigation.mjs; tests/game-stage1.mjs | 48 stable plot identities, growth, harvest and water state; projection proof only |
| Home and shed | yanzen-room-layout.json; tests/game-starter-room-ui.mjs | Entry/exit, bed, tool access in both renderers |
| Fishing | fishing-session.ts; tests/game-fishing-v2.mjs; tests/game-fishing-anchored.mjs | Existing species, inventory and catch mechanics |
| Trade, food, poultry | model.ts; tests/game-life.mjs; tests/game-merchant-ownership.mjs | Preserve existing interaction and economy behavior |
| Story, social, quests, cutscene | personal-quests.ts; tests/game-followup-quests.mjs; tests/game-cutscene-fallback.mjs | Preserve story flags, progression and rewards |
| Phone and roster | phone-story.ts; tests/game-phone-story.mjs; tests/game-canonical-roster-assets.mjs | Preserve content and access; NPC art workstream separate |
| Render and input | FieldEngine; tests/game-phaser-prototype.mjs; tests/game-chapter1-ui.mjs; tests/game-life-ui.mjs | Desktop/mobile parity, visual scale, collision, no regression |
| Atomic art and motion | npm run qa:release | All mandatory gates, visual approvals, exact final SHA |

All rows remain NOT RUN for the integrated HD release. Existing tests are reused; no substitute gate. Native Node tests, browser, Server 7 and official live baseline not verified in this checkpoint. Issue 10 governs release and rollback; do not deploy official Vercel until mandatory gates pass.

## Evidence and next action

Pure JS executed against the exact farm declarations from main and PR 22: 10/10 checks passed (source geometry, bijection, 48-plot roundtrip, endpoints, duplicate, invalid coordinates, overlap and count rejection). New code lives under scripts/migration and does not affect the runtime. Run node --test scripts/migration/psl02-farm-projection.test.mjs in a clean local checkout. Next implement and verify an adapter at the FieldEngine/render boundary with stable coordinate identity and explicit interaction reverse mapping, followed by per-scene portal/position mapping. Reconcile the moving PR 21 snapshot before integration. No new assets, NPC work, data changes, merges or deployments in this checkpoint.
