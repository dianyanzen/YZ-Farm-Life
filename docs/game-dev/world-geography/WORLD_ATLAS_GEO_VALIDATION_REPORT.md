# World Atlas Geographic Validation Report — 18 villages

Run 29 November 2026. Commands:

```text
python docs/game-dev/world-geography/three_districts.py
python docs/game-dev/world-geography/audit.py
python docs/game-dev/world-geography/enrich_candidate.py
python docs/game-dev/world-geography/validate.py
python docs/game-dev/world-geography/report_three_districts.py
```

The scripts downloaded Bandung Geodata WFS (151 polygon features; 18 selected) and OSM API map tiles into an external temp cache. Official WFS checksum and OSM tile checksums are in `world-geography-source-manifest.json`. Only derived data is committed for official polygons because the dataset license is not specified; OSM-derived data is attributed to © OpenStreetMap contributors, ODbL 1.0.

| Check | Result | Limit |
|---|---:|---|
| Official WFS village polygons | 18/18 valid | Technical verification remark 2025; license unspecified |
| Shared-boundary pairs | 35 | Among 18 selected villages |
| Pairwise polygon overlaps >1 m² | 0 | External district seams not audited |
| OSM road geometries | 5189 ways | Not a complete real-world road inventory |
| OSM water geometries | 174 ways | Flow direction not independently proved |
| OSM bridge-tagged road ways | 111 | 80 intersect OSM water geometry; not field verification |
| Named OSM public POI nodes | 664 | Source points, not official facility certification |
| OSM landuse polygons | 725 | Partial coverage |
| V1 slots and edges reviewed | 52/52 and 72/72 | 0 slot edges geographically certified |
| Global candidate scenarios | 392/715, 179/307, 111/179 cells/edges | Each includes 52 unchanged V1 cells and 72 unchanged V1 edges; no final count |
| Connected candidate components | 1 in each scenario | Graph only, no access claim |
| Playable scenes | 4 Pasirluyu in each scenario | All other cells reserved |

**PASS:** 18 official polygon features retrieved and parsed; codes matched historical administrative records; EPSG:32748 area and shared-boundary calculations; static V1 and candidate graph invariants; actual OSM geometry parsing and overlay. **PARTIAL:** village road, water, landuse, bridge and landmark evidence; Google Maps/Earth overview visual comparison. **BLOCKED:** final cell count and geographic alignment to four game scene footprints, Wates BPS conflict, hydrologic flow direction, and individual road/bridge access verification. **NOT RUN:** runtime QA, excluded by planning-only scope.

The [three-district review](WORLD_ATLAS_THREE_DISTRICTS_REVIEW.md) records measured conflicts, scenario comparison and decision limits. Work order status remains **PARTIAL**. No candidate atlas is approved or merged.
