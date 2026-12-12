# PSL-02 Environment Audit

Audit date: 12 December 2026. Source base: `12ffc2ca9d63b1839742a3070f476d3c18f989ab`. This report executes the existing game model and placement modules. It does not claim a current browser walkthrough or owner visual approval. Runtime screenshots and recording from the Lead Integrator must be reviewed before closing visual findings.

## Measured baseline

| Measurement | Shared Legacy model | Inherited HD Canvas fixture |
|---|---:|---:|
| Grid | 32x16, 20px tiles | 48x24, separate display profile |
| Reachable tile centers from spawn | 351 | 797 |
| Blocked tile centers | 161 | 355 |
| Canonical/display farm cells | 48 | 48 |
| Farm cells with reachable approaches | 48 | 48 reachable cells |
| Selected Legacy actions / HD fixture approach targets | 6/6, actual action context checked | 13/13 tile targets |
| Scenery placements / object footprints | 176 scenery instances | 35 object/farm footprints |
| Source footprint overlaps | Not inferred from PNG canopy | 0 |

The six Legacy checks route from the actual spawn to home, shed, nursery, faucet, feeder and nest. They call `getActionContext` at the destination/facing pose. A reachable neighbor alone is insufficient to establish interaction. The HD fixture result runs its own source tile audit; the renderer has additional continuous collision geometry and requires browser tests.

## Zone findings

| Zone | Source-backed observations | Review or corrective task |
|---|---|---|
| House and porch | Home entrance is reachable in 12 tile steps; selected pose resolves `door`. Home ground threshold is shared across facade/roof layers. | Inspect roof overhang, landing and accessible entrance in actual camera; avoid drawing the historical extra front-house path. |
| Shed | Entrance reachable in 6 steps; pose resolves `door`. Storage remains a room interaction. | Inspect player-relative doorway and clear carrying route; verify room transition separately. |
| Nursery | Reachable in 8 steps; pose resolves `nursery`. Source nursery is a separate blocked cell. | Retain clear service approach and distinguish nursery seedlings from the 48 farming cells. |
| Farm | 48/48 cells have reachable adjacent action positions; farm identity remains canonical 8x6. | Confirm crop/soil readability at actual zoom and no sprite foliage obscures contextual targets. |
| Faucet, tank and irrigation | Selected faucet pose reachable in 13 steps and resolves `irrigate`. HD lab places separate tank/tap/intake assets. | Test open/close moisture persistence and full physical/visual water chain in Docker; hydrology remains a game abstraction. |
| River and banks | HD source uses cubic water/deck centerlines; shared Legacy field has a separate canal/bank drawing contract. | Do not transplant the HD river collision into Legacy; inspect curved bank feet and crossing continuously. |
| Roads and junctions | Source road-center tests overlap 3 blocked Legacy cells: home threshold (5,4), shed threshold (11,4), and western boundary (1,14). | Thresholds are expected endpoints; inspect the western boundary contact visually before altering it. These are review candidates, not established path failures. |
| Bridge and east exit | HD fixture has a reachable bridge/east target; Legacy field and river scene differ. | Test the actual chosen Phaser route and port; the fixture cannot prove cross-scene parity. |
| Fences and natural boundary | 31 scenery anchors lie outside the 640x320 rectangle, mostly bottom/east perimeter decorations. | Preserve intentional edge framing; verify no invisible barrier or full-canopy collision. Do not auto-clamp anchors into the playable field. |
| Trees and banana | First Legacy banana at (288,100), scale .67, full PNG display 37.52x36.18; physical tile (14,4). Second banana at (90,324), scale .66 frames the southern edge. | Integrate V3.1 only at explicit candidate instances with source-matched scale/depth. Inspect side silhouette, fruit, bottom contact and native pixel density. |
| Poultry, warung and service objects | Feeder and nest selected poses are reachable and resolve the correct model contexts. Other scheduled NPC dynamics are outside this static pass. | Run live service interactions, walking around furniture and actor occlusion. |
| Empty areas and density | 176 existing scenery instances; the count includes layers, shadows and decor. | Density percentage cannot be inferred from instance count. Review full-map screenshot, activity routes and negative space before adding foliage. |

## Evidence and limits

- [Actual-source placement report](ASSET_PLACEMENT_AUDIT.json) stores source hashes, tile masks, routes, actions and measured PNG canvas dimensions for all 176 instances.
- [Legacy source geometry overlay](../../tools/asset-factory-v4/world/evidence/legacy-spatial-source-overlay.svg) and [HD fixture source overlay](../../tools/asset-factory-v4/world/evidence/hd-fixture-spatial-source-overlay.svg) show derivation, not rendered game artwork.
- Historical 7/8 December screenshots and audits remain historical; no screenshot is relabeled as a new V4 Docker result.
- Current style approval, actual full-map visual assessment, mobile hardware performance, collision walkthrough and owner approval remain open.
