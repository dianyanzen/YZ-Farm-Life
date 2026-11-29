# RW Network V1 — planning candidate

Frozen geographic V3 master and City Geometry V2 corridors preserved; 72 legacy edges preserved as graph, legacy-only port 0.5 placeholder does NOT modify active portals. 151 village codes mapped by district/name from https://refnusa.dev/kode-pos/jawa-barat/kota-bandung/ (Kemendagri 2025 via cahyadsn mirror, official signed annex not independently checked). RW fictional deterministic row/col ordering within each village; PSL-01..04 explicitly fixed. OSM partial projected intersections preferred; no live Google Maps comparison or data tracing. Non-reference feeders and selective loops fictional. One internal access min, maximum four total including reserved frontier, one per side, all nodes reachable. Local curves join common hub in each scene; junctions and candidate crossings require detailed runtime QA, terrain and grade separation. Existing main/river curve files unmodified; source coverage limited. No runtime, save, asset, DB or deployment changes.

QA isolated JS positive and 6 negatives; embedded HTML payload validated, browser and CLI not run.

```json
{
  "slots": 1142,
  "admin_codes": 151,
  "fictional_rw_codes": 1142,
  "main_reachable": 1142,
  "components": 1,
  "edges": 1256,
  "main_edges": 337,
  "legacy_edges": 72,
  "local_new_edges": 871,
  "osm_projected_local_edges": 58,
  "fictional_local_edges": 813,
  "frontiers": 11,
  "degree_distribution": {
    "1": 277,
    "2": 486,
    "3": 242,
    "4": 137
  },
  "max_hops": 8,
  "mean_hops": 1.64,
  "crossing_candidates": 137,
  "loops_added": 75,
  "grid_unchanged": true,
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN"
}
```

Follow-up geometry: all 322 main-road RW junctions located on interior samples of main-road curves or shared junctions; fictional port coordinates adapt to neighboring hubs rather than mandatory midpoint. Local crossing candidates recomputed with 32 subdivisions (approximate only). Google Maps web view attempted but inaccessible. Geometry checks executed; no browser or runtime QA.
