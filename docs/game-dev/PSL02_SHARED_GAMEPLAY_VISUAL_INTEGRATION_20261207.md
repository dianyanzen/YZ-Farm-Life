# PSL-02 HD shared gameplay and visual intake — 7 December 2026

Status: candidate / NOT ADMITTED. Implementation checkpoint 962ee4e57e65b2c564e71825284cafaaf5739541, PR #29. No deployment or production save migration.

## Shared gameplay

The production model retains its existing location, facing, tool ownership, sleep authorization, statistics, time, poultry and save contracts. A shared pure crop module implements the original hoe/seed/water/harvest transitions, four-harvest lifetime, irrigation watering and weather-dependent next-day growth. The standalone HD lab uses an exact embedded copy of that module and the existing farm projection; the terrain regression suite checks source equality to prevent drift. HD movement remains display-space and canonical crop records are projected for rendering. The lab remains anonymous and temporary; it does not run the complete GameState/FieldEngine or authenticate.

The extracted pre/post Legacy function bodies were compared in an isolated JavaScript runner with fixture implementations of surrounding guards: 2,981 cases matched, covering crop stages, seeds, harvest counts, wetness, tool possession, irrigation and weather. Exact candidate core executed 78 checks, with 19 clear footprints, 48 reachable farm plots, 13 targets and 30-tile conflict-free path. Native Node, TypeScript and browser suites NOT RUN. This is not full runtime parity.

## Individual artwork and clean HUD

Six candidate owners use full-frame, aspect-preserving art and alpha-bottom placement with existing fallback: FRM-09 nursery, LST-13 compost, VEG-01-v2 banana, LST-06 feeder, PSL02-WO-398 north bench and PSL02-WO-399 south bench. The latter four bindings are explicit candidate decisions, not inferred equivalence for all unmatched masters. The previous 251-row metadata audit is historical at ddbb122e; its two direct matches do not include this new explicit mapping. No new collision footprint, path, geography, NPC or economy changes. Visual scales remain provisional.

The lab removes the minimap and floating player name/menu, moves status and menu into dedicated rows, and retains touch controls. Browser smoke now asserts six candidate loads, canonical harvest identity and HUD placement. Desktop/mobile portrait/landscape screenshots, actual PNG decode, input reachability and visual approval remain outstanding. Bench and feeder art is linked to existing scene objects; this does not implement seating or poultry gameplay in the lab.

## Next gates

Run node tests/game-hd-farm-shared.mjs, npm run test:game:terrain, npm run typecheck, existing Legacy stage1/starter/save suites, and the scoped desktop/mobile Tester smoke against the exact candidate. Check catalog regeneration and asset publication rights; do not admit artwork or promote Official without applicable gates. Remaining gameplay work includes interior entry/exit, storage, inventory, fishing, poultry and shared runtime movement/animation. Keep original saves and canonical coordinates.
