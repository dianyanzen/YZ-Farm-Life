# Collision and Navigation Report

Measured on 12 December 2026 by `tools/asset-factory-v4/world/audit-spatial.mjs`, using source base `12ffc2ca9d63b1839742a3070f476d3c18f989ab`. All source hashes are recorded in [the placement audit](ASSET_PLACEMENT_AUDIT.json).

## Shared game model

The field has 512 tile centers: 161 blocked, 351 reachable from the actual new-game spawn. All 48 farming cells retain at least one reachable neighbor. Routes to the six selected service/door positions are reachable and resolve the actual model action with the documented facing direction:

| Destination | Approach tile | Facing | Steps from (12,10) | Actual context |
|---|---|---|---:|---|
| Home | (5,5) | up | 12 | door |
| Shed | (11,5) | up | 6 | door |
| Nursery | (8,6) | up | 8 | nursery |
| Faucet | (2,7) | down | 13 | irrigate |
| Feeder | (22,14) | up | 16 | feed-chicken |
| Nest | (20,12) | down | 10 | collect-eggs |

These paths use `model.areaBlocked` at the actual morning state. NPC occupancy, later schedules, mouse/touch picking, continuous actor interpolation and room save behavior require live tests. The nest approach deliberately uses its north side; its south neighbor is inside the coop footprint. An arbitrary fixed neighbor would produce a false unreachable report.

## HD Canvas fixture

The inherited HD lab's independent tile profile reports 797 reachable centers, 355 blocked centers, 48 reachable farm cells, 13/13 reachable targets, 35 source footprints outside the planned road/water/deck envelopes and no footprint overlaps. Its 30 navigation-only footpath tiles avoid blocked cells and farming cells, pass both building frontages and join the riverbank road. They are QA waypoints; they are not a painted extra path.

The fixture renderer also uses subdivided water/deck boundary geometry and solid sprite sampling. This source tile audit cannot prove that every continuous edge of a found path is safe. Reuse the existing runtime swept-collision checks and capture live movement along the route. A source mask result must never replace G10-G12 runtime evidence.

## Collision contract for the Banana candidate

Keep the Legacy first banana's blocked tile (14,4), equivalent to [280,80]-[300,100] logical pixels, independent from its 37.52x36.18 PNG canvas. Keep the ground point (288,100) and source depth 1080. Animate leaves without enlarging physical collision. The second banana is perimeter scenery at (90,324), not evidence that its canopy should become another solid tile. The [candidate contract](../../tools/asset-factory-v4/world/banana-spatial-contract.json) records these distinctions.

## Validator checks

`node tools/asset-factory-v4/world/test-spatial.mjs` verifies the real source paths/contexts and rejects invalid scale, non-cardinal built orientation, canopy-as-collision substitution, self-intersecting polygons and disconnected negative-case navigation. This is a source-validator test, not a rendered physics or input test. Schema structure and geometry logic are separate: the JSON schema describes fields, while the validator checks a focused subset of geometric rules.

Remaining checks: live WASD/arrows, mobile D-pad and touch, movement release/reversal, bridge/canal banks, object foreground/background crossing, scheduled NPC occupancy, all scene/room transitions, and candidate sprite ground/footprint agreement. No collision migration is made by this report.
