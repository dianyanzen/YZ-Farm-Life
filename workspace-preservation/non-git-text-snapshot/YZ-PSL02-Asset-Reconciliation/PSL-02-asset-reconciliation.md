# PSL-02 Visual Overhaul V1 asset reconciliation

Scope is the single PSL-02 RW in the local HD World V2 review. The source checkout was `6f5648245aa960ab388d63bb03d5067c23e4a3d2`. The 44 design IDs below come from the owner’s Visual Overhaul V1 brief. This inventory records the baseline before the current environment and HUD changes. It does not grant visual approval or authorize a release.

## Evidence

- `YZ-PSL02-Visual-Review/lab/psl02/index.html` publishes the pinned owners and payload expectations under `ENVIRONMENT_ASSETS`, and loads local artwork through `v3Fetch`. `paintEnvironmentObject`, `paintUtility`, `drawObject`, `paintPlot`, and `livingPlants` identify actual consumers and fallbacks.
- All **22** environment files matched their embedded Git blob IDs and declared dimensions with no discrepancies. Each file also matched the corresponding byte stream in the source worktree. All **341** procedural-directory PNGs matched the embedded SHA-256 and had unique digests. They comprise 144 soil states, 192 crop stages, four surface materials, and one banana tree.
- The 48 logical farm plots each have a dry, tilled and wet image plus four crop stages. Only the tilled and wet images for `plot-2-8` use the reviewed ImageGen soil masters. Per-owner files prevent repeating one plot’s new art under 47 other owners. Remaining plots and crops still use distinct lab fixtures.
- The grass runtime file is 128 × 128 RGB, owned by PSL-02, and its corrected edge deltas are 0 on both axes. Keep `YZ-PSL02-Visual-Review-provenance.json` and the `YZ-PSL02-Soil-Review-20261205-184628-provenance.json` report with the masters.
- Exact reuse below means an existing owner in this pinned lab. Legacy leads are found in the scoped source tree’s `public/game/assets`, `src/lib/game/modular-outdoor.ts`, and the existing Worker atlas folders. They need owner, placement, provenance, alpha and art review before any migration. An asset name alone does not establish where it may be rendered.
- The prior browser smoke passed on desktop and mobile with 445 served files and zero external requests. Visual approval and runtime release were both pending. That result is for the baseline.

## Terrain

| ID | Requirement | Baseline disposition | Evidence and decision |
|---|---|---|---|
| ENV-001 | Main grass | LOCAL ART | Keep the ImageGen master and the 128 × 128 seamless derivative `material-grass.png`. `artMaterial("grass")` uses it as the PSL-02 ground material. |
| ENV-002 | Lush grass | FIXTURE ONLY | Same grass texture with painterly-looking shading from the base landscape and ambient plants. No separately owned lush material in the bundle. Prefer visually coherent zones when distinct art is justified. |
| ENV-003 | Dry grass | NO LAB CANDIDATE | No independently registered dry grass material. `petak-kering.svg` is a farm soil asset, unsuitable as dry grass. |
| ENV-004 | Yard dirt | NO LAB CANDIDATE | No yard-specific surface registered in the baseline. A threshold or walkable yard treatment must follow home and shed footprints and current approach targets. |
| ENV-005 | Tilled soil | LOCAL ART, ONE OWNER | ImageGen `ENV-005-tilled-soil-candidate.png` supplies `plot-2-8-soil-tilled.png`. Remaining 47 tilled files are unique fixtures. |
| ENV-006 | Watered soil | LOCAL ART, ONE OWNER | ImageGen `ENV-006-watered-soil-candidate.png` supplies `plot-2-8-soil-wet.png`. Remaining 47 watered files are unique fixtures. |
| ENV-007 | Footpath | LEGACY LEAD | `tiles/farm-kit/jalan.png` is a legacy road tile. The baseline renders authored local curves with the same road fixture as the main road. Confirm scale and material fit before reuse. |
| ENV-008 | Road edge | FIXTURE ONLY | Road shoulders are strokes drawn around the pinned curves. Blend within the same footprint and preserve all existing road links and the bridge. |
| ENV-009 | Main road material | FIXTURE WITH LEGACY LEAD | `material-road.png` is a procedural lab surface. `tiles/farm-kit/jalan-utama.png` is present in the legacy source, without established PSL-02 HD material admission. |
| ENV-010 | Ground near water point | NO LAB CANDIDATE | River bank material belongs to the river corridor, not the yard faucet or tank. No water-point ground overlay is registered in the baseline. |

