# Legacy and HD audit checkpoint | 13 December 2026

Clean start on codex/local-supabase-qa-20261212 at 5ab3b4c22a1cbdde451d017b4537f13d0a12498d. Working branch audit/legacy-hd-20261213. Static review only. NPCs excluded. Usage unavailable.

1. Inventory complete. Read AGENTS.md, docs/game-dev/DOCUMENTATION_STANDARD.md and Humanizer guidance. src/app/game/page.tsx:5,20 selects the Phaser game-client.tsx. Under experiments/pasirluyu-hd-vertical-slice/tester-lab/ the README.md describes the pilot and lab/index.html:25-26 selects lab/psl02/index.html for play. Next compare handlers and state.
2. Comparison complete. Inspected src/lib/game/{model.ts,farm-rules.cjs,tap-navigation.ts,phaser-world.ts}, src/app/game/game-client.tsx and lab/psl02/index.html under the package above. Crop rules align. Projection, movement and rest differ. No equivalent XP, clock or warehouse path found in the pilot. Next rank gameplay impact.
3. Impact ranking complete using the same files. P1 covers repeat play, progression and access. Top concerns are seed renewal, time, XP, travel and tool management. P2 covers interaction and usability risks. Next record row-level evidence and handoff.
4. Report complete in docs/audit/LEGACY_HD_AUDIT.md. The evidence key maps all source files to line ranges. Remote migration tip be3b819 differs from the audited source. No tests, builds, deployment or implementation. Stop here. On resume read this checkpoint and Git status only. If a new revision is requested, review its relevant delta without repeating completed stages.

## Implementation follow-up | 13 December 2026

Branch fix/hd-parity-20261213 starts at be3b819. The original static report stays on audit/legacy-hd-20261213 at e121a59. Its pilot findings do not describe the integrated game. In src/app/game/game-client.tsx, handleHdAction uses applyFarmTool and irrigateGarden, handleHdSnapshot uses advanceOutdoorSteps, and the shed uses interactDoor. walkToNeighbour now hands off to the visible classic map after finding a route. Kebunku links to Jelajah at two or fewer seeds.

npm run test:game:hd-ui passed with synthetic saves. tests/game-chapter1-ui.mjs checks the desktop hoe delta (+3 minutes, +5 XP, +1 action) and zero-seed travel from the HD field through Gang to Pasar in two selections. Mobile baseline ran, mobile route and actual seed purchase remain unverified. No deployment. Next review mobile route and return, warehouse transfers and sluice parity. Preserve market rules and the independent HD position.

## Return to HD | 13 December 2026

On fix/hd-parity-20261213 after a2063e2, game-client.tsx records automatic map handoff in resumeHd. The portal crossing restores HD preference outside the field. Manual map toggles clear the pending preference. No save schema or NPC changes.

tests/game-chapter1-ui.mjs verifyMarketTrip covers desktop and touch at 390 by 844. A continuous field to gang to pasar round trip checks HD readiness, saved position, seeds and coins. A separate open-counter fixture checks five seeds for 40 coins. Focused FARM_GAME_UI_HD_TRAVEL_ONLY=1 npm run test:game:hd-ui and TypeScript noEmit passed. The first combined run timed out on mobile Gang to Pasar with another game open. Sequential journeys passed npm run test:game:hd-ui with the same 15-second limit. Concurrent rendering performance remains unverified. No deployment. Next review interrupted travel, manual Classic preference, warehouse transfers and the separate sluice.

## 14 December 2026 | Integrated Docker batch

Continue on integration/finish-psl02-20261213. See [current progress](../3d/PROJECT_PROGRESS.md) for the evidence and remaining checks. Lab b6fa6b61, Docker 1ac89fd7, tests 50e707ba. Local QA directories finish-1ac89fd7 and finish-1ac89fd7-interiors contain the passing results. Preserve the earlier failed sleep observation. Do not rerun completed checks without a relevant change.

Field follow-up on the same Docker revision passed natural fishing, 48/48 clickable hoe targets and reload. Evidence stays in finish-1ac89fd7-field. Review A01 contact and repeated placements next. Owner visual review remains pending.

## 14 December 2026 | Existing NPC scope reopened by owner

integration/finish-psl02-20261213 at Docker package 29337810. See docs/3d/PROJECT_PROGRESS.md, PSL-02 actor integration for inventory and verified test modes. Keep the original audit intact. Continue with resident prompts and remaining A01 coverage. No new NPCs or regions.

## Release acceleration | 14 December 2026

integration/finish-psl02-20261213, Docker 14ebcab1, metadata a6c1e1f5. Context, activities and two nights passed. See PROJECT_PROGRESS.md for exact evidence and strict failures. Continue with motion sources, packed fallbacks and NPC quests. No release approval.

## Collision and quest checkpoint | 14 December 2026

integration/finish-psl02-20261213, Docker a4258d51. Walk, quest, local isolation and NPC export reproduction passed. See docs/3d/PROJECT_PROGRESS.md for exact evidence, fixture limits and blocked A01 groups. Resume with fixed-scale A01 source repairs.

## HD-only override | 14 December 2026

Owner retired all player-facing Classic gameplay. Docker 3030 now serves 957731a7. Tests 90a630dc. See PROJECT_PROGRESS.md for remaining HD location work. No classic fallback, switch or player handoff.

## Interior QA | 14 December 2026

integration/finish-psl02-20261213 at edf50972 supersedes the 3030 runtime above. Authenticated HD home and shed movement, actions, lighting and save checks passed. See docs/3d/PROJECT_PROGRESS.md for comparison evidence and pending visual review. Resume with asset admission. No production deployment.
