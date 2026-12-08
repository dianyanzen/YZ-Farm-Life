# PSL-02 HD Asset, Placement and Experience Audit — 8 December 2026

## Scope and evidence

This audit covers the isolated anonymous PSL-02 HD Tester slice on source commit `feb25a54a6d09799c961bd4154053940a9728e1e`, consolidated from 25 commits made after the merged PR #29 tree. It does not describe the canonical Legacy game as replaced, and it is not a production release approval.

Evidence is in [`evidence/psl02-audit-20261208/`](evidence/psl02-audit-20261208/): desktop and mobile gameplay, the scale-lab screen, the complete browser report and five labeled contact sheets that display all 251 isolated production-master candidates. The contact sheets support a first visual triage. They do not establish final art approval, per-asset in-world scale, or placement approval.

## Current verified state

| Area | Result | Evidence and limits |
|---|---|---|
| Base consolidation | PASS on this review branch | Latest fetched `origin/main` was `438077045a194b398b2ee6e647f41f225fa0adbd`; the 25 commits after the PR #29 checkpoint replay cleanly. This branch has not yet been merged. |
| Full `qa:check` | PASS | Typecheck, offline security, 4,017 media index, 14 category indexes, game/unit/browser UI suites, Phaser room UI, public catalog and lint passed. Lint: 0 errors, 58 warnings. |
| PSL-02 farm logic | PASS | Shared Legacy crop rules; 48 stable plot IDs; 48/48 reachable; hoe, plant, water, three rest days and harvest; four crop stages and save-state immutability in model tests. The static Tester session itself is temporary and does not prove persistent player saves. |
| Navigation and collision | PASS for sampled/tested paths | 797 reachable tiles, 13 interaction targets, 30-tile home footpath, continuous bridge/path checks, 1,077 river and 512 deck collision segments; transparent sprite areas remain walkable. Automated coverage is not an exhaustive human walk on a physical phone. |
| Mobile controls and camera | PASS in browser emulation | Portrait `390×844` and landscape `844×390`; W/A/S/D, touch release/cancel/slide, no horizontal overflow, complete field from center, eight boundary crossings at stable scale. Actual iPhone review remains pending. |
| Irrigation presentation | PASS as a connected visual/gameplay slice | River intake → bank riser → tank → tap → channel is connected in scene geometry; seven independent irrigation art roles, all outside the 48-cell bed; real open/close interaction changes moisture and preserves wet crops. This is not a hydraulic simulation. |
| River animation | PASS within authored visual boundaries | 56 samples, downstream direction, clipping inside water, bank untouched, rock foam and reduced-motion behavior checked. |
| West boundary | PASS for this pilot only | 15 desktop and 15 mobile samples: visible bank matches collision, road approach remains open, foliage may overhang without extending solid footprint. Other edges still need review. |
| Runtime package | PASS as isolated static Tester | 51 individual PNGs plus 9 surface materials packaged as 60 files. 100,818,829 source bytes became 2,296,820 runtime bytes while preserving visible geometry and material seams. Zero off-origin requests, zero console errors, zero NPC actors. This package is not the canonical runtime. |
| Asset-scale lab | PASS as a review tool | 251 candidates selectable/filterable and compared with a 58 world-pixel A01 reference without overflow. This proves the lab works; it does not mean all 251 scales are approved. |

## Asset-by-asset status

