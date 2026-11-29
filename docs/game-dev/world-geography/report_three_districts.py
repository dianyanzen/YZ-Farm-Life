"""Generate evidence-backed three-district review after enrichment and validation."""
import json
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
read = lambda name: json.loads((HERE / name).read_text(encoding="utf-8"))
a = read("world-atlas-three-districts-candidate.json")
roads = read("world-road-network-reference.json")["roads"]
water = read("world-hydrography-reference.json")["waterways"]
bridges = read("world-bridge-reference.json")["bridges"]
pois = read("world-landmark-reference.json")["landmarks"]
landuses = read("world-landuse-reference.json")["landuse_polygons"]
boundaries = read("world-village-boundary-reference.json")["pairwise_findings"]


def names(rows, prefix, field="name", top=2):
    counts = Counter(r[field] for r in rows if r.get(field) and prefix in r.get("villages_intersected_boundary", r.get("villages_containing_boundary", [])))
    return ", ".join(x for x, _ in counts.most_common(top)) or "—"


lines = ["# Grand World Atlas — Three Districts Research Review", "",
         "**Status: PARTIAL; candidate only.** Source polygons: Bandung Geodata WFS `geonode:administrasi_ar_5k` (technical verification 2025; portal published 2026-07-14). Raw polygons remain in external cache because GeoNode metadata says license `not_specified`. OSM features are © OpenStreetMap contributors, ODbL 1.0. None of the candidate slots or edges is activated in the game.", "",
         "## Geographic coverage", "",
         "All 18 official polygon features were found, valid, and have matching historical administrative codes. EPSG:4326 was transformed to EPSG:32748 for area, length, and the single global grid. Historical polygons are comparators. The 18 official polygons yield 35 shared-boundary pairs over 1 m and no pairwise overlaps over 1 m²; gaps outside this three-district subset are not assessed.", "",
         "| Kecamatan | Kelurahan | Official km² | Historical km² | V1 slots | Candidate cells 300×150 / 450×225 / 600×300 m | Road / water / bridge / POI / landuse references | Named road examples | Water names |",
         "|---|---|---:|---:|---:|---:|---:|---|---|"]
v1 = read("../world-atlas-v1.json")
v1count = {r["village"]: r["slot_count"] for r in v1["regions"]}
for v in a["villages"]:
    prefix = v["prefix"]
    count = lambda rows, key: sum(prefix in r.get(key, []) for r in rows)
    bridge_count = count(bridges, "villages_intersected_boundary")
    figures = "/".join(str(s["count_by_prefix"][prefix]) for s in a["scenarios"])
    refs = "/".join(str(n) for n in (count(roads, "villages_intersected_boundary"), count(water, "villages_intersected_boundary"),
                                       bridge_count, count(pois, "villages_containing_boundary"), count(landuses, "villages_intersected_boundary")))
    lines.append(f"| {v['district']} | {v['village']} | {v['area_km2_official']:.4f} | {v['area_km2_historical']:.4f} | {v1count.get(v['village'], 0)} | {figures} | {refs} | {names(roads,prefix)} | {names(water,prefix)} |")

lines += ["", "The counts above indicate intersecting source features, not complete real-world inventories. No water name in a row means no named OSM waterway in this extraction, not proof of a dry village. `Peternakan Wates` and other V1 concepts are fictional land use until separately approved.", "",
          "## One global metric frame", "",
          "Grid orientation: col increases east, row increases south. For every scenario, origin `(E0,N0)` in EPSG:32748 defines cell `col,row` as `[E0+col·W,E0+(col+1)·W] × [N0-(row+1)·H,N0-row·H]`. One width/height and one origin apply to all 18 villages. The starting anchor aligns the center of four existing Pasirluyu scene cells with the **official** Pasirluyu polygon centroid; a small translation is searched to keep all four cells owned by Pasirluyu. This is a provisional calibration, not a measured registration of game pixels to Earth.", "",
          "| Scenario | Origin E,N (m) | Shift from centroid anchor (m) | Cells | Grid-neighbor edges | V1 coordinates with different/no polygon owner | River-adjacent edges needing bridge review | Connected components |",
          "|---|---|---|---:|---:|---:|---:|---:|"]
for s in a["scenarios"]:
    mismatch = sum(x["status"] != "SAME_REGION" for x in s["v1_coordinate_comparison"])
    bridge_review = sum(x["river_crossing_status"] == "REQUIRES_BRIDGE_REVIEW" for x in s["edges"])
    lines.append(f"| {s['scenario_id']} | {s['origin_utm48s_m']} | {s['origin_shift_from_centroid_alignment_m']} | {s['cells_count']} | {s['edges_count']} | {mismatch}/52 | {bridge_review} | {len(s['components'])} |")

