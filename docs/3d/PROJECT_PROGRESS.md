# PSL-02 Project Lab → Runtime Progress

## Vercel authorization reconciliation | 15 December 2026

The owner's 15 December Final Integration Work Order authorizes manual Tester and Official deployments after each target's mandatory gates pass. This supersedes the temporary 13 December freeze recorded in the historical checkpoints below. It does not authorize Git auto-deployment or waive release, asset-rights, security or visual-approval gates. `docs/DEPLOYMENT_POLICY.md` is the current policy. No Vercel deployment has been made for this candidate.

## Ryan sluice integration checkpoint | 15 December 2026

Working branch `codex/hd-sluice-quest-20261215` is based on PR #41 head `6ba9f7a54b67712cb9521662a360b78ed12b3dca`. Node 24.22.1 reproduces the unmodified failure in `node tests/game-dialogue-market-presentation.mjs` at line 40.

- Source inspection confirms `/game` mounts the HD scene only for `location === "field"`. `HdRuntimeAction` has a garden `irrigate` action and no river `sluice` action. The shared model knows the gate interaction at `sungai` coordinates but has no gate mutation or HD scene transition.
- The local Project Lab contains PSL-02 only. Its WAT-13 gate is recorded as a candidate with no water path, no runtime integration, no validated scale and owner approval pending. It is not suitable evidence for placing Sungai's gate.
- `YZ_SERVER7_ORIGIN` is not configured in this environment. No matching Project Lab or Asset Worker repository was returned by the connected GitHub search.
- **BLOCKED:** Implementing and verifying the actual HD river gate requires the canonical Sungai scene/layout from Project Lab or the authorized Server 7 source. Do not substitute the separate garden faucet or alter the failed assertion. Once that source is available, integrate the scene, add the gated quest action and first-play cutscene with save-safe replay, then rerun the targeted quest/build tests and authenticated Docker route.

No gameplay or asset files were changed in this checkpoint.

## Walkable HD interiors | 14 December 2026

Authenticated Docker QA on integration/finish-psl02-20261213 compared 2ae29774 with edf50972b8f04da4ea348d04f083bedef05e9c74. The latter runs on loopback 3035 and 3030. Retain 957731a7 as HD-only rollback.

- Home and shed use shared room coordinates, furniture footprints, adjacent actions and saved positions. The window, bed, storage, writing area, tools, supplies and door paths now follow the room standard in WORLD_SCALE_AND_PROPORTION_STANDARD.md. Transparent PNG margins no longer intercept floor taps.
- PASS game-hd-room-layout.mjs across 350 routes and 144 saved positions. PASS game-hd-docker.mjs on 3035 for room-review, room-light and interiors. Checks cover three viewport sizes, movement, collisions, camera fit, layer order, evening occlusion, inspection, storage, sleep, exits and reload. PASS hd-only on 3030 including manifest failure and retry with save retained.
- Local QA stores eight before/after pairs and the furniture review in HD-room-review-edf50972.html. Offline Chromium decoded all pairs. Keep authenticated screenshots local.
- Pending owner visual review and production asset admission. Walkable rooms remain Docker QA candidates. Keep Vercel frozen and apply the same access and depth checks to subsequent HD locations.


## HD-only handoff | 14 December 2026

Runtime 957731a7ccbfbab165cbbc8d9a33abe2b4a60a34, tests 90a630dc. The old port 3030 container is stopped. Port 3030 now runs the same isolated HD-only image as 3031. Never present prior builds as playable handoffs. No Vercel action.

- PASS authenticated game-hd-docker.mjs hd-only on 3030 and 3031. Both retired URLs redirect. No classic field canvas, textures or map switch. Forced invalid manifest displayed retry. The retry loaded 80 frames with unchanged day, minutes, money, plots and bonds. The original failure trigger on the owner's browser is unknown.
- PASS days and interiors modes on 3031. Doors now open sleep and warehouse controls in HD. The old walkable interiors and non-HD routes are unavailable. An older save outside the field offers explicit return to the HD farm. No automatic reset. Next provide HD-only location replacements and migrate remaining Classic-dependent regression scenarios.
- Historical source, shared mechanics and artwork remain for preservation. Prior release blockers remain open.

## Collision, quest and isolation checkpoint | 14 December 2026

