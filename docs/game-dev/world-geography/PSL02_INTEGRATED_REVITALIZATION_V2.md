# PSL-02 integrated revitalization V2

Date: 2026-12-05. Status: PLANNING_CANDIDATE / NOT_ADMITTED. This is a reconstructed continuation of the owner's requested work, not a recovered copy of unpublished local Codex outputs. Baseline PR #21 head: `5bd896744b8daa3b5d725f10c731a68c127c4b4e`. Reference: Tester Visual Master V2, SHA-256 `f45071e224cb7e4b4d5bb45e722427d8d66525a2998a1f9474ead715ee2cbab0`. The reference is concept artwork only; the playable pilot is not visually approved for release.

## Scope and precedence

Follow AGENTS.md, ART_DIRECTION.md, WORLD_SCALE_AND_PROPORTION_STANDARD.md, the atomic asset and art-director skills, WORLD_INFRASTRUCTURE_V4_STANDARD.md and psl-02-natural-corridor-v4.candidate.json. Preserve the 48 x 24 tile / 1920 x 960 world-pixel pilot, provisional 58 world-pixel character, 25-degree source camera, existing structures, portal topology, main road, CIK corridor, 48 farm plots, 13 interaction targets, existing gameplay, identities and saves. No neighboring interior changes, new engine, dependency, deployment, data or release approval.

## WO-01: Hydrology

- Preserve CIK and its north/south continuity (ANC-05 to PSL-02 to WAT-01); preserve the existing main crossing STRUCT-004. STRUCT-059/060 remain review candidates, not deleted. Both local road branches remain on the west bank. Preserve geometry and normalized seam ports.
- Existing tank (10,13) and faucet (10,12) remain the irrigation interaction baseline. Source/intake, filtration, pump/head, conveyance and outlet are conceptual and unverified. Prefer a contained, buried distribution line or covered channel around farm edges to avoid changing walkability. No open ditch across paths or plots without a scoped collision/access review.
- Separate roof/yard rainwater infiltration and retention, farm drainage, and poultry/compost runoff. No direct discharge of untreated waste into river or irrigation. Maintain permeable yard and a riparian vegetation corridor. River intake and outfall positions remain undecided until elevation, flow, water quality and access review; do not depict a confirmed connection or claim real hydraulic feasibility.
- Visually distinguish flowing river, bank, clean irrigation/storage and drainage. Use restrained downstream ripples and bank vegetation, no baked highlights that contradict scene lighting. Terrain elevation, floodplain, setback, structural capacity, ramp envelope, source, discharge and hydraulic gradients: REVIEW_REQUIRED. No real-world engineering certification.
- Current irrigation gameplay stays unchanged; this phase visualizes existing fixtures and does not introduce water consumption, pumping economy, flooding or new save fields.

## WO-02: Zoning

Coordinates below refer to zero-based pilot tile indices; rectangles are design envelopes, not allocations of legal land or collider additions. Existing footprints and approach tiles take precedence; clip envelopes against water, deck, road protection and locked boundaries. Where envelopes overlap, preserve circulation and productive land before ornament.

| Zone | Envelope or anchor | Function and composition |
|---|---|---|
| Z01 Home | existing home (1,1,5,3), immediate yard x1..8 y1..7 | shaded residential garden, open door approach (3,4), purposeful planting |
| Z02 Shed | (10,1,3,3), nearby x9..14 y1..7 | storage and farm work, dry approach (11,4) |
| Z03 Farms | (2,8,8,3) and (2,12,6,4) | preserve all 48 productive tiles and access strip |
| Z04 Main road | existing R01 curves | coherent road surface and dry approaches |
| Z05 Local road | existing west-bank curves | narrower lane, no additional wet crossings |
| Z06 Footpaths | routes below | connect entrances and activities, not additional barriers |
| Z07 Irrigation | existing tank/faucet and farm margins | service access, conceptual underground distribution |
| Z08 River | existing CIK curve | continuous flow and visible depth |
| Z09 Bridge | existing deck, STRUCT-004 | preserve crossing and road continuity |
| Z10 Riparian | existing water/bank envelope | low groundcover and natural bank; no new building |
| Z11 Warung | (31,3,5,4), community approach x32..35 y7..12 | social frontage, usable seats and table |
| Z12 Poultry | (36,13,3,2), feeder (40,13), compost (43,15) | service area, separation from clean water and food |
| Z13 Green space | remaining safe unallocated dry ground | grouped tropical plantings, shade and habitat, not random filler |
| Z14 Boundary | existing edges and seam approaches | coherent vegetation and continuation, no unlocked portal |
| Z15 Ambient | whole scene | restrained motion, lighting and water, respect reduced motion |

