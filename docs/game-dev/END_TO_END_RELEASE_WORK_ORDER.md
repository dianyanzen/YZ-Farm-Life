# End-to-end release work order

## Active release target — v0.1.0: Pasirluyu Public Alpha (15 December 2026)

Owner directive: finish a coherent playable HD Pasirluyu vertical slice before expanding the game. This is a release target, not a release tag or approval. Issue #10 remains the sole active execution backlog. This section supersedes conflicting historical scope and deployment instructions below. The current Docker-only freeze remains binding; no Vercel build, preview, promotion, alias or settings mutation until explicitly lifted. All existing Official and Tester gates remain mandatory for their respective targets.

### Scope lock

- HD-only /game, original 2D HD Sundanese pixel art, current A01 black pangsi identity for new cinematics, mobile D-pad/no joystick, keyboard/pointer desktop, contextual action and unobtrusive YZ Phone guidance.
- Complete the already-authored Pasirluyu gameplay loop: home and shed transitions, storage/sleep, farming (48 plots, seeds, nursery, irrigation, harvest), inventory/equipment/capacity, time/weather, progression, fishing, admitted NPC interactions and existing supported trade/livestock behavior. Preserve canonical shared game rules, identity, economy and save compatibility. Do not make unavailable quests appear completable.
- Finish canonical HD Sungai and Ryan's first-play sluice quest before declaring story parity. Do not trigger it through the garden faucet (WAT-13), replay alone, a string assertion or a placeholder scene. Preserve one-time rewards and Kenangan replay. Use only admitted canonical scenes and existing assets/approved replacements; lock unimplemented portals.
- Defer new regions, new major mechanics, bulk art generation, Sculta/local reconstruction experiments (#36/#38) and unrelated project changes. Do not remove existing features or lower mandatory gates to fit alpha. Classify non-release assets in the existing matrix rather than counting every candidate as required.

### Current integration inputs and blockers (15 December)

| Evidence | State and action |
| --- | --- |
| main `e599ed5be38f30451cfb310076cc94cae194e7c9` | #33/#35 merged; reviewed source baseline, not a tested release |
| #41 `6ba9f7a54b67712cb9521662a360b78ed12b3dca` | Consolidates #39/#40; #37 reconciled on integration line. Native focused/offline tests pass; six documented main conflicts and full runtime QA remain. Resolve with one integration owner; preserve unique work, do not replay superseded PRs wholesale |
| [Strict gate evidence](https://github.com/dianyanzen/YZ-Farm-Life/commit/113a87175dab31a1ed959e58505b3794346536fc) | 10 atomic findings, 132/144 missing motion pairs, 21/21 fidelity pending. 60 NPC candidate frames passed technical validation only; no runtime approval |
| #42 | Pangsi cinematic identity documentation; review against the canonical HD reference and preserve historical media |
| #21 | Divergent cleanup, 946 listed files; recover only verified unique changes, not blanket merge |
| Vercel Tester | Latest recorded preview ERROR; no new deployment authorized in this cycle |

### Execution and acceptance

Use one integrator with up to three non-overlapping workstreams: runtime/quest, assets/environment, independent QA. Prioritize the HD river scene and real quest trigger, while resolving source conflicts and independent atomic/motion/fidelity work. Obtain the canonical scene from Project Lab; do not invent the map or substitute static lab success for runtime. Record actual evidence in PROJECT_PROGRESS.md, ASSET_INTEGRATION_MATRIX.json and Issue #10; no parallel tracker.

- [ ] From a clean pinned candidate, complete the real HD river-gate interaction. Exercise prerequisite, first play, skip/end/error, replay, reload, one-time reward and negative cases (wrong location, wrong prop, wrong quest phase). Keep the existing cinematic regression; add behavior-based evidence.
- [ ] Resolve the six conflicts identified in #41, review residual #21 and #42, preserve approved art/controls/deployment policy, then run native typecheck, full regression and build. Integrate reviewed runtime only after applicable Docker QA.
- [ ] On the same candidate, verify desktop and mobile portrait/landscape movement, collision, 48 reachable plots, irrigation, farming cycle, interior entry/exit, NPC interactions, YZ Phone, time/weather, fishing, save/reload and quest progression. Use synthetic authenticated Docker QA accounts; no production data.
- [ ] Resolve all strict atomic/motion/fidelity findings, verify security/dependencies, actual runtime asset consumers and owner visual approval. Run independent gates even when another fails.
- [ ] On clean final main SHA, run npm ci and npm run qa:release, then exact-SHA Docker smoke/login/save; capture commands, outcomes, SHA, screenshots, rollback and remaining defects. FAIL/BLOCKED/NOT RUN never means PASS.
- [ ] Only after the freeze is explicitly lifted: for anonymous Tester use a scoped client-only synthetic package, no auth/database/API/real resident or player data, rights review and browser smoke. Official requires all existing release gates, controlled manual candidate validation and paired SHA/rollback verification as specified by deployment policy. Tag v0.1.0 and close Issue #10 only after actual release acceptance.

**Current verdict: BLOCKED / unreleased.** No release tag, version promotion, runtime change or deployment is implied by this work order.

---

Tester-first candidate QA (6 December, owner decision): use the existing Vercel Tester as the primary public visual and functional review environment for buildable HD replacement candidates, including actual shared game runtime components when isolated with synthetic fixtures. A full Official release PASS is not a precondition for scoped Tester builds. Execute build-time portable Chromium/Playwright or another authorized browser runner; require scoped build, security, publication rights and anonymous smoke checks before assigning the stable Tester domain. Preserve rollback, exact source SHA(s), test scope and owner visual approval separately. Tester stays anonymous, client-only, without production auth/database modules, APIs, secrets or real saves. No additional permanent project/domain, automatic Git deployment, or release-gate waiver. Do not claim a lab or module test proves full runtime parity. Official remains gated; Docker remains isolated QA. This clarifies historical Issue #10 Vercel restrictions as Official-only.

Current source status: PR #19 is merged into main as an unreleased source candidate. Issue #10 remains open. The strict asset and final release gates remain outstanding. Read AGENTS.md and the current [deployment policy](../DEPLOYMENT_POLICY.md).

## Deployment boundary

Internal Docker DEV/QA may run buildable, isolated candidates before full release validation. Official Vercel requires all mandatory gates on the final main SHA, including visual approval, security, strict atomic/motion/fidelity, npm ci && npm run qa:release and Docker smoke/login/save. A mandatory FAIL, BLOCKED or NOT RUN blocks Official, including previews or staging. Tester is a separate anonymous, client-only experimental target under the 1 December policy. No automatic Git deployment, new domain, new project or validator bypass.

Docker uses a clean checkout, exact SHA and QA_CANDIDATE labels, YZ_DOCKER_BUILD_MODE=qa, isolated environment and non-production accounts. Preserve rollback; run independent checks despite an earlier failure. Repair and retest; roll back unsafe/unusable candidates. Docker can advance beyond Official for QA; successful paired release must use the same tested SHA. Repeat final QA if the SHA changes. Preserve planning-only/no-deploy restrictions.

Owner mandate 29 November 2026. Scope: YZ Farm Life only. Active work order: Asset Remediation & Runtime Stabilization, Issue #10 (successor to #5); public map candidate only if safely reconciled with current V3 planning, without secret/NPC leakage or opening additional scenes. One explicit execution order through deployment authorizes routine implementation, tests, corrections, commit/push, PR/merge and deployment/promotion to existing approved game targets after all gates pass. No additional routine "continue", "merge?" or "deploy?" request. Planning-only/audit-only tasks and explicit no-deploy restrictions outside this work order remain unchanged.

## Internal HTTP transport

Read `YZ_SERVER7_ORIGIN` only from the owner-approved local environment (HTTP, private IPv4, port 3002; game /game). Never commit its value or use a fallback; stop origin verification if unset. Internal HTTPS certificates, CA, domain or reverse proxy are not required. Vercel uses normal HTTPS/TLS verification. Verify exact internal origin without redirects, revision, roster, gameplay, login and saves. Use trusted LAN/non-production accounts; HTTP is unencrypted. Never expose the origin or weaken auth, cookies, RLS, origin checks or Vercel TLS. Report actual authentication/secure-context failures.

## Execution contract
1. Fetch origin/main and relevant candidates; read current AGENTS, skills, Issue #10, historical #5, merged PR #9 and source consolidation PR #19. Preserve unrelated changes, four playable Pasirluyu scenes, atlas V3, 248 canonical NPCs, IDs, economy and save compatibility. Work in isolated checkout/branch; reconcile actual files and test failures, not stale counts.
2. Reconcile the approved A01 production scope before completing missing genuine individual artwork with authorized free methods; the new HD chibi direction requires lab calibration first. verify actual inventory (historical target 185 body frames + 12 consumable states + 15 masters; reconcile current evidence). Respect Production First. No placeholder, cutting, mirroring, spritesheets, cross-entity sharing or paid/quota bypass. Preserve provenance. Batch visual review, fix failures; seek owner approval only where required by existing visual/identity policy, not each routine step. Continue independent engineering while a genuine dependency remains.
3. Execute scale audit phases 1–2 for this asset work order; verify relevant remaining asset domains by consumer and impact. Fix held coffee/cup proportions against standard (visible alpha, grip/socket, face clearance, state consistency); resolve all strict atomic violations, duplicate active blobs and legacy consumers with faithful replacements and dependency audit. No unapproved destructive deletion or fake hash diversification. Integrate Canvas/Phaser, portraits, animations, attachments, catalogs/manifest and preserve fallback/save behavior until replacement passes.
4. Reproduce and fix `assets:atomic:strict`, held-pad assertion in `tests/game-chapter1-ui.mjs`, and any newly discovered release-blocking failures; diagnose root cause, make scoped fix, retest, then full regression. Include functional, visual screenshot, desktop/mobile, save, roster, dependency/security and build checks. Do not weaken assertions or validators, skip required tests, or substitute fixture success for live verification.
5. Deploy the buildable candidate to isolated internal Docker QA first, even if strict QA fails; execute each independent check and fix/retest. Commit/push candidate batches; review diff, resolve conflicts, pass required checks and `npm ci && npm run qa:release` on clean checkout per deployment policy. PR #19 is already merged; integrate further changes only through the permitted workflow without routine confirmation. Fetch final main SHA and re-run gate if the actual SHA differs; do not deploy untested SHA. Avoid automatic production alias changes before checks; if current setup makes controlled staging impossible, treat as blocker rather than bypass.
6. Verify team/project/aliases and Server 7 fixed internal HTTP origin, permissions, env and rollback references; validate certificates for Vercel only; use existing authorized game targets only. Stage Vercel production candidate with --skip-domain and Docker candidate from same verified full SHA with YZ_RELEASE_SHA. No new project/domain, no farm repository/project changes, no database migration/reset or secret changes. Test candidate login/save using QA account, roster 248, core gameplay and public /maps boundary if included.
7. Once both candidates pass, activate Docker and promote tested Vercel deployment; verify both live origins, actual SHA, login/save separately, logs and key gameplay. If either activation/verification fails, restore previous working paired release where needed; diagnose and retry only after correction and QA. No claim DONE from READY/build/merge alone.
8. Record final commit, PR/issue, exact tests with PASS/FAIL/BLOCKED/NOT RUN, deployment IDs/URLs, SHA of both live targets, rollback references and residual risk. Close issue #10 only when acceptance met. Never claim background continuation.

## Blocker handling
A failed gate is a task to diagnose and repair, not a reason to stop automatically. A genuine access, quota, artwork approval, branch protection, infrastructure or material design blocker pauses only dependent steps; continue all safe independent steps in the same session. If all remaining work is blocked or session limits prevent completion, commit verified safe progress where permitted and report exact blocking evidence, impact, next executable step and whether owner action is actually needed. No fabricated PASS, bypass, force push or unapproved scope expansion. User's one order does not override platform permissions or mandatory visual approval.

## Completion checklist
- [ ] Asset inventory reconciled, approved artwork and runtime consumers complete; strict atomic and scale checks pass.
- [ ] All applicable QA and release gate pass on exact final SHA.
- [ ] GitHub main verified, both target identities and rollback references verified.
- [ ] Vercel and Docker candidate checks pass, both deployed from same SHA.
- [ ] Post-deploy SHA, roster, login/save and functional smoke checks pass on both.
- [ ] Evidence and rollback documented, Issue #10 closed only when acceptance met.