Branch integration/finish-psl02-20261213. Docker QA a4258d512cf649467bc7ddcc1fc638f5514cb5a4 on loopback 3030, collision source 0eaf2e7f. Keep 3028 and 3029 for rollback.

- PASS tests/game-hd-resident-collision.mjs and tests/game-hd-docker.mjs walk. Actors reserve moving paths, wait for occupied destinations, retry, detour and finish active steps before retargeting. Tap routes recheck segments. Inggit moved at 14:48 and recovered from an occupied spawn in authenticated HD.
- PASS Docker quest mode. The first expectation missed the automatic main order. The corrected run verified four cucumbers for 160, Widi contact, two additional cucumbers for Inggit, then 110 and 45 bond points once after reload. Positions, stock and next day used fixtures. Evidence in ../qa/finish-a4258d51-{walk,quest}/result.json.
- PASS isolation mode on 14ebcab1890fbe3fe651ad8c1d953acc083e7921 port 3029. Two local synthetic sessions verified denial of foreign reads, inserts and updates, unchanged revisions and separate balances after reload. Evidence in ../worktrees/qa/finish-14ebcab1-isolation/result.json. Production policies untested.
- PASS stage-npc-motion-candidates.mjs --from-catalog then audit-npc-motion-candidates.mjs under scripts/game-assets. All 60 individual QA exports match their pins. No production approval. Stored A01 audit FAIL 25/84 (3 basic, 13 run, 9 weight). All 24 stored walk candidates passed technical checks.
- Pinned original SHA-256 for all 21 fidelity entries at f83492bd. Offline ../qa/owner-review-5fd86368.html verified 21 complete references against candidate/runtime pairs in Chromium. Decisions remain pending.
- Continue with the 25 blocked A01 sources at fixed scale, NPC visual review, individual portrait and crop replacements and remaining resident activities. No change to the baseline 10 atomic findings, 132 missing production pairs, 21 pending reviews, 129 placement gaps or 10 repair entries (nine repeated owners plus sparrow). Final main, release gates and Vercel remain pending.

## Release acceleration | 14 December 2026

Branch integration/finish-psl02-20261213. Docker QA 14ebcab1890fbe3fe651ad8c1d953acc083e7921 on loopback 3029. Source 4624cb16 and 59f78ce6. Reuse local ../qa/finish-14ebcab1-{context,activities,days}/result.json.

- PASS node tests/game-hd-docker.mjs 3029 <Docker SHA> with modes context, activities and days. Synthetic authenticated saves. The HUD and mobile button follow the facing target. Shift down/up, hoe to plant prompt, two eggs, take animation, Nani +12 after reload and mobile Inggit dialogue passed. Canvas drew multiple hoe, seed, water, faucet, harvest and fishing frames. Day 4 to 6 covered two home visits, rain to clear, growth, one egg and reload. The first test confused save watered with HD wet. The corrected test verifies both.
- PASS gait mode on previous Docker 29337810. Observed 64 distinct walk/run images across four directions. Portrait run used Lari and keyboard directions. No visual approval implied.
- PASS a6c1e1f5 metadata generator and --check, 251 masters, 43 derivatives. Placement still pending for 129 entries, 10 need repair. npm audit --omit=dev returned zero vulnerabilities.
- FAIL strict asset checks on 4624cb16. Atomic reported 10 findings in atlas, dialogue-panel, draw-world and phaser-world. Motion lacks 132 of 144 required source/runtime pairs, including 72 A01 and 60 NPC slots. Fidelity has 21 pending reviews. Existing HD QA frames do not qualify automatically.
- Next verify owner-specific motion sources against motion-frame-contract.mjs, resolve packed fallbacks without losing expressions, and test remaining NPC quests, traffic and travel. Visual acceptance is outstanding. Keep 3028 for rollback. No final main, release run, production artifact or Vercel action. Official remains frozen.

## PSL-02 actor integration | 14 December 2026

Docker QA only. Source 6583954f, package 29337810f679bbd7cba19c4c704e130a46cbd0e0 on integration/finish-psl02-20261213. The owner expanded the scope to existing field residents. No roster changes or new artwork.

