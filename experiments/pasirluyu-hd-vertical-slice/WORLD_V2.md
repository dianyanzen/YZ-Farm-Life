# PSL-02 HD World V2 — kandidat Lab (3 Desember 2026)

Scope: experiment only; does not supersede locked main world contract. Owner design direction: 1920×960 world px, 48×24 tiles at 40 world px, standing A01 reference 58 world px, 25° existing artwork reference; desktop logical viewport 640×360, portrait 360×480; fixed player-follow camera. No pinch, wheel zoom, free camera, D-pad or action buttons in gameplay. Touch/mouse target navigation, WASD/arrows, Shift, E and Esc. Keyboard overrides queued navigation; multi-touch cancels pointer route. Double tap for running is candidate. Long press/hold not implemented. No database, login, network, production saves or new public URL.

Normalized V4 water, road and deck geometry preserved; candidate object anchors remapped within PSL-02. Object footprints retain old tile counts, 48 plots retained, perimeter locked. Half-world drawing units adapt prior individual environment asset placements and A01 frame sizes; logical dimensions remain 40 px per tile. Default procedural silhouette and environment are explicitly dummy, not production artwork. Existing hash-verified 128 A01 individual frames and 22 environment parts remain optional local imports. Actual perspective and visual fidelity depend on imported artwork; no claim of visual approval. No NPC/interior/portal activation, save migration, official runtime or Supabase change.

## Evidence

- Code: world-v2.html. Existing index.html and frozen live Tester packaging left intact.
- JS parser and pure core: 69 checks PASS, 19/19 footprint clearance, 0 overlap, 48/48 accessible plots, 13/13 approaches, 814 reachable tiles. Geometry is schematic, not engineering/legal approval.
- Browser smoke: smoke-world-v2.mjs; run `node experiments/pasirluyu-hd-vertical-slice/smoke-world-v2.mjs` in checkout with Playwright and Chromium installed. Browser smoke, actual multi-touch, loaded asset visuals, frame timing and remote smoke NOT RUN.
- No deployment. Before replacing existing /lab/psl02: test locally, integrate the verified existing asset overlay using a new package digest and scoped remote smoke, preserve old package and rollback, validate anonymous access, no external requests, no auth/DB. Do not repurpose old hash or old PASS. No new branch needed; integration candidate only, main release gates unchanged.

## Additional QA and package handoff

- Exact candidate JavaScript executed with mocked DOM/canvas and deterministic animation ticks. Desktop and portrait each passed eight checks: camera, pointer movement, keyboard, Escape cancellation, multitouch cancellation, reset, hoe and plant. This is not browser QA or visual evidence.
- Existing live Tester deployment verified READY (dpl_FvBrXYNf9UmnqcMyUKD3RakG2EUY); no deployment mutation.
- New script: `node scripts/deploy/package-psl02-world-v2.mjs <verified previous release> <new external release>`. It requires the original 157-file release and pinned SHA-1 inventory, preserves 156 files, replaces only PSL-02 HTML, reuses 128 frames and 22 individual environment assets, and runs browser tests on localhost before writing the new release. HTML transform and JS syntax checked in connector context; native execution NOT RUN.
- Next Action — Owner: on Server 7, use a clean checkout of the integration candidate with existing Node/Playwright/Chromium installation. Supply the existing YZ-Tester-Release-20261203-050410 directory and a new sibling output directory. Run the command above; do not promote without local PASS, exact candidate package/remote smoke and target verification. Do not publish raw logs or source copies to qa-evidence.

## Main checkpoint — owner direction 3 December 2026

Owner explicitly requested a commit to main before repository cleanup. This checkpoint copies only the isolated HD V2 experiment, its smoke test and packaging support from candidate 47f8253909159648d66b7a442103ab33e8792717; no unrelated PR #19 source or production runtime merge. The previous Tester release inventory is included as a standalone JSON file so packaging does not depend on retaining an experimental branch or its Git objects. Inventory provenance: prior remote smoke script at 47f8253909159648d66b7a442103ab33e8792717, deployment dpl_FvBrXYNf9UmnqcMyUKD3RakG2EUY. Existing 157-file source package is still required on Server 7; no binary files added. Browser, package and release gates remain NOT RUN; no deployment or cleanup authorized by this commit itself. Run packaging from a clean main checkout. Reconcile PR #19 before deleting or merging it.