lines += ["", "These are **three sensitivity scenarios**, not a choice of final slot count. The 10% cell-coverage threshold is an analysis rule, not a gameplay requirement. Smaller cells add coverage/detail but multiply candidate slots and crossings; larger cells compress several real features into one candidate. The graph test only proves cardinal grid neighbors connect; it does not prove walkable roads, bridges, or terrain. The four existing Pasirluyu positions remain at their V1 `col,row` coordinates and are the only `EXISTING_PLAYABLE` records in every scenario.", "",
          "**Important WAT-01 conflict:** at its unchanged V1 coordinate `(0,2)`, all three rigid-grid scenarios assign the largest official-polygon overlap to **Pasirluyu**, not Wates. This does not change the owner's Wates candidate or the story river route; it shows that the current anchor plus an undistorted geographic grid cannot certify that administrative identity. WAT-01 remains a planning candidate requiring a calibrated game-to-Earth transform, documented compression/distortion, or an owner decision after reviewing alternatives. No runtime scene or slot is moved.", "",
          "## Boundary and area conflicts", "",
          "Official WFS Pasirluyu measures 0.8286 km² (geodesic check 0.8275), consistent with [BPS 2023 0.83 km²](https://bandungkota.bps.go.id/id/statistics-table/1/NDEyNCMx/luas-daerah-menurut-kelurahan-di-kecamatan-regol--2023.html). Historical polygon 1.0387 km² and OSM relation 1.0366 km² share an older/larger footprint; their agreement is not independent confirmation. Official WFS Wates measures 0.8371 km² (geodesic 0.8361), historical 0.7047 km², while [BPS 2022 reports 1.57 km²](https://bandungkota.bps.go.id/id/statistics-table/1/MjIxMCMx/total-population--percentage-distribution-of-population--area--population-density--and-sex-ratio-o-by-village-in-bandung-kidul-subdistrict--2022.html). The same 1.57 km² appears in [BPS Bandung Kidul Dalam Angka 2019, sourced from kelurahan offices](https://ppid.bandung.go.id/storage/ppid_pembantu/informasi_berkala/NjETAPdlNjFQqj3sGB1hPX2KtSrTOQvzP3vweUIl.pdf). A third official reference, [RDTR Bandung 2024–2044, Pasal 10](https://jdih.bandung.go.id/index.php/media/1661f413-41e3-4e92-a96d-71ba515ad0ee?download=true), calls block VII.A.1 the entire Wates village and lists 59.94 ha (0.5994 km²). These three values conflict; the differences are not UTM projection artifacts. Their boundary definitions and source versions must be reconciled before deciding Wates area or slot count. Official WFS area sum for the four Bandung Kidul villages is 5.2892 km², versus BPS table total 6.08 km²; the difference is concentrated around Wates but not fully explained.", "",
          "## Roads, water and crossings", "",
          f"The full 18-village OSM extraction contains {len(roads)} road ways, {len(water)} water ways, {len(bridges)} bridge-tagged road ways, {len(pois)} named public POI nodes and {len(landuses)} landuse ways. {sum(bool(b['osm_water_crossings']) for b in bridges)} bridge-tagged ways geometrically intersect a water way. This supports candidates for closer inspection, not official or field verification. Each candidate cell carries source IDs and lengths/areas where observed. Edges remain `UNVERIFIED_EVEN_IF_COMMON_WAY`; water-adjacent edges are `REQUIRES_BRIDGE_REVIEW` rather than opened as roads.", "",
          "Owner-defined game Cikapundung continuity **PSL-02 → WAT-01 → PSL-04** is preserved as a story adaptation. Actual Ci Kapundung, Ci Kapundung Kolot and Saluran Cipalasari remain distinct source features. No real-world flow direction is inferred from LineString vertex order; elevations/hydrologic evidence remain outstanding.", "",
          "## Visual comparison and limits", "",
          "A browser overview was inspected in [Google Maps](https://www.google.com/maps/@-6.945,107.622,14z) and [Google Earth](https://earth.google.com/web/@-6.945,107.622,1000a,10000d,35y,0h,0t,0r) on 2026-11-29. It showed dense urban blocks, major east–west roads, river corridors and the southern toll corridor at overview scale. This is a **regional visual check only**; individual 18-village imagery, measurements, bridges and land use are not certified from those views. No imagery or Google-derived geometry is stored in the repo.", "",
          "The official WFS has a public download endpoint and technical-verification remark, but its GeoNode metadata license is `not_specified`; raw geometry stays outside GitHub. OSM road/landuse coverage is incomplete and time-dependent. No candidate grid is final, no atlas V1 IDs are replaced, no runtime or save is changed, and only Pasirluyu remains playable.", ""]
(HERE / "WORLD_ATLAS_THREE_DISTRICTS_REVIEW.md").write_text("\n".join(lines), encoding="utf-8")
print(f"Wrote review for {len(a['villages'])} villages and {len(a['scenarios'])} scenarios")