- Inventory before integration. The Lab has 80 individual A01 locomotion PNGs. Legacy has 127 activity PNGs and 12 base frames. The A01 QA exporter verified 185 body frames and 12 item states. All 60 NPC motion sources matched game-assets/catalog/npc-motion-candidates.json. A04 stays in the market. C08 keeps the existing counter layer. No draft Bible linkage.
- Docker opt-in YZ_HD_MOTION_QA=1 stages 158 individual files through scripts/game-assets/stage-hd-motion-qa.mjs. The shared schedule drives A03, C01, C07 and C08 through src/lib/game/hd-residents.ts. Candidate motion has no release approval.
- PASS node tests/game-hd-schedules.mjs and node tests/game-hd-docker.mjs 3028 <package SHA> with modes motion and walk. All 961 minutes, 34 landings, route transitions, asset digests, hoe/save, gait progress, Inggit purchase and eating, portrait touch dialogue after closing and 14:47 to 14:48 movement frames 0 and 2 passed. Local evidence in ../qa/finish-29337810-motion and ../qa/finish-29337810-walk. Asset matrix --check passed.
- Next fix generic action hints when facing residents. Verify all A01 directions, running and remaining activities, moving actor collisions, other residents and quest/relationship persistence. Visual consistency, full regression and release remain open.

## Docker checkpoint | 14 December 2026

Branch `integration/finish-psl02-20261213` uses the Project Lab for visuals and the shared game model for state. The authenticated Docker QA build runs revision `1ac89fd7ed2815e86467657668fbcd4e875d4cca`, image `sha256:b8ec85f555429983b1f9f069fcf2a8b7b5a87c4f4ee056b675b2660041571bb8`. Its 526-file package cites Lab source `b6fa6b61f03afab5d3906f139ffd22c074552d70`. The served file on disk matches the [matrix](ASSET_INTEGRATION_MATRIX.json) digest `d87480abbf2081ad15335f0d3f86bcaf0da5950e6ee908570306c0887072bfeb`. Later test and checkpoint commits do not change the image.

- Local Docker /game with synthetic Supabase accounts passed anonymous denial, signup, HD movement, save reload, YZ Phone guide and three viewport checks (1366?900, 390?844, 844?390). No console or page errors in the passing run. A separate field fixture for each activity covered hoe, planting, watering, XP, irrigation, harvest, wet nursery inspection, rod cost and cancellation. A subsequent Docker run landed a fish on the first cast using unmodified randomness.
- At 844?390 the world grew from 97 to 208 px high. The old hidden Lab button attempted autofocus in the sandbox. The package builder now removes that attribute. Local screenshot SHA-256 values for landscape before and after are `8f88bda51e23d22d0aa1ed5c37b228f511018d970af8b0d92fbdf0caa1e18447` and `d15bd0cfdf99ca2794c12d1b48d741538ea2f72f9216fe3a9eef0ca8bb0c331e`. Raw captures stay local.
- The Lab passed 79 checks, including 48 plot actions and 13 targets. The 30-tile trail now uses the existing footpath surface. Two overlapping scenery anchors moved. In a separate authenticated run, Playwright clicked all 48 plots in alternating row order. Each click checked the individual canonical tilled coordinate and count in Supabase. All 48 plots and the fish survived reload. The field fixture changed the starting position between casting and farming.
- Of 251 master records, 65 have bindings and 64 are eligible to draw. The ledger records 55 QA candidates, 10 repairs, 129 metadata gaps, 29 interiors, 24 future items and four alternatives. Nine repeated scenery owners need independent artwork. The 80 A01 frames passed file checks. Running back shows up to 5.43 world pixels between alpha bottom and pivot. Motion, identity and owner approval remain open.
- PR #21 has 578 commits outside the integration branch at review. Production masters match by bytes including the relocated FX-02 file. No broad merge. #33 supplied the cardinal art direction, #35 the status ledger, and #37 the phone contract, state hints and eight regression cases alongside the newer controls. All remain separate PRs. #34 retains the V3.1 banana candidate for comparison. #36 and #38 remain optional experiments.
- Fetched 118 remote heads. The current integration checkout can read historical tree `ba2e083c053a066dcfc6f0e9cf48b07018869ea2`. A first fsck reported four other missing trees. Each resolved on direct lookup, a full fsck then exited zero and all-ref traversal found zero missing objects. This says nothing about detached older repositories. No refs were retired.
- Twelve offline security tests, save compatibility and fishing regression passed. Docker build emitted six Turbopack tracing warnings. Vercel stays frozen. No release or visual approval.


