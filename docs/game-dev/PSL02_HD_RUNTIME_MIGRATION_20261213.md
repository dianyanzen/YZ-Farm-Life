# PSL-02 HD Runtime Migration

Status: internal QA candidate. This migration connects the experimental PSL-02 HD scene to the authenticated game while preserving the Legacy game model as the source of saved progress.

## Runtime behavior

- New and existing saves have an additive hdPosition display coordinate. safeLoad derives it for earlier version 1 saves and rejects invalid bounds. The Legacy player coordinate, map location, plot identities, inventory, story, relationships and save revision remain intact.
- The HD field uses the lab's 48 × 24 scene and optimized individual artwork. Its 48 visible crop positions project through the shared farm projection to the canonical Legacy plot coordinates.
- HD movement retains the Legacy outdoor walking clock. Cangkul, planting, watering, harvest, irrigation, feeding chickens, collecting eggs, home entry and shed entry call the existing Legacy model rules. Poultry inventory and quest state stay in the same save; sleeping still uses the Legacy home and bed.
- The lower game controls, status strip, YZ Phone, login and save flow remain in the authenticated parent application. The sandboxed HD frame receives only the state needed to draw PSL-02 and requests public image bytes through a same-origin path allowlist.
- The iframe document remains behind login. Only GET/HEAD requests under `/game/hd-psl02/assets/` bypass the auth proxy so the parent can fetch public scene artwork and JSON without forwarding account cookies.
- The player can switch to **Peta Klasik** at any time in the field. Iyan's feed shop and poultry quest conversations, egg sales, Gang, Sungai, resident homes, NPC schedules, other quests, fishing and tool storage remain available on their existing Legacy scenes during migration.

## Scope and limits

The HD scene currently covers PSL-02 only. Its coop, feeder and nest targets now run the Legacy poultry feed/collect rules, including one-feed-per-day behavior, next-day egg production, inventory changes and Iyan quest progression. Iyan's market conversation, feed purchase, egg sales, NPC actors, fishing, scene portals and interiors still use Legacy scenes. Other HD systems must be integrated and tested separately.

The packaged scene is a candidate, not visual approval of the HD environment or character animation. The source Tester lab remains anonymous and unchanged. This work does not deploy to Vercel or Official.

## Validation

- `npm run build:psl02-game-runtime` — PASS. Optimized source scene SHA: `5ab3b4c22a1cbdde451d017b4537f13d0a12498d`; 525 individual runtime files, 9,165,841 bytes. Source evaluator: 78 checks, desktop and mobile PASS, zero NPCs and zero external requests.
- `npm run test:game:hd-ui` — PASS. Browser coverage includes desktop/mobile rendering, movement and save restore, all four farm actions, irrigation, home/shed entry, feeder use and egg collection through the HD iframe into the canonical save.
- `npm run typecheck`, `npm run test:game:security-offline`, `npm run test:game`, `npm run test:game:ui`, `npm run test:game:life:ui`, `npm run test:portraits:ui`, `npm run test:game:starter`, `npm run test:game:starter:ui`, `npm run test:game:starter:ui:phaser`, `node tests/game-stage1.mjs`, `node tests/game-save.mjs`, `node scripts/migration/psl02-farm-projection.test.mjs`, and `npm run migration:audit` — PASS.
- Full `npm run qa:check` on the initial integration — PASS (exit code 0). ESLint reported 60 warnings and no errors; the warnings include existing repository findings and the bridge's runtime-injected call sites.
- After the mobile control layout fix, `npm run typecheck`, `npm run test:game:hd-ui`, and `git diff --check` — PASS. The HD UI suite covers desktop/mobile rendering, movement and save restore, all four farm actions, irrigation, and home/shed entry against the authenticated game model.
- Poultry runtime source commit `53b00ecc7bce7390abbd3a73b890586e5954fcba`; packaged source manifest SHA matches it and contains 525 files / 9,165,841 bytes. Earlier Docker candidate image `yz-farm-life:hd-poultry-qa-ac55b9a`, container `yz-farm-life-game-qa-hd-ac55b9a`, was tested on loopback port 3003 with `YZ_RELEASE_SHA=ac55b9a0d2557326bc899ce6ee79c6a4823f4130`; it is now stopped and retained. Next build and TypeScript — PASS; `/api/game/health` and `/login` — HTTP 200; anonymous `/game` and the HD iframe document — HTTP 307 to `/login`; an individual public HD asset — HTTP 200.
- Synthetic local QA account on port 3003 — signup and initial game load PASS; authenticated save GET and PUT — HTTP 200. A direct browser navigation after seeding a test poultry save timed out, while the Docker container and health endpoint remained responsive. The repeatable HD UI harness separately passed both feeder and nest actions through the iframe and save adapter.
- Authenticated local QA signup — PASS. The HD frame reached `V3_READY • Area PSL-02 siap`; keyboard movement updated `hdPosition`, save `PUT` returned HTTP 200, and a subsequent save `GET` returned the same position and day. The UI showed `Tersimpan`.
- Current Docker candidate: image `yz-farm-life:hd-phaser-layout-qa-73296cc-fixed`, container `yz-farm-life-game-qa-local-hd-73296cc`, loopback port 3002, source SHA `73296ccd28a688ec06c1e60316f9a54f6147d302`, label `QA_CANDIDATE`. Built from a clean detached checkout with `YZ_DOCKER_BUILD_MODE=qa`; Next build and TypeScript — PASS. The first image build omitted the local Supabase publishable configuration and returned HTTP 500 from unauthenticated save; it was kept off port 3002 and stopped. The corrected image uses the existing local QA configuration. On the corrected image, `/login`, `/api/game/health` and a public HD asset return HTTP 200; unauthenticated session and save return HTTP 401; `/game` and the HD iframe document return HTTP 307 to `/login`. The port is bound to `127.0.0.1`.
- Authenticated signup and save GET/PUT were not re-run on SHA `73296cc`; they passed on the earlier poultry candidate at `ac55b9a`. The newer code adds the Phaser viewport sizing fix and UI harness coverage; no auth, save or database code changed in that delta.
- Chrome review at 1366×900 and 390×844 — PASS for the tested scene. After the responsive control fix, all five bottom buttons fit within 390 px and the movement/action controls remain visible. The candidate source scene passed its prior desktop/mobile smoke with zero external requests.
- The Docker build emitted six existing Turbopack warnings because dynamic filesystem patterns trace about 14,500 project files; the build context is about 1.38 GB and the built image is about 3.3 GB. This affects build size/performance and remains a follow-up risk. This QA candidate does not pass the Official release gates.
- These checks establish the PSL-02 integration scope only. They do not approve visuals, prove Legacy parity, or satisfy the Official release gate.

## Rebuild

Run npm run build:psl02-game-runtime. The command rebuilds and smoke-tests the anonymous optimized source package in a temporary directory, then creates public/game/hd-psl02/. runtime-source-manifest.json records the source SHA and every copied runtime asset hash.

The Docker context must include public/game/hd-psl02/index.html; .dockerignore has an explicit exception for this generated runtime entry point.