## Vegetation

| ID | Requirement | Baseline disposition | Evidence and decision |
|---|---|---|---|
| VEG-001 | Banana tree | FIXTURE WITH LEGACY LEAD | `assets/procedural/banana.png` is registered for `banana` at [43,4]. `landmark/pohon-pisang.png` is present but the legacy renderer uses it across placements. Preserve the current owner; assess separately before any migration. |
| VEG-002 | Mango tree | PLACEHOLDER WITH ATLAS LEAD | `tree1` at [39,9] uses three flat circles and a trunk. The Worker atlas has `tanaman/mangga.png`; no PSL-02 ownership or playable-world approval demonstrated. |
| VEG-003 | Guava tree | ATLAS LEAD | Worker atlas has multiple `jambu-*.png` species. No PSL-02 sprite or canonical guava species mapping established. `tree2`–`tree4` are generic trees. |
| VEG-004 | Bamboo clump | LEGACY LEAD | `landmark/rumpun-bambu.png` has multiple legacy placements. No dedicated HD lab clump is registered. |
| VEG-005 | Papaya tree | ATLAS LEAD | `tanaman/pepaya.png` exists in the Worker atlas. No local owner or calibrated sprite in this bundle. |
| VEG-006 | Cassava | ATLAS LEAD | `tanaman/singkong.png` exists in the Worker atlas. The lab’s crop stages are per-plot fixtures with no cassava identity. |
| VEG-007 | Tropical shrub | LEGACY LEAD | `objek/semak.png` and `detail-kebun/semak-rimbun.png` exist. No independently owned current lab shrub. |
| VEG-008 | Fern | FIXTURE WITH LEGACY LEAD | Ambient fern is drawn by `livingPlants`. `rimbun-pakis-daun.png` and `tepi-kanal-pakis.png` exist in the old farm kit; the latter includes bank context and should not be cut. |
| VEG-009 | Wild grass tuft | FIXTURE WITH LEGACY LEAD | `livingPlants` draws instance-local ambient tufts. `objek/rumput-tinggi.png` is a legacy file pending owner review. |
| VEG-010 | Wildflowers | FIXTURE WITH LEGACY LEAD | Current flower shapes are ambient fixtures. `rumpun-bunga-liar.png` and `rumpun-bunga-tepi-jalan.png` have legacy locations. Preserve plant scale and safe paths. |
| VEG-011 | Taro | ATLAS LEAD | `tanaman/talas.png` exists in the Worker atlas. No local owner or calibrated sprite. |
| VEG-012 | Pandan | ATLAS LEAD | `tanaman/pandan-wangi.png` exists in the Worker atlas. No local owner or calibrated sprite. |

## Architecture

| ID | Requirement | Baseline disposition | Evidence and decision |
|---|---|---|---|
| ARC-001 | Yanzen farmhouse facade | EXACT LAB REUSE | `home-facade.png`, 416 × 148. Keep woven bamboo and entrance alignment. |
| ARC-002 | Yanzen farmhouse roof | EXACT LAB REUSE | `home-roof.png`, 448 × 112. Keep terracotta material, overhang and separate layer. |
| ARC-003 | House front door | EXACT LAB REUSE | `home-front-door.png`, 76 × 120. Keep `home` approach [3,4]. |
| ARC-004 | House windows | EXACT LAB REUSE | `home-east-window.png` and `home-west-window.png`, both 64 × 60 with distinct hashes. Preserve both owners/placements. |
| ARC-005 | Shed facade | EXACT LAB REUSE | `shed-facade.png`, 272 × 136, plus separate `shed-entry-shadow.png`. Keep `shed` approach [11,4]. |
| ARC-006 | Shed roof | EXACT LAB REUSE | `shed-roof.png`, 320 × 105. Preserve layered facade and roof. |
| ARC-007 | Bamboo fence | LEGACY LEAD | `farm-kit/pagar.png`, `pagar-serong.png`, and the chicken-pen fence are legacy assets. Do not reuse one segment across owners or fence over the existing player route. |
| ARC-008 | Garden gate | LEGACY LEAD | `gerbang-kayu.png` and `gerbang-kandang.png` are different legacy objects. No lab garden gate owner or approved position. |
| ARC-009 | Water pump | PLACEHOLDER WITH LEGACY LEAD | `faucet` at [10,12] is drawn from primitives in `paintUtility`. Yanzen’s v3 faucet SVGs and activity PNGs do not establish an outdoor pump asset. Keep the interaction and independent tank. |
| ARC-010 | Sundanese saung | NO LAB CANDIDATE | Existing warung is already a distinct building. No saung owner or placement in the lab. Avoid inventing a collidable building merely to fill the design list. |