- Test revision `50e707ba581052792a84427a41a752be78c8eff8` covers interior entry from HD and return to HD. Docker passed rod retrieval, capacity enforcement, paid upgrade, tool storage, sleep, growth and morning reload. The initial sleep check read a prior save. The test now matches the day-two PUT and verifies a fresh GET. Desktop and touch fixtures passed separately. The rooms use existing shared interiors.
- The field reload screenshot SHA-256 is `cc6c32acf58a54d94523d70c28e28330af9342c45b211fced561f6ed0a3a257e`. Next review A01 foot contact and duplicate scenery, then verify an uninterrupted day and weather transition. Keep the prior Docker image for rollback.

## Historical baseline from 12 December
Status: **CANONICAL HD SCENE SERVED BY PRIMARY LOCAL DOCKER TESTER; FULL LEGACY REPLACEMENT NOT READY**.

## Current canonical source

- Project Lab is the canonical development source. Docker receives a reproducible package built from committed `lab/psl02` files.
- Recovered map baseline: branch `codex/psl02-living-map-20261208`, commit `f59f46d557fb27d506d301502e93532d0efcfe52`.
- Current integrated Lab source: commit `6d4291b14687987e35cf891fc5caecc6292b407e`; tree SHA `88a6771bd4bbfaf95747d7b0a9974654e1629cbf`.
- Scene `psl02-hd-living-map`; revision `psl02-living-map-f59f46d5-integrated-6d4291b1`.
- Main Tester: `http://127.0.0.1:3013/lab/psl02/`.

## P0 runtime-target correction — 2026-12-12

The previous port-3013 service mounted `YZ-V4-Docker-Package-20261212` and ran the Legacy Phaser 32 × 16 × 20 map. Its source identity was `3af43f5a0b3057d4c5ff2fe31ea47ea56635bb96`, dirty, with no HD scene identity. That diagnosis and the desktop/mobile before captures are recorded in `docs/game-dev/PSL02_DOCKER_RUNTIME_TARGET_20261212.md`.

`compose.asset-factory-v4.yml` now pins the runtime image and mounts the package generated from the Project Lab source read-only. The same primary port 3013 now redirects to the HD scene and reports scene ID `psl02-hd-living-map`. The duplicate temporary port-3014 container was stopped. The previous progress entry that identified port 3013 as HD based on the older `c6a6f81...` package is superseded.

## Current scene and integration proof

- 48 × 24 logical cells; build identity contract `core.T=40`, world 1920 × 960. The current renderer projects using 20 internal units per cell; final displayed scale against the character still needs visual review.
- 48 farm plots, all 48 reachable; 35 footprints clear; no overlaps; 13 targets; 797 reachable cells; 78 Project Lab self-tests.
- River collision blocks traversal, bridge approach is walkable and map boundary is blocked.
- Scoped gameplay check: hoe and plant tile `[9,8]`; seed count 12 → 11. WAT-14 at `[11,12]` opens and closes irrigation.
- Current HD candidates: Banana Tree V3.1 at `[43,4]`, FRM-09 nursery at `[7,6]`, and WAT-14 open/closed states at `[11,12]`. Existing Banana Tree BLEND, GLB and eight directional renders are preserved.
- Browser check on the primary Docker port passed on desktop and mobile: no browser errors, failed requests, off-origin requests or horizontal overflow.
- `productionReplacement=false`; owner art approval remains pending.
- The existing PSL-02 loader batch contains 51 HD candidate images and 9 HD surface materials; the primary Docker run loaded and SHA-checked all 60. This records technical availability, not 60 approved Legacy replacements.

## Known limits and blockers

- The PSL-02 scene shares crop rules and farm projection from the Legacy codebase, but it owns its HD layout, scale, placements and collision. Full Legacy save, inventory, economy, NPC, authentication and interaction parity has not been proven.
- Automated map and runtime checks do not constitute artistic approval. Player-relative scale, visual continuity, and overall Legacy identity still need owner review.
- 248 intake candidates remain to be reconciled against function and spatial contracts. Existing mapped assets should be reused when the role fits; no bulk Legacy replacement is authorized by this technical pass.
- Production replacement count remains zero. No Vercel endpoint was changed.

## Evidence

