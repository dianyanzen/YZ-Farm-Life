# PSL-02 HD World V2 — kandidat Lab (3 Desember 2026)

Scope: experiment only; does not supersede locked main world contract. Owner design direction: 1920×960 world px, 48×24 tiles at 40 world px, standing A01 reference 58 world px, 25° existing artwork reference; desktop logical viewport 640×360, portrait 360×480; fixed player-follow camera. No pinch, wheel zoom, free camera, D-pad or action buttons in gameplay. Touch/mouse target navigation, WASD/arrows, Shift, E and Esc. Keyboard overrides queued navigation; multi-touch cancels pointer route. Double tap for running is candidate. Long press/hold not implemented. No database, login, network, production saves or new public URL.

Normalized V4 water, road and deck geometry preserved; candidate object anchors remapped within PSL-02. Object footprints retain old tile counts, 48 plots retained, perimeter locked. Half-world drawing units adapt prior individual environment asset placements and A01 frame sizes; logical dimensions remain 40 px per tile. Default procedural silhouette and environment are explicitly dummy, not production artwork. Existing hash-verified 128 A01 individual frames and 22 environment parts remain optional local imports. Actual perspective and visual fidelity depend on imported artwork; no claim of visual approval. No NPC/interior/portal activation, save migration, official runtime or Supabase change.

## Evidence

- Code: world-v2.html. Existing index.html and frozen live Tester packaging left intact.
- JS parser and pure core: 69 checks PASS, 19/19 footprint clearance, 0 overlap, 48/48 accessible plots, 13/13 approaches, 814 reachable tiles. Geometry is schematic, not engineering/legal approval.
- Browser smoke: smoke-world-v2.mjs; run `node experiments/pasirluyu-hd-vertical-slice/smoke-world-v2.mjs` in checkout with Playwright and Chromium installed. Browser smoke, actual multi-touch, loaded asset visuals, frame timing and remote smoke NOT RUN.
- No deployment. Before replacing existing /lab/psl02: test locally, integrate the verified existing asset overlay using a new package digest and scoped remote smoke, preserve old package and rollback, validate anonymous access, no external requests, no auth/DB. Do not repurpose old hash or old PASS. No new branch needed; integration candidate only, main release gates unchanged.
