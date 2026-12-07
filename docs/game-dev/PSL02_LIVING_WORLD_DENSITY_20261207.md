# PSL-02 living world density upgrade — 7 December 2026

Candidate only, PR #29. Add 33 independent masters to the 14 existing candidate bindings (47 total). Seven additional trees and ten solid props use individually authored 1x1 footprints; sixteen low landscape details are passable and do not create collision. Existing objects, farms, roads, river, footpath, targets, HUD, NPCs, save schema and mechanics are unchanged. The new collision mask intentionally removes 17 walkable tiles; all remaining open tiles remain connected. Tree canopies fade locally when hiding the actor. Actual placement, visual quality and scale require desktop/mobile review.

| Asset | Owner | Kind | Tile | Internal visible cap |
|---|---|---|---|---|
| VEG-10 | shade-west | tree | 3,7 | 58×61 |
| VEG-04 | guava-west | tree | 7,2 | 45×49 |
| VEG-05 | coconut-west | tree | 2,18 | 42×64 |
| VEG-06 | papaya-west | tree | 10,17 | 33×49 |
| VEG-07 | rambutan-north | tree | 28,2 | 48×52 |
| VEG-08 | jackfruit-east | tree | 45,2 | 48×53 |
| VEG-03-v2 | mango-south | tree | 31,16 | 54×58 |
| HOM-10 | porch-bench | prop | 1,5 | 18×14 |
| HOM-14 | laundry-rack | prop | 6,3 | 19×25 |
| SHD-08 | fertilizer-sack | prop | 13,2 | 12×14 |
| SHD-09 | seed-sack | prop | 14,2 | 11×13 |
| SHD-10 | shed-crate | prop | 11,6 | 16×13 |
| FRM-17 | scarecrow | prop | 1,11 | 16×28 |
| FRM-18 | wheelbarrow | prop | 10,8 | 19×15 |
| WRG-20 | warung-bin | prop | 36,6 | 13×16 |
| LST-07 | chicken-waterer | prop | 39,16 | 13×15 |
| LST-11 | straw-bundle | prop | 35,15 | 18×13 |
| VEG-18 | jasmine-yard | soft | 1,4 | 14×13 |
| VEG-19 | hibiscus-yard | soft | 5,4 | 14×15 |
| VEG-20 | bougainvillea-yard | soft | 6,1 | 18×16 |
| VEG-11 | low-shrub-west | soft | 1,7 | 16×9 |
| VEG-13 | flower-shrub-warung | soft | 30,6 | 16×14 |
| VEG-14 | fern-river | soft | 27,8 | 15×11 |
| VEG-15 | taro-river | soft | 27,12 | 14×13 |
| VEG-17 | reed-river | soft | 27,16 | 18×16 |
| VEG-16 | grass-farm-edge | soft | 1,15 | 12×8 |
| VEG-21 | wildflower-north | soft | 29,4 | 13×10 |
| VEG-22 | moss-river | soft | 27,10 | 12×5 |
| VEG-23 | fallen-leaf-yard | soft | 5,6 | 7×4 |
| DEC-15 | banana-leaf-east | soft | 43,6 | 12×6 |
| WAT-06 | river-pebble | soft | 18,14 | 10×6 |
| DEC-01 | small-stone-west | soft | 10,10 | 9×5 |
| FRM-20 | farm-weed | soft | 1,16 | 12×9 |

All new images reference exact production manifest Git blobs, with a unique owner and file. The runtime uses existing hash, dimension, alpha-pivot, aspect-ratio and fallback logic, plus camera-based lazy intake, a serialized two-at-a-time decode queue and suppression of micro-plants near authored landscape details. The explicit all-owner preload is QA-only. No browser test, source-byte decode, performance benchmark or deployment is claimed. Isolated exact edited core: 78 checks, 36 clear footprints, 797 reachable tiles, 355 blocked tiles, 25171 route steps, 3188 directed edges, 48 plots, 13 targets, 30-tile footpath. Inline JS syntax compiled. No expansion beyond PSL-02.

Next: scoped native/browser QA, visual screenshots and catalog/rights review before Tester; then material/architecture integration, functional animal and ambient effects, interior and game parity. Do not use an image of crops or poultry to imply gameplay already exists.
