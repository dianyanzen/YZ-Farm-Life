# World Infrastructure V2 — natural roads, crossings, roadworks

Owner mandate: refine roads and junctions; classify crossings; keep only Pasirluyu four existing scenes playable. Every existing major corridor exterior frontier is closed for roadworks in the design, not removed. No runtime or deployment changes.

- Frozen V3 geography, 72 legacy edges, 337 main seams, existing core edges and 17 water routes are preserved. No new portal, asset, DB or save change.
- Remove only redundant fictional cycle edges (including former feeder edges with proven alternate paths) where a nearby water crossing or degree-four endpoint warrants it, and alternate path ≤12 hops, maximum main distance ≤8, increase ≤2 hops per RW. No arbitrary pruning of referenced/legacy/core links.
- Local geometry uses continuous perpendicular seam tangents and a matched interior spine through degree-two/three/four junctions when mutable; main geometry and legacy/core segments are unchanged. Main corridor geographic revision and real-world Antapani/R09 review remain outstanding.
- Sampled cubic centerline intersections (48 steps per cubic), dedup same river within 0.002 grid; classify main/local bridge or narrow canal culvert; no assertion of exact geographic structure. Shallow angles, excessive span, seam/core crossings and parallel overlap flags require visual/terrain review; water widths are design fractions, not surveyed widths. Nearby OSM bridge records are hints only. No Google Maps live verification. Road-road grade separation, physical road width, collision and browser/runtime QA remain outstanding.
- The 11 frontier messages use illustrative in-game direction signposts (not confirmed geographic destinations), physical barrier metadata and disabled portal; closure is permanent until an authorized future release, not a timed promise. No city boundary wall. Internal reserved RW remain closed by current game gating, not opened by this overlay.

## QA (isolated JS; generator CLI and browser NOT RUN)

```json
{
  "slots": 1142,
  "reachable": 1142,
  "edges_before": 1256,
  "edges_after": 1242,
  "removed": 14,
  "degree_before": {
    "1": 277,
    "2": 486,
    "3": 242,
    "4": 137
  },
  "degree_after": {
    "1": 293,
    "2": 474,
    "3": 246,
    "4": 129
  },
  "mean_hops_before": 1.64,
  "mean_hops_after": 1.66,
  "max_hops": 8,
  "changed_curves": 857,
  "changed_hubs": 412,
  "legacy_preserved": 72,
  "main_preserved": 337,
  "core_preserved": 4,
  "water_routes": 17,
  "all_crossings": 164,
  "structures": {
    "LOCAL_BRIDGE": 119,
    "MAIN_BRIDGE": 45
  },
  "geometry_review": 54,
  "parallel_overlap_flags": 51,
  "nearby_osm_references": 2,
  "frontiers_closed": 11,
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN",
  "source": "ISOLATED_JS_SAMPLED_CENTERLINE_DESIGN_QA"
}
```

## Files

- `build-world-infrastructure-v2.mjs`: reproducible generator, run with Node from repo; --write regenerates overlay.
- `world-infrastructure-v2.json`: authoritative planning overlay, apply removals and replacements to immutable RW V1; slot_access overrides baseline computed access counts; crossings replace legacy local-only crossing candidates. Frontier closures replace baseline frontier planning status only.
- `world-infrastructure-v2-review.html`: standalone atlas review, not a runtime map.

## Frontier messages

- Soekarno-Hatta (W): Maaf, akses menuju Cimahi tidak dapat dilalui sementara karena perbaikan jalan.
- Soekarno-Hatta (E): Maaf, akses menuju Cileunyi tidak dapat dilalui sementara karena perbaikan jalan.
- Pasteur – Pasupati – Surapati – Suci – A.H. Nasution (W): Maaf, akses menuju Cimahi tidak dapat dilalui sementara karena perbaikan jalan.
- Sudirman – Asia Afrika – Ahmad Yani (W): Maaf, akses menuju Cimahi tidak dapat dilalui sementara karena perbaikan jalan.
- Kopo / Wahid Hasyim (S): Maaf, akses menuju Soreang tidak dapat dilalui sementara karena perbaikan jalan.
- Mohammad Toha (S): Maaf, akses menuju Dayeuhkolot tidak dapat dilalui sementara karena perbaikan jalan.
- Buah Batu – Terusan Buah Batu (S): Maaf, akses menuju Bojongsoang tidak dapat dilalui sementara karena perbaikan jalan.
- Setiabudi – Sukajadi – Pasirkaliki (N): Maaf, akses menuju Lembang tidak dapat dilalui sementara karena perbaikan jalan.
- Dago / Ir. H. Juanda (N): Maaf, akses menuju Dago Giri tidak dapat dilalui sementara karena perbaikan jalan.
- Gedebage (S): Maaf, akses menuju Tegalluar tidak dapat dilalui sementara karena perbaikan jalan.
- Rajawali – Nurtanio – Abdul Rahman Saleh – Pajajaran (W): Maaf, akses menuju Cimahi tidak dapat dilalui sementara karena perbaikan jalan.