- Primary comparison report: `docs/game-dev/evidence/psl02-docker-target-20261212/runtime-target-validation.json`.
- Post-switch port-3013 report: `docs/game-dev/evidence/psl02-docker-target-20261212/runtime-primary-tester-validation.json`.
- Build identity, Lab scene manifest, integration manifest, Docker inspection and screenshot SHA-256 manifest are in the same evidence directory.

## Next work

1. Review the candidate placements and player-relative scale in the corrected primary Tester.
2. Continue the next existing HD asset family in Project Lab using exact function, ground anchor, collision and depth contracts; rebuild the same Docker Tester.
3. Re-run desktop/mobile gameplay and visual checks for each batch, update `ASSET_INTEGRATION_MATRIX.json`, and retain Legacy fallbacks.
4. Keep full Legacy mechanics/save compatibility and owner visual review as explicit gates before any Production promotion.

## Vercel readiness checkpoint | 15 December 2026

Branch `codex/hd-sluice-quest-20261215`; source commit `be4c47341466c476cde3bc463a7376a4fb4696ee`.

- PASS: clean `npm ci` on Node 24.22.1; `npm audit` reports zero vulnerabilities. npm blocked install scripts for `esbuild` and `unrs-resolver`; the tested lint, typecheck, game and asset-check commands still ran successfully.
- PASS: lint, typecheck, HD offline movement/interior checks, merchant ownership, follow-up quests, Supabase Auth proxy security, migration boundary, asset database/category indexes, asset preservation, studio checks and terrain navigation. Migration audit now allows only the exact Auth proxy route; its path, method, origin and body limits remain covered by `tests/supabase-auth-proxy.mjs`.
- FAIL: `npm run build` stops in `test:game` at `tests/game-dialogue-market-presentation.mjs:40`; the Next production build was not reached. The required Ryan sluice cutscene is not yet tied to A03 phase 2 in the HD client. The current HD outdoor renderer serves the farm field; an HD Sungai scene and its canonical layout are not present in this workspace. `YZ_SERVER7_ORIGIN` is unset, so Server 7 inspection is blocked.
- FAIL: strict atomic, motion and fidelity checks. Last recorded inventory remains 10 atomic findings, 132 missing production motion pairs and 21 unverified fidelity reviews; owner visual approval is still required. No asset was admitted or generated in this batch.
- NOT RUN: authenticated Docker `/game` login/save smoke. Docker currently has no `yz-finish-*` game candidate container. This branch is not the final-main release candidate.
- No Vercel endpoint or Legacy renderer was changed. The owner’s permanent HD-only requirement supersedes older historical notes in this file that mention retaining a Legacy rendering fallback. Preserve historical source and player data, but do not render Legacy or Classic.

Files changed: `package-lock.json`, `scripts/migration/audit-game-boundary.mjs`, `src/app/game/game-client.tsx`, `tests/game-followup-quests.mjs`, and `tests/game-hd-schedules.mjs`. Relevant verification also covered `tests/supabase-auth-proxy.mjs`, `tests/game-hd-docker.mjs`, `Dockerfile`, and `docs/DEPLOYMENT_POLICY.md`.

Next: obtain the canonical HD Sungai scene package through the approved Project Lab/Server 7 path, then implement and verify the sluice interaction and quest beat without restoring Legacy rendering. Resolve the strict asset and visual-approval gates; run full release and authenticated Docker checks on a final main SHA before any Vercel action.

## Docker packaging checkpoint | 15 December 2026

Branch `codex/hd-sluice-quest-20261215`; Docker QA source SHA `0eab888fba26b3d81bf350ef375db25b58c34831`; image `yz-farm-life:qa-0eab888f`.

- PASS: Next.js 16.4.6 standalone Docker QA build completed. Image size is 750,980,126 bytes, down from 3,283,955,756 bytes at the immediately preceding packaging candidate (77.1% smaller). The broad dynamic filesystem trace warnings are gone.
- PASS: the editor-only character Bible route trace contains all 72 authored profile JSON files. Documentation, experiments, asset candidates and masters are absent from the runtime image; no imported story directory is present in this checkout.
- PASS: loopback anonymous Docker smoke returned health 200, login 200, and unauthenticated `/game` 307 to `/login`. This verifies startup and the auth boundary only; authenticated gameplay and save are not covered.
- NOT RUN: authenticated Docker `/game` login/save, `npm run build`, and `npm run qa:release` on this SHA. The prior build checkpoint still records the Ryan/Sungai HD integration failure; strict atomic, motion, fidelity, security, save and visual release gates remain unresolved or unverified. `YZ_SERVER7_ORIGIN` is unset.
- Vercel remains frozen; no endpoint was changed. The tested image is a QA candidate, not a release artifact.