Visual-density priorities: clustered backdrops and boundary vegetation; medium density around occupied structures; clear sightlines at crossings, entrances and walking routes; uncluttered farming tiles. Do not convert these targets into collision percentages.

### Footpath candidates

Waypoints are tile centers: world coordinate = (index + 0.5) * 40. Connect axis-aligned segments, then round cosmetic corners only within clear space. Initial visual width 16–24 world pixels; retain existing one-tile navigation. All paths are decorative ground overlays at this stage.

| Route | Waypoints |
|---|---|
| Home to shed | (3,4) -> (3,6) -> (11,6) -> (11,4) |
| Home to farm | (3,6) -> (3,7) |
| Farm service | (9,6) -> (9,7) -> (10,7) -> (10,11) -> (9,11) -> (9,13) |
| West farm edge to main road | (3,7) -> (1,7) -> (1,18) -> (5,18) -> (5,20) |
| Warung community | (33,7) -> (34,7) -> (34,12) |
| Community to poultry | (34,12) -> (34,15) -> (37,15) -> (40,15) -> (40,14) |
| East access | (37,15) -> (37,19) -> (37,20) -> (45,20) |

The existing farm plots are accessible from adjacent paths; path overlays never cover the plot itself. New props must exclude these centerlines, all existing approaches, spawn, road/bridge sightlines and protected water; use actual sprite footprints and canopy depth before admission.

## WO-03: Masterplan and implementation sequence

1. Preserve the existing layout and compare the master with the playable scene at matched viewport, camera and player position. Reconcile the source HTML with packaged Tester assets; do not edit generated output as the canonical source.
2. Establish terrain, roads and river materials, coherent surface transitions, visible crossing and dry approaches. Retain existing geometric centerlines.
3. Polish residential and shed yards, functional stone paths, farm margins, irrigation fixtures, social frontage and poultry service area.
4. Place vegetation in ecological clusters around boundaries and shade, with low visual density in access corridors. Ground-anchor trees and use foot-based depth; avoid obscuring the player, water edges or door prompts. Do not add colliders during decorative blockout.
5. Apply consistent soft lighting and restrained ambient motion using existing renderer; no new time/weather mechanics without authorization.
6. Integrate reviewed individual assets through existing loaders and packaging, preserve original masters and rollback. Test identical camera/character positions before and after on desktop and mobile. Verify all changed paths and real runtime behavior, then request visual approval.

## WO-04: Artwork production queue

Reuse existing suitable assets first. All listed items are candidate briefs, not verified missing assets or generated outputs. Produce one individual owner/variant/frame per file, no cropping from the master, atlas, shared instance art, or duplicated bytes. Source art should be native ImageGen, with CPU tools only for processing and measurable QA, not a substitute for artistic generation. Calibrate visible bounds at actual game size. Keep the art direction original: warm tropical Sundanese storybook 2.5D, soft painterly material, consistent 25-degree orthographic reference, compact chibi-compatible proportions.

| Batch | Candidate asset types | Acceptance |
|---|---|---|
| A terrain | grass surface, yard earth, compacted footpath, road, bank, river, bridge deck | matching scale and light, seamless where needed, distinct ownership |
| B home | mango tree, banana plant, low shrub, pandan, terracotta pot, individual stepping stone, fence segment | transparent individual object, grounded, readable, no door obstruction |
| C farm | dry/tilled/wet soil, crop stages, independent irrigation fixture art | state readability, preserve plot ownership and existing mechanics |
| D river | individual bank rock, reeds, riverbank plants, bridge rail/pier components if required | safe crossing and sightlines; no invented structural certification |
| E service | woodpile, basket, shed props, warung plant, poultry service props | meaningful function, preserve access and existing interactions |

First pilot: one grass material and one independent tropical tree candidate, then review against existing house and character at actual desktop/mobile size before mass production. The complete master is a reference, not a source to slice. Keep artwork unpublished until rights, provenance, individual ownership, dimensions, alpha and visual suitability are reviewed.

## Evidence and gates

