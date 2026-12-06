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


## Living World Revitalization candidate — 6 December 2026

Scope: isolated HD V2 lab only. Base main `b4b14db8ca8402e4fcaecb964b1eb29c3b3793f3`. The owner approved connecting the assets and functional zones after the placement audit. No production renderer, save schema, canonical geography, NPC roster, portal, Supabase or deployment changes.

### Placement and connections

All 17 object IDs and original footprint sizes are retained. The 48 farm tiles, V4 roads, river, deck and locked seams are unchanged. Candidate changes (zero-based tiles): nursery (15,1) -> (8,5); north bench (33,9) -> (36,8); table (33,10) -> (36,9); south bench (33,12) -> (36,10); feeder (40,13) -> (39,14); compost (43,15) -> (43,16); tree1 (39,9) -> (40,7); tree3 (42,12) -> (43,11). Approach targets follow the moved objects. Four ground footpath polylines connect house, nursery, shed, farm services, warung, seating, poultry service, compost and east access. Paths are procedural ground markings, not new reusable artwork or collision blockers. Every segment is checked against blocked tiles and farmland. The optional dashed irrigation overlay represents the existing dummy faucet state, not a validated hydraulic system. Intake, pump, grade, distribution rates, drainage, runoff and sanitation remain unresolved. No water-resource or economy mechanics are added.

### Candidate asset integration

The lab binds ten individually owned existing PNGs to nine existing objects. The tank stand and tank vessel are separate files and are drawn in that order at one assembly footprint. The exact Git blob and file length are pinned in LIVING_ASSETS. The loader verifies the PNG signature, IHDR RGBA dimensions, Git SHA-1 blob and visible alpha; import is atomic and failed imports retain the previous set. Drawing preserves the entire bitmap and its aspect ratio, uses a provisional visible-alpha ground anchor and per-object world-pixel limits, and retains the existing depth sort and collision. The tank deck offset is a provisional 83% of the stand's displayed height; verify actual contact/perspective against the artwork. No production approval, crop, atlas, replacement or deletion. Total candidate master bytes: 13,270,570; this is an unoptimized isolated review payload, not a production performance target.

The existing package script now includes the ten exact candidate files from the clean checkout under the same-origin Tester /lab/psl02/assets/living/ path and retains the frozen previous release inventory as the base. The resulting package is expected to contain 167 files, 128 A01 frames, 22 original environment components, 10 new PNGs and the existing metadata. The new readiness marker requires all three asset sets. The previous pinned remote smoke evidence does not establish readiness of this new package.

### Verification

Source-level JavaScript syntax PASS; executed the actual pure core in the connector's JavaScript isolate: 69 checks PASS, footprints 19/19 clear, overlaps 0, reachable plots 48/48, approach targets 13/13, reachable tiles 814. Final four footpath polylines: 79 segment-tile checks PASS (includes repeated junctions). Existing dummy irrigation on/off and wet-state regression PASS. Package transform with fixture paths and transformed JavaScript syntax PASS on the previous layout checkpoint; recheck the final SHA natively. No native Node module execution, real PNG decode/alpha scan, assembled tank visual inspection, desktop/mobile browser smoke, package digest, remote HTTP checks, asset-rights/visual approval, or Vercel deployment established. Repo checkout via container was unavailable (network/DNS); do not use earlier remote PASS or deploy to Official.

Native next step from a clean checkout of the draft branch, with the original verified external 157-file package and installed Playwright Chromium:

```powershell
node scripts/deploy/package-psl02-world-v2.mjs "<verified previous release>" "<new external release>"
```

Only after native package PASS, verify the new exact package inventory, anonymous remote smoke and visual review in the existing Tester project using deployment policy and rollback. The old remote-smoke script is pinned to a historical deployment and must not be used as proof for the new build. No new Vercel project, alias, auth, database or production deployment.