Next: obtain the canonical HD Sungai scene package through Project Lab/Server 7, finish the Ryan sluice beat in the HD runtime, then rerun the build and release gates on the final main SHA with synthetic authenticated Docker verification.

## Strict asset gate recheck | 15 December 2026

Branch `codex/hd-sluice-quest-20261215`; source state `4ffc73102fe4b76f995f4c2c83ef1cddbba56fee` (documentation-only changes followed the tested runtime SHA).

- FAIL: `npm run assets:atomic:strict` reports 10 static findings: 3 source-rectangle crops, 1 CSS sheet scale, 1 CSS sheet position, 3 packed texture loaders and 2 frame-selection sites. Findings are in `public/game/atlas/index.html`, `src/app/game/dialogue-panel.tsx`, `src/lib/game/draw-world.ts` and `src/lib/game/phaser-world.ts`. Consumer/dependency review is still needed before archiving any historical source.
- FAIL: `npm run assets:motion:strict` reports 132 missing source/runtime pairs out of 144.
- FAIL: `npm run assets:fidelity:strict` reports 21 registered assets and all 21 still pending visual fidelity review.
- PASS, technical candidate only: `npm run assets:npc:motion:qa` validates all 60 independent candidate frames for A03, A04, C01, C07 and C08; 0 blocked. `runtimeApproved` remains false for all 60, so none count as production motion pairs. Their per-file hashes, alpha and fixed-canvas checks passed; visual approval remains pending.

Next: obtain visual review for the five existing owner packs and resolve individual-portrait sources without slicing sheets. Preserve the exact strict failures; do not admit QA candidates as production assets. Continue canonical HD Sungai/Ryan integration and authenticated Docker verification when the approved scene source and synthetic QA session are available.

## Docker QA motion staging | 15 December 2026

Branch `codex/hd-sluice-quest-20261215`; QA image source SHA `113a87175dab31a1ed959e58505b3794346536fc`; image `yz-farm-life:qa-motion-113a8717` (`QA_CANDIDATE=true`).

- PASS: QA-only Docker build completed with `YZ_HD_MOTION_QA=1`. It generated 185 A01 body frames, 12 item states, 11 portrait sources, 158 individually hashed motion files, 24 interior masters and 6 room-detail files. The staged NPC packs include 12 frames each for A03, C01, C07 and C08; A04 is not staged by the current script. C08 frame and motion index returned HTTP 200. Image size is 793,456,665 bytes; earlier candidate remains available for rollback.
- PASS: loopback anonymous smoke returned health 200, login 200, unauthenticated `/game` 307 to `/login`, motion index 200 and C08 frame 200. This verifies packaging/auth boundary, not authenticated gameplay or animation playback.
- NOT RUN: authenticated `/game`, NPC playback, save, and desktop/mobile browser evidence. `deploy/private/residents.json` and the existing synthetic account settings are absent; QA Auth/DB containers alone do not supply them.
- REVIEW_REQUIRED: candidate frame metadata uses materially different per-frame scales across each owner pack, contrary to the shared-scale motion contract. The 60-frame validator currently checks individual frames but does not prove scale consistency. C08's sampled motion resembles the identity notes, but its Golden Reference is still `REVIEW_REQUIRED` and no owner visual approval exists.
- FAIL remains: atomic 10 findings, motion 132/144 production pairs missing, fidelity 21/21 pending. The registered jagung comparison image is byte-identical to the padi source and cannot prove species fidelity.
- BLOCKED: HD Sungai and its sluice action are absent. The existing test at `tests/game-dialogue-market-presentation.mjs:40-41` only checks source text; do not make it pass without connecting the real A03 phase-2 sluice transition and idempotent save behavior.
- Vercel remains frozen; no production target was changed.

Next: obtain the canonical HD Sungai scene, approved local 248-resident roster and existing synthetic QA account configuration. Correct or replace motion sources with a consistent owner scale; obtain visual approvals and the correct jagung comparison source. Then run authenticated Docker gameplay/save QA and the full release gates on the final main SHA.

