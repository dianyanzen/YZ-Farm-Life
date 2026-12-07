# HD Replacement Release — Runtime Consolidation Checkpoint

Status: CANDIDATE / NOT ADMITTED. This checkpoint is subordinate to the Founder’s Master Work Order dated 6 December 2026. The target is “Golden HD Environment + Clean Legacy Interface + Modern Controls + Complete Legacy Gameplay,” beginning with PSL-02. The latest order supersedes the earlier assumption that no new gameplay scope or lab was required. Extend the existing engine and shared GameState; preserve Legacy mechanics and saves; use the Vercel Tester for review; keep Official blocked until parity, save compatibility, visual approval and release gates pass. Produce individual assets with provenance.

## Exact source comparison (6 December 2026)

| Ref | SHA | Difference against main |
|---|---|---|
| main | b4b14db8ca8402e4fcaecb964b1eb29c3b3793f3 | Unreleased source baseline, not verified live deployment |
| PR 21 | 58bedffcd39310c1bd978212b02d30f013ce3615 | 173 ahead, 15 behind; 716 differing blob paths |
| PR 22 | 0ed1e8973b4133b9cd0f3bfebbe3d4ae69394c7f | 8 ahead, 0 behind; three paths |
| PR 23 (audit baseline) | d61c3e25ba57e1559b288c95e1c74da4613b5d86 | 4 ahead, 0 behind; four tooling paths |
| Current PR 23 head | d96690dbdc02677c57697affa90f3852b5162089 | 31 ahead, 0 behind; open draft; 28 changed paths |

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

No row is marked VERIFIED for the integrated HD production scene. The canonical Legacy unit/model suite and static project checks are evidence for the current codebase; they do not prove HD runtime parity. See the source-pinned QA result below. Issue 10 governs release and rollback; do not deploy Official Vercel until mandatory gates pass.

## Source-pinned QA result (6 December 2026)

The current PR head at QA time was `d96690dbdc02677c57697affa90f3852b5162089`. The stable Tester deployment remains the separately pinned review bundle at `dpl_DVZMWrRKcEGU9Sb3ncR4JSL3z8pZ`; it is not a full deployment of this PR head.

**Passed:** `typecheck`; offline security tests; regenerated asset database and category checks (3,721 media); the canonical `test:game` sequence, including farming, save, fishing and NPC model checks; terrain navigation (72 shared camera/pointer checks and 48 stable farm slots); asset preservation; public fictional character catalog (248 entries); and ESLint. These verify source-level behavior and static invariants, not HD runtime parity.

**Blocked or not verified:**

- `qa:check` stops at its first browser UI suite: the bundled Chromium cannot start in the Vercel build image because `libnspr4.so` is missing. Attempting Playwright dependency installation also stops because `apt-get` is unavailable. Later browser suites, including Game Asset Studio, therefore remain unverified in that environment.
- `assets:atomic:strict` returns `NOT_CONFIRMED` with 10 legacy pattern usages across the atlas review page, dialogue expression sheet, packed texture loaders and frame selection. This is a real audit blocker; findings need individual review and must not be suppressed by weakening the gate.
- `assets:motion:strict` returns `visualQA: NOT VERIFIED` and `staticPass: false`.
- `assets:fidelity:strict` reports 14 candidate assets as `FIDELITY_UNVERIFIED`, including A01 motion frames. Founder visual approval is still required.
- Next.js production compilation completed, but Vercel rejected deployment packaging for the Tester project under its 12-serverless-function Hobby limit. The source has 15 app route entry points; the existing route-pruning script is explicitly scoped to the separate `yanzen-e-farmer-staging` project and was not applied to Tester. No runtime page was available for an anonymous source-build smoke test. Physical-device checks, Server 7 verification, a frame-rate benchmark, save compatibility against the live deployment and complete HD integration remain outstanding.

The QA-only Vercel previews contained an inert page and had no game payload; the stable Tester alias still points to the playable review bundle. No Official deployment, Docker release, Supabase access, save migration or player data change was made. `officialRelease` remains `NOT_GRANTED`.

## Next action

Use the stable Tester game and artwork gallery for Founder visual review. Resolve scene scale, ground anchors and environmental balance before granting visual approval. Then continue the existing FieldEngine/GameState projection work, complete PSL-02’s independent gameplay scope and update the parity matrix from tested runtime evidence. Run the browser suites in an environment that provides Chromium’s Linux dependencies before treating `qa:check` as passed. Define a Tester-specific anonymous route build within the 12-function plan limit, with no production credentials, before publishing a full-source runtime candidate.


## PSL-02 path audit follow-up — 6 December 2026

The owner identified that the home footpath did not provide a deliberate, continuous frontage route past the tool shed to the riverside road. The previous spatial audit checked collisions and general reachability, but did not assert this required destination-to-destination route. On the existing PR #23 branch, the candidate path now leaves the south home door at (3,4), joins at (9,6), passes the shed access/frontage at (11,4), rounds the shed east edge at (13,4), and reaches the southern road at (12,20). Locked road, water, bridge, building and save coordinates were not moved.

**Verified from candidate source:** all inline JavaScript parses; the exact lab `livingPathCheck()` was executed with the candidate map's collision/farm geometry and returned 79 segment samples with no failure. The candidate core self-test returned 69 checks. Its spatial audit still reports 19 clear footprints, zero footprint overlaps, 48/48 reachable farm tiles, 13 accessible targets, and 814 reachable tiles. The required route tiles are walkable and outside farm beds. These are deterministic source-level results, not browser or visual approval.

**Still outstanding:** native Playwright desktop/mobile smoke has not run in this environment; no Vercel deployment exists for commit `2a4430364fd47a145f4057c23292b1f06836398e`; actual device screenshot review, visual scale/anchor QA, and visual approval remain pending. The stable Tester alias was not changed. Do not treat the route correction as completion of full PSL-02 visual placement/scale approval.
