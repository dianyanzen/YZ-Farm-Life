# World Infrastructure V3 — planning grade separation

Preserve V3 geographic master, V2 topology and exterior closures, and main centerlines/ports. Reposition fictional local/legacy planning-only ports away from water; no runtime portal modification. Shift local hubs to dry terrain and fit cubic handles without changing end directions. Main geometry remains unchanged to protect shared junctions and reference geometry. Existing main-city route detours and exact geographic verification remain open.

Design structures cover sampled wet road footprints (river half-width + road half-width + margin), including near-parallel contact, not just centerline intersections. 80 uniform parameter samples per curve, water centerlines sampled at 40; ranges expanded by dry approach margin and connected at identical endpoints into structural groups. Long spans become elevated viaduct candidates; short spans become main/local bridges. Where decks meet other roads, approach ramp metadata is recorded. Terminal continuation needs explicit design review. No claim of physical grade, survey, engineering feasibility, or runtime collision. Water remains continuous underneath all decks. No city wall; all 11 outside closures retained. Four core scenes are not changed in runtime.

QA executed in isolated JS: bounds, local seam endpoints, inventory, wet-sample coverage. Browser, CLI, actual grade, visual and runtime not run. Sampling can miss narrow between-sample contacts; this is not exact intersection proof. No merge or deploy.

```json
{
  "slots": 1142,
  "edges": 1242,
  "legacy_edges": 72,
  "main_seams": 337,
  "core_scenes": 4,
  "water_corridors": 17,
  "frontiers_closed": 11,
  "changed_road_segments": 229,
  "shifted_planning_ports": 47,
  "shifted_legacy_placeholder_ports": 14,
  "wet_samples_before": 8182,
  "wet_samples_after": 4538,
  "wet_sample_reduction_pct": 44.5367881,
  "road_segments": 2247,
  "deck_sections": 186,
  "structure_groups": 160,
  "structure_types": {
    "MAIN_BRIDGE": 33,
    "ELEVATED_VIADUCT": 28,
    "LOCAL_BRIDGE": 99
  },
  "core_structure_groups": 3,
  "terminal_approach_groups": 13,
  "uncovered_sampled_wet_contacts": 0,
  "coverage_sample_steps": 80,
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN",
  "geographic_reference": "SCHEMATIC_PARTIAL_OSM_BASELINE"
}
```