- The production-master manifest contains 251 distinct candidates. All are enumerated individually in [`PSL02_ASSET_DISPOSITION_20261208.json`](PSL02_ASSET_DISPOSITION_20261208.json) and shown in the five contact sheets. The initial visual scan confirms a useful range of coherent Sundanese farm, home, river, vegetation, livestock, food and interior objects. Several categories belong indoors or to future gameplay and should remain out of the outdoor scene until they have an owner and behavior.
- The manifest still has `runtimeFile: null` for all 251 entries. It records 250 `REVIEW_REQUIRED` placements and one `UNRESOLVED_NO_RUNTIME_SLOT`. Final `displaySizeWorldPx`, `footAnchor` and `zDepth` are not assigned across the candidate set. Therefore none of the 251 should be called production-integrated solely because it appears in the lab.
- The isolated tester admits 51 object candidates and 9 surface materials. Their source hashes, PNG decode/RGBA, alpha bounds, uniform display scaling and edge seams pass automated checks. The scene uses 34 authored objects and 18 scenery anchors; 13 interaction targets are tested.
- The most important remaining review is not generating more objects. It is assigning each candidate a functional owner, zone, interaction, collision footprint, intended scale against A01, foot anchor, draw depth, and evidence. The scale-lab builder generated a provisional A01-relative size suggestion for all 251 entries using 15 asset-ID classes; suggestions are labeled by basis in the matrix. These are calibration starting points, not approved runtime dimensions. Final in-game values require per-class decisions (trees, furniture, crops, props, walls and tiling materials cannot share one arbitrary scale rule).

## Visual and spatial review

The screenshot reads clearly as a farm: the bamboo house and shed identify the home/work zone; the 8×6 rectangular plot bed is unmistakable; paths and targets remain accessible; tree and shrub species add regional character. Relative to the provided rich reference, the current frame still has a broad uninterrupted grass field, scattered objects without enough visual grouping, weak connected yard edges, and sparse peripheral storytelling. The central open area is not yet visually justified as a purposeful work or gathering space. The candidate is playable and coherent, but still feels like a pilot rather than a finished living map.

Use connected zones instead of filling every tile:

```mermaid
flowchart LR
  House[House and porch] --> Yard[Clear yard and walking path]
  Yard --> Shed[Shed and tool storage]
  Yard --> Field[48-cell crop bed]
  Field --> Channel[Garden channel outside bed]
  River[River intake] --> Tank[Raised tank]
  Tank --> Tap[Player-operated tap]
  Tap --> Channel
  Coop[Coop] --> Nest[Nest and eggs]
  Coop --> Feed[Feeder and waterer]
  Edge[Planted banks and species clusters] -. frame routes, never block them .-> Yard
```

Prioritize: connect doors to clear footpaths; cluster compost/wood/tools by the shed; group coop, nest, feeder and waterer into one working enclosure; keep crop bed square and unobstructed; place a few species-specific trees and low plants on the river and boundary edges; reserve a clear central yard. Add a candidate only when its function or environmental role is evident. Avoid repeating the same fence, rock strip or flower asset as filler.

The desktop screenshot also shows that the environmental density and composition have not reached the owner reference yet. The game's HUD must still follow the current `AGENTS.md` contract; the reference image's minimap and floating status card are not authorization to restore those overlays.

## Legacy parity and Harvest Moon comparison

| Experience | PSL-02 HD slice now | Legacy / Harvest Moon benchmark | Remaining work |
|---|---|---|---|
| Farming loop | One complete outdoor crop cycle, shared crop rules, 48 cells | Legacy retains the wider authoritative game and save; Harvest Moon's core loop also connects crops to a broader farm life | Port the reviewed HD field into the canonical runtime without splitting inventory, crop IDs, economy or save state. |
| House and shed | Exterior art and temporary Tester rest shortcut | Legacy owns room transitions, bed sleep and tool storage | Implement the documented canonical door/bed/rack contracts and verify round-trip saves before replacing any Legacy route. |
| Living world | Environment objects, dynamic river, plants and test-only zero NPC actors | Harvest Moon materials emphasize villagers, animals, friendships, festivals and exploration | Do not add NPCs in this phase; activate approved environmental behavior and livestock only when interactions and animation are ready. |
| Long-term life | No persistent profile in this anonymous static slice | Legacy includes existing social, fishing, livestock, market, progression and save systems; Harvest Moon pairs farm growth with community/life milestones | Make feature-parity a checklist against the actual Legacy runtime. Current browser smoke is not proof of full-game parity. |
| Visual language | Rich individual HD candidates but mixed categories and unfinished composition | Benchmark is a readable, authored rural world whose props support functions and place identity | Calibrate each accepted asset against the 58 px actor and its footprint, then compose by zone and traverseable route. |

