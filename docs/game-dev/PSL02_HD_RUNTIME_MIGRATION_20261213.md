# PSL-02 HD Runtime Migration

Status: internal QA candidate. This migration connects the experimental PSL-02 HD scene to the authenticated game while preserving the Legacy game model as the source of saved progress.

## Runtime behavior

- New and existing saves have an additive hdPosition display coordinate. safeLoad derives it for earlier version 1 saves and rejects invalid bounds. The Legacy player coordinate, map location, plot identities, inventory, story, relationships and save revision remain intact.
- The HD field uses the lab's 48 × 24 scene and optimized individual artwork. Its 48 visible crop positions project through the shared farm projection to the canonical Legacy plot coordinates.
- HD movement retains the Legacy outdoor walking clock. Cangkul, planting, watering, harvest, irrigation, home entry and shed entry call the existing Legacy model rules. Sleeping still uses the Legacy home and bed.
- The lower game controls, status strip, YZ Phone, login and save flow remain in the authenticated parent application. The sandboxed HD frame receives only the state needed to draw PSL-02 and requests public image bytes through a same-origin path allowlist.
- The iframe document remains behind login. Only GET/HEAD requests under `/game/hd-psl02/assets/` bypass the auth proxy so the parent can fetch public scene artwork and JSON without forwarding account cookies.
- The player can switch to **Peta Klasik** at any time in the field. The classic field and existing Pasar, Gang, Sungai, resident homes, NPC schedules, quests, fishing, poultry and tool storage remain available there during migration.

## Scope and limits

The HD scene currently covers PSL-02 only. It does not add HD NPC actors, markets, fishing, poultry, scene portals or interiors. The classic map remains the gameplay path for those systems until each is integrated and tested.

The packaged scene is a candidate, not visual approval of the HD environment or character animation. The source Tester lab remains anonymous and unchanged. This work does not deploy to Vercel or Official.

## Validation

- `npm run build:psl02-game-runtime` — PASS. Optimized source scene SHA: `5ab3b4c22a1cbdde451d017b4537f13d0a12498d`; 525 individual runtime files, 9,165,841 bytes. Source evaluator: 78 checks, desktop and mobile PASS, zero NPCs and zero external requests.
- `npm run test:game:hd-ui` — PASS. Browser coverage includes desktop/mobile rendering, movement and save restore, all four farm actions, irrigation, and home/shed entry against the authenticated game model.
- `npm run typecheck`, `npm run test:game:security-offline`, `npm run test:game`, `npm run test:game:ui`, `npm run test:game:life:ui`, `npm run test:portraits:ui`, `npm run test:game:starter`, `npm run test:game:starter:ui`, `npm run test:game:starter:ui:phaser`, `node tests/game-stage1.mjs`, `node tests/game-save.mjs`, `node scripts/migration/psl02-farm-projection.test.mjs`, and `npm run migration:audit` — PASS.
- Full `npm run qa:check` on the initial integration — PASS (exit code 0). ESLint reported 60 warnings and no errors; the warnings include existing repository findings and the bridge's runtime-injected call sites.
- After adding the static asset exception, `npm run typecheck`, `npm run test:game:security-offline`, and `git diff --check` — PASS. The candidate Docker build and authenticated browser verification are recorded after they complete.
- These checks establish the PSL-02 integration scope only. They do not approve visuals, prove Legacy parity, or satisfy the Official release gate.

## Rebuild

Run npm run build:psl02-game-runtime. The command rebuilds and smoke-tests the anonymous optimized source package in a temporary directory, then creates public/game/hd-psl02/. runtime-source-manifest.json records the source SHA and every copied runtime asset hash.

The Docker context must include public/game/hd-psl02/index.html; .dockerignore has an explicit exception for this generated runtime entry point.