## Owner-supplied sluice cinematic integration | 15 December 2026

Branch `codex/hd-sluice-quest-20261215`; media/runtime source SHA `340a7c6a851e8e89384139a620ebe4f09fc3e926`; QA image `yz-farm-life:qa-sluice-340a7c6a` (`QA_CANDIDATE=true`, 848,439,505 bytes).

- PASS: integrated the new owner-supplied 10.005-second H.264/AAC 1920×1080, 24 fps sluice video byte-for-byte. Source SHA-256 is `f36611bcd9c6ec1f6dce86b2df33d5101683124cbb9470db3f6cb7695388aa8a`. The two supplied PNGs are registered separately as start/end states with source hashes and dimensions. Prior cutscene files remain unchanged for rollback.
- PASS: `npm run cutscene:verify`, `npm run test:game:cutscene:fallback`, `node tests/game-cutscene-viewport-ui.mjs` (five responsive viewports; browser playback advanced beyond 0.25 seconds), `npm run typecheck`, asset database/category checks, and `npm run test:game:assets`.
- PASS: QA Docker build compiled the Next app and TypeScript. In the exact-SHA container, video and start-frame bytes match their source hashes; `/login` and health returned 200, and unauthenticated `/game` redirected to `/login`. The public start-frame URL returned 200.
- BLOCKED: unauthenticated video URL access redirected to `/login`; authenticated Docker `/game`, video playback and save verification were not run because this environment still lacks the existing synthetic QA account configuration and approved local resident roster. No accounts or database records were created or reset.
- REVIEW_REQUIRED: the supplied cinematic uses clothing/style that differs from the current A01 gameplay portrait. The requested assets are integrated, while the manifest keeps visual identity continuity pending. This batch does not add the missing canonical HD Sungai scene or connect the real A03 phase-2 sluice transition.
- FAIL remains: strict atomic 10 findings, motion 132/144 production pairs missing, and fidelity 21/21 pending; owner visual approval remains outstanding. `npm run qa:release`, iOS Safari and real-device testing were not run. Vercel remains frozen.

Next: use the approved Project Lab/Server 7 source to add the canonical HD Sungai scene and connect the actual sluice state transition; verify cinematic replay and save behavior in authenticated Docker using the existing synthetic QA configuration. Resolve the strict asset and visual approval gates before final-main release QA.

## Owner inputs needed for release blockers | 15 December 2026

The following are the only items that require owner-provided source, private local QA access, or a creative approval. No secrets or private resident data should be added to GitHub.

1. **Canonical HD Sungai source:** provide the Project Lab export or branch/path for the existing playable Pasirluyu Sungai location. It must include the scene layout and asset references, sluice open/closed states, walkable/collision and navigation data, interaction coordinates, and the transition seam to the existing map. Include the A03 phase-2 event/state contract. Screenshots alone are insufficient to implement the runtime scene safely.
2. **Existing synthetic Docker QA setup:** restore the already-approved local QA account configuration and approved roster so authenticated gameplay/save can be exercised. Expected local settings include `SUPABASE_URL_INTERNAL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `QA_EMAIL`, `QA_PASSWORD`, and `YZ_GAME_PUBLIC_ORIGIN`; the private roster belongs only in the protected local `deploy/private/residents.json`. Do not post credentials or resident data in this issue or commit them. Do not create/reset accounts or production data.
3. **A01 production art:** provide or select the approved A01 master source/scale for the remaining 132 production motion pairs in the identity-v2 plan. Keep every frame individual, preserve one shared scale and fixed anchor per set, and identify the exact source revision. QA-staged animation is not production-approved.
4. **Visual approval:** review the 21 `PENDING` entries in `game-assets/catalog/visual-reviews.json`, including the C08 Golden Reference and the incorrect duplicate jagung/padi comparison. Mark approval only for the exact reviewed hashes; otherwise point to corrected individual source files.
5. **Sluice identity decision:** confirm that the newly supplied black Sundanese outfit is an intentional scene-specific A01 costume. If not, supply a corrected video and separate start/end PNGs matching canonical A01. The current owner-supplied assets remain integrated, with identity/style review pending.

Once these inputs/decisions are available, implementation, code-level atomic remediation, integration, Docker verification, save checks and release gates remain developer work. Vercel stays frozen until the final release gates pass and separate owner deployment authorization is given.