Harvest Moon is a family of games, so this comparison uses Natsume's published feature descriptions as a genre reference rather than copying any one title. Official descriptions highlight crop and animal care, farm expansion, towns and villagers, friendship/relationships, festivals, exploration and life milestones ([Skytree Village / Lost Valley](https://www.natsume.com/current_game/games/hmCB/index.html), [The Winds of Anthos](https://www.natsume.com/news/news_pdffiles/pid_330_HMTWOA_Fs.pdf), [Home Sweet Home](https://www.natsume.com/news/news_pdffiles/pid_373_HM-HSH-SE_DigitalPre-order%20Announcement_Final.pdf)). PSL-02 currently proves only the small-farm crop loop and a connected visual environment; it does not yet match the broader social/life experience.

## Code and integration review

Good reuse: PSL-02 shares `farm-rules.cjs`, canonical crop projection and stable plot identity; tests assert the actual 48-cell model, not a hand-authored substitute. Image optimization is deterministic and hash-checked. Collision, rendering, scale review and browser evidence are separated.

Integration boundary: the playable scene remains a static HTML Tester package under `experiments/pasirluyu-hd-vertical-slice/tester-lab/`. It is not yet the canonical Phaser/Next game route. Avoid further one-off gameplay implementations. The next code step should move the proven layout and presentation into the existing runtime while calling the shared model and preserving the Legacy save adapter, rather than growing a second engine.

## Decision and next steps

- **Playable evaluation candidate:** PASS.
- **Visual acceptance against the owner reference:** NOT YET; composition is still sparse and owner sign-off is absent.
- **Per-asset final scale and placement:** BLOCKED for 250 candidates pending real world-size, anchor, depth and zone assignments; one candidate has no runtime slot.
- **Legacy-equivalent HD game:** NOT YET; indoor parity, persistent saves and broad Legacy systems are not proven in the static Tester.
- **Production / Official readiness:** NOT APPROVED. Keep the Tester experiment isolated until owner visual review and applicable release gates.

Next actionable work: finish a 251-row asset disposition matrix; improve the environment through purposeful zone clusters and boundary transitions; integrate the accepted scene into the canonical renderer with Legacy state; then capture real desktop/iPhone visual comparison and request owner art approval. Do not increase the catalog count to compensate for weak composition.

## Follow-up: purposeful living-map composition

The audit branch was consolidated into `main` by PR #31 at `6e19cc39273a2ad95ec96a20b5f16c93a4575fd6`. A clean follow-up branch adds 12 deterministic placements using existing, hash-verified master candidates. The scene now has 30 total scenery anchors across five purpose-labeled zones: house garden (7), west boundary (5), working-field margin (5), riverbank habitat (9), and east orchard edge (4). No new source art, NPCs, gameplay entities, collision changes, or procedural art were added.

The smoke test checks every new anchor against building and farm footprints, interaction targets, the home footpath, road, river and bridge clearances. All 12 pass; the west route remains open; all 48 plots remain reachable. Candidate loading now tracks all repeated owner anchors so an image is fetched when any instance enters view. Updated screenshots and the complete report are in [`evidence/psl02-audit-20261208/`](evidence/psl02-audit-20261208/).

The optimized build and browser smoke pass on this branch: desktop crop loop, mobile portrait/landscape controls, 78 core checks, 0 console errors, 0 off-origin requests, and 0 NPCs. This remains an anonymous static Tester experiment. The screenshot shows improved grouping but still large grass areas and incomplete zone dressing; visual acceptance against the owner reference is still pending. The 251-row matrix is unchanged: only the 60 candidates admitted to the isolated Tester are packaged, and this pass does not approve all scales or placements.

## Later camera and scale correction — 8 December 2026

The previous fence placement described above is superseded by [`PSL02_CAMERA_SCALE_REMEDIATION_20261208.md`](PSL02_CAMERA_SCALE_REMEDIATION_20261208.md). The current manifest has 256 masters; the isolated Tester loads 54 object candidates plus 9 surface materials. This correction fixes the visible north/west garden fence and uses the renderer's 29 px visible character scale. The 251-row disposition matrix remains a historical checkpoint and is not a complete listing of the later masters.