Read the exact World V2 source at baseline. Reconstructed its tile mask from the embedded D geometry, 1001 cubic samples, existing water/deck radii, object rectangles and locked edge restrictions. A read-only JavaScript check found all seven proposed axis-aligned path centerline routes clear of blocked tiles and farm tiles (route lengths in unique cells: 13, 2, 10, 20, 7, 11, 14 respectively). Baseline four-neighbor flood-fill from spawn: 814 reachable tiles, 48/48 farm tiles, 13/13 interaction targets. These are sampled baseline tile-center checks, not swept-path width, new-prop clearance, exact continuous geometry, browser or real-device tests. No source/runtime modifications or asset production occurred in this planning checkpoint.

Next gate: render a scoped blockout with actual path widths and prop extents; check transport, water/deck envelopes, reachability, layer/depth and reduced motion. Resolve or record hydrology/structure unknowns. Generate only the reviewed pilot artwork, validate technical and visual quality, then proceed zone-by-zone. Browser, performance, provenance/rights, runtime and final visual approval: NOT RUN / NOT_GRANTED. Existing Tester and Official deployments unchanged. No release authorization.


## Owner feedback — richer environment and mobile joystick (2026-12-05)

The owner finds the current world too empty, flat and quiet, and requests MOBA-style mobile navigation. This updates the previous touch-only tap-to-move preference; retain desktop WASD, keyboard accessibility and contextual object taps, and keep pinch/zoom disabled. Scope is the PSL-02 experimental candidate, not Official.

- Art: use the Visual Master V2 as the quality target, with clustered tropical vegetation, layered silhouettes, local material variation, coherent contact/canopy shadows, path and bank transitions, meaningful occupied yards and restrained ambient life. Avoid uniformly distributed filler, blocked doors, obscured paths, generic buildings or introducing new NPCs/mechanics before review. Prioritize home-to-farm composition, then river and community areas. ImageGen individual assets remain required; procedural blockout is not final art.
- Mobile: fixed lower-left translucent joystick inside the game viewport; visible on touch devices, with safe-area clearance and no permanent action-button cluster. Use pointer capture, a radial dead zone (initial 18%), hysteresis for walk/run (initial enter 78%, exit 65%), and four-direction dominant-axis selection compatible with existing collision and clips. These values are provisional tuning, not measured user preferences. Full analog/diagonal movement would require a separate collision, animation and speed review. Keep tap-to-move as a secondary option when the joystick is inactive, and retain contextual interactions. Joystick input cancels queued navigation; release, cancel, lost capture, reset, blur and visibility loss stop further steps. Let the current tile interpolation finish rather than teleport or mutate save position. No pinch or camera changes.
- Test held movement, dead zone, direction changes, walk/run thresholds, release and interrupted touch, multi-touch, collision at water/buildings/boundaries, keyboard/tap regression, desktop/mobile viewport and no external requests. Benchmark actual screen coverage and readability; do not claim a 360-degree movement engine or finished art.
- Current implementation status: design only; no runtime changes, generated artwork, visual approval or deployment in this checkpoint.


## Owner reference — mobile HUD and contextual action controls (2026-12-05; orientation policy revised below)

The supplied landscape gameplay mockup supersedes the earlier recommendation to omit a permanent action-button cluster. It is a visual direction reference, not an approved map, inventory, economy, date, stamina, level or artwork specification. Preserve the existing PSL-02 geography and camera calibration. No stamina system or fictional resource indicators are introduced.

