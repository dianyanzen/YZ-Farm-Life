# World Infrastructure V3 — planning grade separation

Preserve V3 geographic master, V2 topology and exterior closures, and main centerlines/ports. Reposition fictional local/legacy planning-only ports away from water; no runtime portal modification. Shift local hubs to dry terrain and fit cubic handles without changing end directions. Main curves retain their geometric locus via exact cubic subdivision at local attachments; the reserved internal R14 stub may be shortened to a dry local attachment without affecting a main seam. Local hubs on main curves are moved to dry land where available. Existing main-city route detours and exact geographic verification remain open.

Design structures cover sampled wet road footprints (river half-width + road half-width + margin), including near-parallel contact, not just centerline intersections. 160 uniform parameter samples per curve, water centerlines sampled at 40; ranges expanded by dry approach margin and connected at identical endpoints into structural groups. Long spans become elevated viaduct candidates; short spans become main/local bridges. Where decks meet other roads, approach ramp metadata is recorded. Dry terminal landings are distinguished from wet terminal blockers; exterior deck continuations remain closed roadworks, never opened. No claim of physical grade, survey, engineering feasibility, or runtime collision. Water remains continuous underneath all decks. No city wall; all 11 outside closures retained. Four core scenes are not changed in runtime.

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
  "changed_road_segments": 258,
  "main_attachment_splits": 232,
  "trimmed_reserved_stubs": 1,
  "shifted_planning_ports": 47,
  "shifted_legacy_placeholder_ports": 14,
  "wet_samples_before": 17269,
  "wet_samples_after": 9369,
  "wet_sample_reduction_pct": 45.7467138,
  "road_segments": 2479,
  "deck_sections": 172,
  "structure_groups": 153,
  "structure_types": {
    "MAIN_BRIDGE": 36,
    "ELEVATED_VIADUCT": 17,
    "LOCAL_BRIDGE": 100
  },
  "core_structure_groups": 4,
  "terminal_approach_groups": 0,
  "closed_external_deck_ends": 2,
  "dry_terminal_landings": 0,
  "uncovered_sampled_wet_contacts": 0,
  "coverage_sample_steps": 160,
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN",
  "geographic_reference": "SCHEMATIC_PARTIAL_OSM_BASELINE"
}
```

## Independent post-push verification (80be1bb)

PASS: main and local seam endpoints, consecutive main cubic joins, exact preservation of all 11 closure records, all structure references and interval bounds, HTML payload counts, and branch head. Independent higher-resolution sampling used 320 steps per road cubic and 100 per water cubic; 18,758 sampled road/water contacts, zero uncovered. All 153 structural groups have a planning grade-separation solution; zero unresolved wet terminal ends. Two external deck ends continue outside the closed map. This remains sampled, schematic planning evidence, not a proof of exact geometric clearance, buildable ramps, surveyed roads, or runtime collision. Visual browser review, actual elevation/road-road grade separation, engineering of viaduct approaches, and four core-scene runtime migrations remain required before release. No deployment.