## Props

| ID | Requirement | Baseline disposition | Evidence and decision |
|---|---|---|---|
| PRP-001 | Potted plant | LEGACY LEAD | `locations/yanzen/v8/home-potted-plant.png` and farm-kit `pot-daun.png` or `pot-berbunga.png` are present. Interior and shared legacy paths need review. Avoid `kelompok-pot.png` for an individual new pot. |
| PRP-002 | Bamboo basket | LEGACY LEAD | `keranjang-panen-01.png` and `keranjang-buah.png` exist. A harvest prop and a fruit display are different functions. No lab basket owned by the yard or shed. |
| PRP-003 | Firewood stack | NO LAB CANDIDATE | `gudang-kayu.png` is a shed and `peti-kayu.png` is a crate. Neither verifies a firewood stack. |
| PRP-004 | Wooden bench | EXACT LAB REUSE AT WARUNG | `north-bench.png` and `south-bench.png` are independently pinned to `benchN` and `benchS`, both 34 × 15 and distinct. They cannot become farmhouse seats. Legacy `landmark/bangku-kayu.png` is a separate review lead. |
| PRP-005 | Clothesline | LEGACY LEAD | `objek/jemuran.png` is used in the legacy outdoor scene. `warung` hanging cloth is an exact existing owner but is a different object. |
| PRP-006 | Water jar | PLACEHOLDER WITH LEGACY LEAD | `tank` at [10,13] is drawn by `paintUtility`. A shed clay jar or barrel is an interior asset and different physical owner. Preserve the tank footprint. |
| PRP-007 | Bucket | LEGACY LEAD | `locations/yanzen/v6/bucket.svg` is an indoor lead. No independently pinned outdoor bucket. |
| PRP-008 | Farm tool rack | LEGACY LEAD | `locations/yanzen/shed/tool-rack-01.png` is an actual shed prop file and v2 has `shed-rack-runtime.png`. Keep each with its own shed interior consumer unless an explicit exterior port is reviewed. |
| PRP-009 | Plant stake | LEGACY LEAD | `kebun/ajir-bambu-01-runtime.png` is used by the legacy renderer via `garden-trellis`. It does not prove new plot-specific ownership. |
| PRP-010 | Climbing trellis | LEGACY LEAD | The same `garden-trellis` key is a legacy lead, not proof of a distinct image for a vine structure. A stake and an arbor need independent assets if both are shown. |
| PRP-011 | Natural rock | LEGACY LEAD | `objek/batu-kanal.png` is a channel rock lead. `batu-kembar.png`, `tebing-batu.png` and `talud-batu.png` depict other shapes or contexts; avoid cutting them for new instances. |
| PRP-012 | Chicken feeder | EXACT LAB REUSE | `tiles/farm-kit/detail-kebun/palung.png`, 32 × 18, is pinned for `feeder` at [40,13]. Retain [40,14] interaction approach. |

## Candidate priorities

1. **ARC-009 outdoor faucet or pump.** Replace the art for the existing `faucet` at [10,12] and anchor it at the current footprint. Its high-recognition hardware helps the farm scene resemble the reference without introducing a new interaction. Author one transparent independent hardware asset with readable brass and weathered steel at game scale. Preserve run-time open/closed flow rendering. The neighboring blue tank and any stone catchment need separate owned files if present.
2. **VEG-002 shade tree.** Replace the primitive fallback for the existing `tree1` at [39,9] with one independent mango-like canopy and trunk. Use an upper-left light direction, visible trunk ground contact, and the 25-degree camera convention. Do not retarget to a farmhouse plot silently or share the result with `tree2`–`tree4`. Review clipping, keyboard/touch route clearance, and mobile silhouettes in context.

The local review supports keeping the house and shed art immediately. Candidate placement, retirement of fixtures, new tree species declarations, and outdoor prop activation remain subject to individual provenance and visual review. The baseline bundle and its provenance reports are the rollback references.

