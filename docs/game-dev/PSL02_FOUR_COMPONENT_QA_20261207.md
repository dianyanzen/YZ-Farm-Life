# PSL-02 scoped QA checkpoint — four integration components

PR #29 remains candidate-only. See evidence/psl02-four-component-qa-20261207.json.

- Shared crop rules: previous 2,981 differential cases matched; current isolated regression covers all 48 HD plot actions, canonical projection, four-harvest lifetime, rain and no-op behavior.
- Six individual Codex artwork files: all six actual PNG byte streams decoded and matched the declared SHA-256, dimensions and alpha bounds. Thresholds 32 or 8 are explicit in the renderer manifest. Native Node zlib regression was added to test:game:terrain; it is not yet executed in a repository checkout. Full-resolution load concurrency is now limited to two.
- Clean HUD: fix lost WASD/E input after selecting a hotbar button (return focus to canvas); canvas pointer-down also restores focus. Expanded browser smoke checks keyboard movement, menu and resume, genuine Chromium touch input, and landscape control bounds. Browser screenshot and interaction verification remain NOT_RUN.
- Collision/navigation: exact updated inline core and expanded test executed in an isolated JS runtime with assertion shim. 63,960 assertions, all 1,152 tile destinations, 814 reachable, 338 blocked, 25,538 route steps and 3,256 directional edge checks. All 48 farm plots and 13 approaches pass. Core 78 PASS. Geometry unchanged.

No deployment, save mutation, feature expansion or visual approval. Native repository checkout is unavailable in this session (GitHub DNS resolution failed); no Actions runs found for the preceding candidate SHA. Run native typecheck and the existing scoped browser smoke on the exact PR head, plus catalog regeneration, before promotion.
