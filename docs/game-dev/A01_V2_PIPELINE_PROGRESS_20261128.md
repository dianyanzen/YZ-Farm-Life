# A01 v2.0 pipeline progress — 28 November 2026

## State

**PARTIAL / isolated candidate.** Work is on `codex/a01-deterministic-pipeline-20261128`, based on fetched `origin/main` at `f657426`. Nothing is merged, pushed, deployed, or connected to runtime. The earlier checkpoint branch and its `tmp/right-01.png` were preserved in a separate worktree.

GitHub main has 222 A01 migration entries: 212 `NOT_STARTED` and 10 `STORED_CANDIDATE_BINARY_QA_PENDING`. It contains 15 readable RGBA identity-v2 master PNGs (four bodies, canonical face, eight expressions, phone, and profession portrait). All 15 binary paths were verified and their dimensions, alpha bounds, and SHA-256 values are recorded in the isolated pilot manifest.

## Individual visual candidate

- High-resolution front idle: `game-assets/candidates/characters/A01-v2/basic/down-01.png` (1086×1448 RGBA, transparent).
- Generated as one character / one direction / one pose using the canonical portrait-front and body-front masters; no crop, mirror, sheet, or compositing.
- SHA-256 after technical edge cleanup: `b8af61f854e7facfb01af3ff24182c2f574b1073a3cbd8af242ea9500314f86e`.
- Technical cleanup only normalized RGB for fully transparent pixels and removed alpha=1 speckles. Alpha bounds above threshold 1 are `[297,15..760,1433]`.
- White-background edge review: `docs/game-dev/evidence/A01-down01-alpha-edge-review.png`.
- Status remains `CANDIDATE_VISUAL_REVIEW_REQUIRED`; no runtime approval. Exact likeness, button count, clothing details, pixel treatment, and suitability as the golden master require review before frame expansion.

## Deterministic pilot tooling

`scripts/game-assets/a01-pipeline/render.py` authors four separate 24×32 RGBA neutral-idle direction candidates with hand-coded direction geometry and no master-pixel reuse. They are prototype geometry for anchor and loader planning, not approved final art and not a substitute for faithful reproduction. Files and their separate manifest are under `game-assets/candidates/characters/A01-v2/basic/`; runtime files are untouched. The nearest-neighbor four-pose preview is review-only at `docs/game-dev/evidence/A01-v2-pilot-preview.png`.

`npm run assets:a01:pilot` renders the isolated pilot; `npm run assets:a01:pilot:check` validates four distinct frame hashes, RGBA dimensions, 29 visible rows, foot-contact edge Y=30, manifest reproducibility, and all 15 source master binaries.

## Verification

- PASS — `npm ci` (395 packages installed; npm reported 7 moderate dependency advisories and two install scripts awaiting approval).
- PASS — `npm run assets:a01:pilot:check`.
- PASS — `npm run test:game:motion`.
- PASS — `npm run assets:index:check` (3127 existing tracked media).
- PASS — `npm run assets:categories:check` (3127 media / 14 indexes).
- PASS — `npm run test:game:assets`.
- PASS — `npm run test:portraits`.
- PASS — `npm run test:game:phaser`.
- PASS — `npm run typecheck`.
- PASS after test synchronization fix — `npm run test:portraits:ui`. The broken-portrait case previously checked for story details before waiting for the selected dossier to render; it now waits for the actual detail section, then verifies the story remains visible.
- FAIL / baseline incomplete — `assets:motion:audit`: 12 valid, 132 missing of 144 slots; visual QA not verified.
- Audit findings — atomic audit detects 12 legacy usage patterns; fidelity audit has 21 registered artwork records pending original comparison. These are repo-wide findings and were not introduced by this candidate, which is outside runtime and indexed media.
- NOT RUN — `qa:check`, `qa:release`, full Canvas/mobile screenshots, Server 7 QA, Vercel/Docker deployment, live login/save checks.

The test-only synchronization fix does not change gameplay or portrait behavior; it removes a browser-test race while preserving the assertion.

## Next gate

Obtain visual review of the isolated `down-01.png` master before treating it as a golden reference or producing the remaining 11 basic poses. Resolve the portrait UI test failure independently. Preserve the legacy runtime until all candidate files pass fidelity, technical, and dual-renderer QA. No runtime, gameplay, save, Supabase, or NPC changes were made.
