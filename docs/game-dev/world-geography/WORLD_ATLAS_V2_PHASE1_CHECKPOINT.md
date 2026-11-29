# Unified Bandung V2 — Phase 1 checkpoint
Status: QUOTA_BASELINE_VALIDATED; GRID NOT BUILT; NO RELEASE.

BPS Kota Bandung Dalam Angka 2024, Table 1.1.1 pp.12–13 (data 2023) provides 30 district areas, sum 167.31 km²; three-district seed area 16.26 km². Registry readback: 30/151, V1 slots 52. Exact integer hundredths of km²; target round(111×16731/1626) = 1142. Unconstrained largest remainder yields 110 for the three initial districts; constrained allocation keeps Regol 29, Lengkong 39, Bandung Kidul 43 =111, distributes 1031 to the remaining districts by largest remainder. Tie-breaking stable by district ID. All quotas exceed V1 minima and village count, seed deviation within policy. Nominal 600×300m remains reference only; effective quota density 0.146506 km² per slot. Actual V2 counts intentionally null.

## Existing 295 candidate audit
{
  "topology": {
    "cells": 295,
    "uniqueCoords": 295,
    "duplicateCoords": 0,
    "components": 1,
    "internalEmptyCells": 0,
    "bounds": [
      -16,
      -21,
      19,
      7
    ],
    "boundingBoxCells": 1044,
    "pass": true
  },
  "disconnected_districts": [
    {
      "id": "bdg/bandung-kidul",
      "components": 2
    }
  ],
  "disconnected_villages_count": 4,
  "quota_failures": 27,
  "river_core": {
    "pass": false
  },
  "reference_mask": "NOT_AVAILABLE_NOT_TESTED"
}

Enclosed holes and open internal gaps are distinct: exterior flood fill alone cannot detect the latter. Independent geographic city mask coverage is mandatory in Phase 2. Bounding-box density is diagnostic, not a geographic acceptance criterion.

## Tests
- PASS: solid mask passes
- PASS: interior deletion fails
- PASS: duplicate coordinate fails
- PASS: disconnected land fails
- PASS: open notch detected against independent mask
- PASS: region split fails
- PASS: wrong quota fails
- PASS: river core passes
- PASS: Gang river intrusion fails
- PASS: missing river predecessor fails
- PASS: largest remainder stable tie
The actual pure JavaScript functions were executed in an isolated JS environment before commit; Node CLI execution on Server 7 not yet run. Reproduce with node docs/game-dev/world-geography/build-v2-foundation.mjs. No browser/Next/release QA claimed.

## Geometry
Repository manifest records official WFS cache with 151 features claimed by prior work, 1,350,088 bytes, SHA256 ed56a70a45a29d1ecd52d83320549e34309c0613cf07b3207b238e0bf1886dae, license not specified. Raw cache not in repository; accessible boundary summary has 18 villages. Historical GitHub polygons have no detected license. OSM relation 13290062 is a city-boundary candidate (ODbL, verify and attribute); direct OSM and WFS fetch in current container failed DNS. Do not republish raw unlicensed geometry. Need licensed city/district/village boundary or lawful derived mask; no guessed rectangle presented as completed geography.

## Next
Build independent contiguous mask from licensed geometry, check anchors and coverage, then quota-constrained partition. Keep 295 historical intact. No artwork, runtime, save, DB, deployment changes. Main policy 9ba371bd933f928edb8212284b3646bc6497ccaf.
