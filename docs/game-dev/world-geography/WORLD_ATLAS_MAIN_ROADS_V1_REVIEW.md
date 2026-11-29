# Main Road Network V1 — review candidate

Owner authorizes real-inspired main roads and later fictional local roads, including adaptation of core scenes. Atlas blob unchanged 92e3761ac4a368099c631ea083937a126a0a5626; water V3.2 blob unchanged e63abb8b5cd8dee0c7651792b9844cb555710815. Road design roles are game classifications, not a claim of legal road classification. References: RTRW 5/2022, RDTR 29/2024, provincial UPTD3, OSM partial geometry (Regol/Lengkong/Bandung Kidul), © OpenStreetMap contributors ODbL. Non-covered roads are hand-selected corridor waypoints and schematic routing. BKR shifted to northern edge of PSL-01 as game adaptation; Soekarno-Hatta southern part of PSL-02/03; Pasir Salam–Sukaati is real local tertiary access, not classified as legal arterial. Actual junction and grade-separation geometry requires further review. 101 co-location cells are candidates, not 101 bridges. Curves through explicit shared normalized nodes; port positions vary; water overlay preserves all old route cells/terminals and legacy seam positions. 72 existing V1 connections unchanged. Future fictional roads must connect all 1,142 slots, not every grid to all four neighbors.

## QA
Positive + 6 negative checks executed in isolated JS; HTML embedded payload parsed and verified. Browser, Node CLI, runtime collision/portal/save, exact geographic survey and deployment not run. No runtime, assets, DB or save changes.

```json
{
  "roads": 14,
  "road_slots": 322,
  "unique_road_seams": 337,
  "route_seams": 352,
  "frontiers": 11,
  "junction_cells": 43,
  "shared_edges": 15,
  "road_network_components": 1,
  "districts_touched": 29,
  "districts_not_touched": [
    "Antapani"
  ],
  "water_routes": 17,
  "crossing_candidate_cells": 101,
  "playable_affected": 4,
  "legacy_edges_preserved": 72,
  "local_network": "DEFERRED",
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN"
}
```
- broken seam: PASS (seam mismatch)
- invalid point: PASS (invalid geometry)
- missing legacy edge: PASS (legacy edges)
- junction mismatch: PASS (junction mismatch)
- water core port: PASS (seam mismatch)
- missing core: PASS (slot inventory)

## Pasirluyu adaptation
- PSL-01 (pasar): R02, R14; SCENE_ADAPTATION_REQUIRED_BEFORE_RUNTIME
- PSL-02 (field): R01; SCENE_ADAPTATION_REQUIRED_BEFORE_RUNTIME
- PSL-03 (gang): R01, R14; SCENE_ADAPTATION_REQUIRED_BEFORE_RUNTIME
- PSL-04 (sungai): R14; SCENE_ADAPTATION_REQUIRED_BEFORE_RUNTIME

Road classes, corridor names, core positions and crossing markers are candidates pending review. Main road network only; no forced coverage of each cell or district.
