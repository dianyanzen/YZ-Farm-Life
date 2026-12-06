---
name: yz-farm-deployment
description: Controlled YZ Farm Life deployment, internal Docker QA, Official and Tester Vercel targets, release verification, rollback and repository isolation.
---

# YZ Farm Life deployment

Read AGENTS.md, `docs/DEPLOYMENT_POLICY.md` and, for end-to-end release work, `docs/game-dev/END_TO_END_RELEASE_WORK_ORDER.md`. The deployment policy is canonical; older migration names and aliases are historical.

## Targets

Exactly two permanent Vercel endpoints are authorized:

- Official: https://yanzen-fl.vercel.app — `prj_NShhHPImzY1zNXHRksrYAOHGYkJ5`.
- Tester: https://yanzen-fl-tester.vercel.app — `prj_ILDAG2g3JDJy9QzkXPZegbJF25e8`.

Do not create projects, additional public domains, routine previews or automatic Git deployments. Do not touch the separate agricultural project. Audit legacy alias dependencies before any authorized retirement. Use project IDs to verify targets.

Tester experiments belong under `/lab`. Tester must be public, anonymous and static/client-only, without application login, Vercel authentication, any database, production APIs, credentials, real player data or production saves. Use dummy NPC, economy, inventory, quest and save fixtures with in-memory or namespaced browser state. Do not import production auth/database modules. Require scoped build, security and anonymous smoke checks, publication rights and no database requests. Label prototypes experimental and exclude playable expansion areas not yet authorized or spoilers. Verify the live domain before claiming availability.

Tester-first candidate QA (6 December, owner decision): use the existing Vercel Tester as the primary public visual and functional review environment for buildable HD replacement candidates, including actual shared game runtime components when isolated with synthetic fixtures. A full Official release PASS is not a precondition for scoped Tester builds. Execute build-time portable Chromium/Playwright or another authorized browser runner; require scoped build, security, publication rights and anonymous smoke checks before assigning the stable Tester domain. Preserve rollback, exact source SHA(s), test scope and owner visual approval separately. Tester stays anonymous, client-only, without production auth/database modules, APIs, secrets or real saves. No additional permanent project/domain, automatic Git deployment, or release-gate waiver. Do not claim a lab or module test proves full runtime parity. Official remains gated; Docker remains isolated QA. This clarifies historical Issue #10 Vercel restrictions as Official-only.

## Internal Docker QA

Server 7 may run a buildable candidate before full Official release validation. Read `YZ_SERVER7_ORIGIN` from the owner-approved local environment (HTTP, private IPv4, port 3002; `/game`). Never commit the value, use a fallback or continue origin verification if unset. No internal HTTPS certificate is required; Vercel retains normal HTTPS/TLS checks. Use trusted LAN access and isolated non-production QA accounts. Do not weaken authentication, cookie, RLS or origin controls.

Use a clean checkout, exact SHA labels, `QA_CANDIDATE` and `YZ_DOCKER_BUILD_MODE=qa`. Next build must compile and type-check; full QA may follow. Never use production data, service-role keys, schema/RLS changes or save resets. Retain rollback images. Diagnose build failures, run independent checks despite earlier strict failures, and report PASS, FAIL, BLOCKED or NOT RUN. Docker may remain ahead of Official while safe; roll back unsafe or unusable candidates.

## Official release gate

[Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10) supersedes closed Issue #5; it does not start Codex automatically. PR #19 is merged as an unreleased source consolidation. Final release evidence is still required.

Run `npm ci` and `npm run qa:release` on a clean Server 7 checkout, with `npm run qa:check` for supplementary checks without the candidate build. Mandatory strict asset motion, fidelity and atomic gates, visual approval, security and Docker smoke/login/save must pass for the final main SHA. Respect branch protection and separate integration rules. Do not deploy Official previews or staging while any mandatory gate is FAIL, BLOCKED or NOT RUN.

Use `npm run build:vercel:game-playtest` for the Official build; the existing route guard retains eight routes. Preserve environment configuration, the canonical roster and player data. Stage the verified Official project with controlled CLI `--prod --skip-domain`, test the candidate, then promote. Pass the same tested SHA to Docker and Official and verify live revision, roster, login and saves. Rerun final QA when the SHA changes; roll back a failed promotion. Do not fabricate results or bypass validators.

## Execution and reporting

An explicit end-to-end deployment instruction authorizes scoped implementation, fix/retest, integration, final QA, deployment, verification and rollback without routine confirmation. Required approvals and safety boundaries still apply. Docs-only or planning-only work does not deploy.

Report SHA, actual CI/QA results, READY status, verified target, alias and remaining blockers. Keep raw logs and credentials local; use the approved sanitized evidence workflow. Do not expose internal origins.