- Support both portrait and landscape on mobile and tablet. The owner superseded the earlier landscape-only proposal; no forced rotation, portrait pause gate, or orientation lock. See the adaptive HUD specification below.
- Layout: character/status top left; existing day/resource counters or verified time/currency top right, small minimap at upper right; left thumb virtual joystick; compact lower-center horizontal tool hotbar; right thumb primary contextual action (hand/selected tool), run toggle or held sprint button, and inventory access only if backed by a real applicable inventory. No visible fake health/stamina bar, unverified clock, currency or level. Preserve focus-visible labels, 44 CSS pixel minimum action targets where feasible and readable spacing. Test short landscape viewports and both device rotations, not just a large mockup. Move debug controls outside gameplay.
- Explicit run control replaces analog-threshold running as the default proposed HUD behavior; joystick direction uses existing four-direction collision/animation contract. Joystick movement and right-side controls can be touched concurrently, but release/cancel/blur/orientation changes clear all input state and avoid ghost movement. No diagonal speed bonus or unsupported clips.
- Primary action resolves the adjacent facing tile through the existing interaction dispatcher, selecting a valid contextual action based on the chosen tool and target. Preserve object taps as optional navigation and desktop E/Shift. Existing pilot supports hand, hoe and watering; use functional slots first. Other pictured tool types (sickle, axe, fishing rod, milker and grass-related equipment; additional pickaxe-like icon requires identity review) remain future/disabled only if a clearly labeled review mode needs them. Do not create unsupported game mechanics or placeholder live inventory buttons.
- Render all HUD artwork as individual original assets; no slicing from the mockup. Match warm wood, cream linework and muted translucent controls while ensuring contrast on busy terrain. Existing game state is authoritative. Revise QA fixtures for both orientations, concurrent action input, live rotation, lost capture, safe areas, and desktop/tap regressions. Test Android Chrome and physical iOS Safari separately.
- Implementation, assets, browser QA, physical-device QA and deployment remain NOT RUN. Reference received from owner; no raw reference image published by this documentation change.


## Adaptive HUD — portrait and landscape (owner direction 2026-12-05)

The owner withdrew forced landscape. Both orientations must provide complete gameplay; rotation must reflow one HUD and camera without resetting game state. No separate gameplay engine, map, save, duplicate asset set or orientation-specific mechanics.

Reference review (2026-12-05): Mini Mini Farm (https://apps.apple.com/us/app/mini-mini-farm/id1534460779?platform=ipad) and Farm Land (https://apps.apple.com/id/app/farm-land-farming-life-game/id1563700162) inform compact casual farming interactions; Stardew Valley's mobile control options (https://stardewvalleywiki.com/Mobile_Controls) inform optional tap navigation, virtual joystick and contextual tool selection. Apple game controls and adaptive layout guidance (https://developer.apple.com/design/human-interface-guidelines/game-controls and https://developer.apple.com/design/human-interface-guidelines/designing-for-games/) inform thumb reach and safe touch targets. MDN viewport orientation and env() documentation (https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/orientation and https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env) inform web layout. These are interaction references, not permission to copy proprietary art.

- Portrait: compact status at top left and minimap at top right; keep the central world unobstructed. Bottom control dock: selected tools on a compact horizontal hotbar above a movement/action row; joystick left, contextual action right, separate run toggle adjacent. Inventory access only when functional. Show three currently supported tools (hand, hoe, watering); expand to a paginated/scrollable tool row when other tools are implemented. No fake currency, stamina, level or weather. Initial sizing: 96–112 CSS px joystick, 56–64 primary action, 44–48 secondary and tool targets; these are design candidates to validate against 320/360/390/430 CSS px widths and safe-area insets. On short screens compact text and secondary indicators before reducing touch targets.
- Landscape: use the owner's landscape mockup composition, joystick and actions at opposite lower corners, centered hotbar, existing top HUD. Keep the same actions and state as portrait. Tablet and touch-enabled desktop use available dimensions and input capability, not device names.
- Use one DOM/control tree, CSS grid/flex and orientation/aspect media queries. Handle safe areas with env(), dynamic viewport and actual canvas bounds. Avoid stretching canvas or automatically changing camera angle, actor world height or world geometry. Start with the existing portrait/landscape camera calibrations (360×480 and 640×360 world px); measure gameplay viewport and choose aspect-correct camera framing; preserve 58 world-pixel actor height and 25-degree reference. Never expose planning-only regions. No pinch or manual zoom.
- Resize/rotation cancels pointer capture, joystick, held sprint and queued navigation safely; current tile settles normally, player/world state and selected tool persist; resume immediately in either orientation. No reload, portrait overlay, orientation lock or pause requirement. Desktop WASD/Shift/E and secondary tap-to-move stay available. Pointer IDs isolate simultaneous movement and action; no input leaking through HUD.
- QA: 320×568, 360×800, 390×844, 430×932 and corresponding landscape viewport tests; include tablet and desktop. Check safe area, zero overflow, action and tool reachability, map/actor visibility, world-scale consistency, rotate both ways with active input, simultaneous controls, collision, tap and keyboard regression, browser errors and zero external requests. Physical iOS and Android review remains required. Do not claim portrait is implemented until actual runtime evidence.
- Status: researched design decision only; implementation, art and deployment pending. Supersedes landscape-only gate in earlier proposal. No new runtime or deployment changes in this checkpoint.
