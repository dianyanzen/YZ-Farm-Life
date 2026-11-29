"""Build the fictional citywide Compact World from locked V1 and 111-cell seed.

No GIS geometry, runtime scene, save, or asset is modified. Run with Python 3.11+.
"""
from __future__ import annotations

from collections import Counter, deque
from hashlib import sha256
from pathlib import Path
import json

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent
ADMIN = HERE / "bandung-admin-citywide-snapshot.json"
SEED = HERE / "world-atlas-three-districts-candidate.json"
V1 = DOCS / "world-atlas-v1.json"
OUTPUT = HERE / "world-atlas-citywide-compact.json"
PROGRESS = HERE / "world-atlas-citywide-progress.json"
MANIFEST = HERE / "world-atlas-citywide-source-manifest.json"
CHECKPOINTS = HERE / "citywide-checkpoints"

# Layout anchors are game design coordinates. They are not administrative geometry.
ANCHORS = {
    "Cidadap": (-5, -20), "Sukasari": (-2, -20), "Sukajadi": (-7, -14),
    "Coblong": (1, -19), "Cibeunying Kaler": (5, -18),
    "Mandalajati": (9, -17), "Ujungberung": (13, -16), "Cibiru": (18, -14),
    "Cicendo": (-8, -10), "Bandung Wetan": (3, -13),
    "Sumur Bandung": (6, -11), "Cibeunying Kidul": (7, -8),
    "Antapani": (10, -9), "Arcamanik": (13, -8),
    "Panyileukan": (18, -8), "Cinambo": (15, -5),
    "Andir": (-11, -7), "Astanaanyar": (-8, -5),
    "Bandung Kulon": (-14, -3), "Bojongloa Kaler": (-8, 0),
    "Batununggal": (8, -2), "Kiaracondong": (9, -4),
    "Bojongloa Kidul": (-7, 4), "Babakan Ciparay": (-12, 5),
    "Buahbatu": (8, 4), "Rancasari": (13, 6), "Gedebage": (18, 7),
}
THEMES = {
    "Cidadap": "lereng dan kebun", "Sukasari": "kampung utara",
    "Sukajadi": "jalur kebun dan pasar", "Coblong": "belajar dan ruang hijau",
    "Cibeunying Kaler": "kampung lereng", "Mandalajati": "jalur perbukitan",
    "Ujungberung": "gerbang timur", "Cibiru": "kebun timur",
    "Cicendo": "simpul perjalanan", "Bandung Wetan": "taman kota",
    "Sumur Bandung": "pusat niaga", "Cibeunying Kidul": "kampung kota",
    "Antapani": "permukiman dan pasar", "Arcamanik": "lapangan dan kebun",
    "Panyileukan": "gerbang timur", "Cinambo": "jalur dagang",
    "Andir": "pasar dan perjalanan", "Astanaanyar": "kampung niaga",
    "Bandung Kulon": "koridor barat", "Bojongloa Kaler": "gang dan pasar",
    "Batununggal": "koridor bengkel", "Kiaracondong": "simpul rel dan pasar",
    "Bojongloa Kidul": "kampung selatan", "Babakan Ciparay": "kebun dan kampung",
    "Buahbatu": "jalan kebun", "Rancasari": "kebun dan air",
    "Gedebage": "gerbang hilir",
    "Regol": "bantaran dan pasar", "Bandung Kidul": "kebun selatan",
    "Lengkong": "kampung dan niaga",
}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def key(a, b):
    return tuple(sorted((a, b)))


def neighbors(point):
    x, y = point
    return ((x, y - 1), (x + 1, y), (x, y + 1), (x - 1, y))


def side(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    return {(0, -1): "N", (1, 0): "E", (0, 1): "S", (-1, 0): "W"}[(dx, dy)]


def opposite(value):
    return {"N": "S", "S": "N", "E": "W", "W": "E"}[value]


def closest_empty(anchor, occupied):
    x, y = anchor
    for radius in range(40):
        candidates = [(x + dx, y + dy) for dx in range(-radius, radius + 1)
                      for dy in range(-radius, radius + 1)
                      if abs(dx) + abs(dy) == radius and (x + dx, y + dy) not in occupied]
        if candidates:
            return min(candidates, key=lambda p: (abs(p[1] - y), abs(p[0] - x), p))
    raise RuntimeError("No empty grid cell")


def components(occupied):
    unseen = set(occupied)
    groups = []
    while unseen:
        start = min(unseen)
        queue = [start]
        unseen.remove(start)
        group = {start}
        for p in queue:
            for q in neighbors(p):
                if q in unseen:
                    unseen.remove(q)
                    group.add(q)
                    queue.append(q)
        groups.append(group)
    return groups


def shortest_path(start, goal, occupied, forbidden=frozenset()):
    queue = deque([start])
    parent = {start: None}
    while queue:
        p = queue.popleft()
        if p == goal:
            result = []
            while p is not None:
                result.append(p)
                p = parent[p]
            return result[::-1]
        for q in neighbors(p):
            if q in occupied and q not in parent and (q not in forbidden or q == goal):
                parent[q] = p
                queue.append(q)
    raise ValueError(f"No route from {start} to {goal}")


def main():
    admin, seed_data, v1 = load(ADMIN), load(SEED), load(V1)
    runtime_registry = HERE.parents[2] / "src/lib/game/data/bandung-master-registry.json"
    if runtime_registry.exists() and load(runtime_registry) != admin:
        raise ValueError("Administrative snapshot differs from canonical runtime registry")
    seed = next(s for s in seed_data["scenarios"] if s["scenario_id"] == "GLOBAL_600X300M")
    region_lookup = {(r["district"], r["village"]): r["prefix"] for r in v1["regions"]}
    registry = [(d, v) for d in admin["districts"] for v in d["villages"]]
    assert len(admin["districts"]) == 30 and len(registry) == 151
    seed_regions = {(d["name"], v["name"]) for d, v in registry if (d["name"], v["name"]) in region_lookup}
    assert len(seed_regions) == 8
    seed_by_prefix = {r["prefix"]: (r["district"], r["village"]) for r in v1["regions"]}
    cells = {}
    occupied = {}
    for item in seed["cells"]:
        prefix = item["village_prefix"]
        district, village = seed_by_prefix.get(prefix, (None, None))
        if district is None:
            row = next(r for r in seed_data["villages"] if r["prefix"] == prefix)
            district, village = row["district"], row["village"]
        village_id = next(v["id"] for d, v in registry if d["name"] == district and v["name"] == village)
        p = (item["col"], item["row"])
        assert p not in occupied
        slot = {"id": item["candidate_id"], "col": p[0], "row": p[1],
                "district_id": next(d["id"] for d in admin["districts"] if d["name"] == district),
                "village_id": village_id, "district": district, "village": village,
                "name": item["name_candidate"], "play_status": item["play_status"],
                "content_status": item["content_status"], "origin": "COMPACT_SEED",
                "scene_id": item.get("existing_scene_id"), "theme": THEMES[district],
                "geo_status": "PROVISIONAL", "design_status": "DESIGN_VALIDATED"}
        cells[slot["id"]] = slot
        occupied[p] = slot["id"]
    assert len(cells) == 111
    batches = []
    missing_districts = sorted((d for d in admin["districts"] if d["name"] not in ("Regol", "Bandung Kidul", "Lengkong")),
                               key=lambda d: (abs(ANCHORS[d["name"]][0]) + abs(ANCHORS[d["name"]][1]), d["name"]))
    CHECKPOINTS.mkdir(exist_ok=True)
    source_hashes = {p.name: digest(p) for p in (ADMIN, SEED, V1)}
    for offset in range(0, len(missing_districts), 5):
        group = missing_districts[offset:offset + 5]
        checkpoint_path = CHECKPOINTS / f"batch-{offset // 5 + 1:02d}.json"
        if checkpoint_path.exists():
            saved = load(checkpoint_path)
            if saved["source_hashes"] != source_hashes or saved["districts"] != [d["name"] for d in group]:
                raise ValueError(f"Stale checkpoint: {checkpoint_path}")
            new_slots = saved["slots"]
        else:
            new_slots = []
            for district in group:
                anchor = ANCHORS[district["name"]]
                for village in district["villages"]:
                    p = closest_empty(anchor, occupied)
                    slot_id = "CITY-" + district["slug"].upper() + "-" + village["slug"].upper()
                    slot = {"id": slot_id, "col": p[0], "row": p[1], "district_id": district["id"],
                            "village_id": village["id"], "district": district["name"], "village": village["name"],
                            "name": "Kawasan " + village["name"], "play_status": "RESERVED_NON_PLAYABLE",
                            "content_status": "EMPTY", "origin": "CITYWIDE_VILLAGE",
                            "scene_id": None, "theme": THEMES[district["name"]],
                            "landmark_concept": "Balai kampung " + village["name"],
                            "landmark_status": "FICTIONAL_DESIGN_CONCEPT",
                            "geo_status": "PROVISIONAL", "design_status": "DESIGN_VALIDATED"}
                    assert slot_id not in cells and p not in occupied
                    cells[slot_id] = slot
                    occupied[p] = slot_id
                    new_slots.append(slot)
            checkpoint_path.write_text(json.dumps({"source_hashes": source_hashes,
                "districts": [d["name"] for d in group], "slots": new_slots}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if checkpoint_path.exists() and all(s["id"] not in cells for s in new_slots):
            for slot in new_slots:
                p = (slot["col"], slot["row"])
                assert p not in occupied
                cells[slot["id"]] = slot
                occupied[p] = slot["id"]
        batches.append({"batch": len(batches) + 1, "districts_placed": [x["name"] for x in missing_districts[:offset + len(group)]],
                        "district_count_with_seed": 3 + offset + len(group),
                        "village_count": len({s["village_id"] for s in cells.values()}),
                        "slot_count_before_corridors": len(cells),
                        "adjacent_road_count": sum(1 for p in occupied for q in neighbors(p) if q in occupied) // 2,
                        "checkpoint_file": checkpoint_path.name, "checkpoint_sha256": digest(checkpoint_path)})

    # Shortest Manhattan connectors join whole clusters. A connector belongs to
    # its destination village and is a fictional travel corridor, never a new scene.
    connector_count = 0
    while True:
        groups = components(occupied)
        if len(groups) == 1:
            break
        core = next(g for g in groups if (0, 1) in g)
        other = min((g for g in groups if g is not core),
                    key=lambda g: min(abs(a[0]-b[0])+abs(a[1]-b[1]) for a in core for b in g))
        a, b = min(((a, b) for a in core for b in other),
                   key=lambda pair: (abs(pair[0][0]-pair[1][0])+abs(pair[0][1]-pair[1][1]), pair))
        target = cells[occupied[b]]
        p = a
        while p != b:
            delta = (1 if b[0] > p[0] else -1) if p[0] != b[0] else 0
            q = (p[0] + delta, p[1]) if delta else (p[0], p[1] + (1 if b[1] > p[1] else -1))
            if q not in occupied:
                connector_count += 1
                slot_id = f"LINK-{connector_count:03d}"
                slot = {"id": slot_id, "col": q[0], "row": q[1], "district_id": target["district_id"],
                        "village_id": target["village_id"], "district": target["district"], "village": target["village"],
                        "name": "Jalur " + target["village"], "play_status": "RESERVED_NON_PLAYABLE",
                        "content_status": "EMPTY", "origin": "FICTIONAL_CONNECTOR", "scene_id": None,
                        "theme": target["theme"], "geo_status": "PROVISIONAL",
                        "design_status": "DESIGN_VALIDATED"}
                cells[slot_id] = slot
                occupied[q] = slot_id
            p = q

    locked_v1 = {key(e["from"], e["to"]) for e in v1["road_connections"]}
    locked_seed = {key(e["from"], e["to"]) for e in seed["edges"]}
    assert len(locked_v1) == 72 and len(locked_seed) == 179 and locked_v1 <= locked_seed
    road_pairs = set()
    for p, slot_id in occupied.items():
        for q in neighbors(p):
            if q in occupied:
                road_pairs.add(key(slot_id, occupied[q]))
    assert locked_seed <= road_pairs

    # A continuous, deliberately fictional water spine. The mandated story bend
    # runs PSL-02 -> WAT-01 -> PSL-04, then leaves the atlas at its southern edge.
    source = min((p for p in occupied if p[1] == min(q[1] for q in occupied)),
                 key=lambda p: (abs(p[0]), p[0]))
    mouth = min((p for p in occupied if p[1] == max(q[1] for q in occupied)),
                key=lambda p: (abs(p[0]-1), p[0]))
    psl02, wat01, psl04 = ((cells[x]["col"], cells[x]["row"]) for x in ("PSL-02", "WAT-01", "PSL-04"))
    north = shortest_path(source, psl02, occupied, {wat01, psl04})
    south = shortest_path(psl04, mouth, occupied, set(north[:-1]) | {wat01, psl02})
    river_points = north + [wat01, psl04] + south[1:]
    assert len(river_points) == len(set(river_points))
    river_ids = [occupied[p] for p in river_points]
    assert river_ids.index("PSL-02") < river_ids.index("WAT-01") < river_ids.index("PSL-04")
    water_edges = []
    water_ports = {x: [] for x in river_ids}
    for index, (a, b) in enumerate(zip(river_points, river_points[1:]), 1):
        u, v = occupied[a], occupied[b]
        sa = side(a, b)
        seam = {"id": f"CIK-SEAM-{index:03d}", "stream_id": "cikapundung-game",
                "from": u, "to": v, "from_port": {"side": sa, "position": 0.5, "width": 0.12, "direction": "out"},
                "to_port": {"side": opposite(sa), "position": 0.5, "width": 0.12, "direction": "in"}}
        water_edges.append(seam)
        water_ports[u].append(seam["from_port"] | {"seam_id": seam["id"]})
        water_ports[v].append(seam["to_port"] | {"seam_id": seam["id"]})
    for slot_id, ports in water_ports.items():
        cells[slot_id]["water_ports"] = ports

    crossings = []
    roads = []
    for index, (a, b) in enumerate(sorted(road_pairs), 1):
        u, v = cells[a], cells[b]
        pa, pb = (u["col"], u["row"]), (v["col"], v["row"])
        sa = side(pa, pb)
        road = {"id": f"ROAD-{index:04d}", "from": a, "to": b,
                "hierarchy": "main" if key(a, b) in locked_v1 else "local",
                "status": "LOCKED_V1" if key(a, b) in locked_v1 else "LOCKED_COMPACT_SEED" if key(a, b) in locked_seed else "CITYWIDE_CANDIDATE",
                "from_port": {"side": sa, "position": 0.5, "width": 0.22},
                "to_port": {"side": opposite(sa), "position": 0.5, "width": 0.22}}
        if a in water_ports or b in water_ports:
            crossing_id = f"X-{index:04d}"
            water_pair = key(a, b) in {key(e["from"], e["to"]) for e in water_edges}
            kind = "riverside_causeway" if water_pair else "bridge"
            crossings.append({"id": crossing_id, "type": kind, "road_id": road["id"],
                              "stream_id": "cikapundung-game", "at_slot": a if a in water_ports else b,
                              "position": 0.5, "evidence": "FICTIONAL_GAME_DESIGN"})
            road["crossing_id"] = crossing_id
        roads.append(road)

    by_village = Counter(s["village_id"] for s in cells.values())
    assert all(by_village[v["id"]] > 0 for _, v in registry)
    assert len(components(occupied)) == 1
    assert sum(s["play_status"] == "EXISTING_PLAYABLE" for s in cells.values()) == 4
    city = {
        "schema_version": 1, "status": "DESIGN_VALIDATED", "world_type": "FICTIONAL_GAME_ADAPTATION",
        "selected_scenario": "GLOBAL_600X300M", "crs_reference": "EPSG:32748",
        "origin_utm48s_m_reference_only": [788783.4, 9231568.9], "reference_cell_m": [600, 300],
        "runtime_chunk_px_unchanged": [640, 320], "districts": admin["districts"],
        "slots": sorted(cells.values(), key=lambda s: (s["row"], s["col"], s["id"])),
        "roads": roads, "waterways": [{"id": "cikapundung-game", "name": "Cikapundung (alur cerita)",
            "source": {"slot": river_ids[0], "type": "atlas_north_boundary"},
            "mouth": {"slot": river_ids[-1], "type": "atlas_south_boundary"},
            "ordered_slot_ids": river_ids, "seams": water_edges,
            "status": "FICTIONAL_CONTINUOUS_DESIGN"}],
        "crossings": crossings,
        "design_notes": ["Grid dan koridor adalah adaptasi fiksi, bukan trase atau batas administratif nyata.",
                         "Seluruh zona tambahan kosong dan belum dapat dimainkan.",
                         "Jembatan dan jalan tepi sungai adalah rencana struktur game; tidak mengubah collision runtime."],
        "counts": {"districts": 30, "villages": 151, "slots": len(cells), "roads": len(roads),
                   "water_seams": len(water_edges), "crossings": len(crossings),
                   "connectors": connector_count, "playable": 4, "reserved": len(cells)-4,
                   "v1_slots": 52, "v1_roads": 72, "compact_seed_slots": 111, "compact_seed_roads": 179,
                   "slots_by_district": dict(sorted(Counter(s["district"] for s in cells.values()).items()))}
    }
    OUTPUT.write_text(json.dumps(city, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    batches.append({"batch": len(batches)+1, "phase": "corridors_and_hydrography",
                    "district_count_with_seed": 30, "slot_count": len(cells), "road_count": len(roads),
                    "water_seams": len(water_edges), "crossings": len(crossings),
                    "checkpoint_sha256": digest(OUTPUT)})
    PROGRESS.write_text(json.dumps({"status": "COMPLETE", "batches": batches,
                                    "remaining_districts": [], "output_sha256": digest(OUTPUT)},
                                   ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    MANIFEST.write_text(json.dumps({"source_files": {str(p.relative_to(DOCS)): digest(p) for p in (ADMIN, SEED, V1)},
                                    "builder": "world-geography/build_citywide.py",
                                    "builder_sha256_lf": sha256(Path(__file__).read_text(encoding="utf-8").replace("\r\n", "\n").encode("utf-8")).hexdigest(),
                                    "output_sha256": digest(OUTPUT),
                                    "gis_geometry_republished": False,
                                    "source_note": "Administrative names and parent IDs from canonical game registry snapshot; seed is provisional game planning data."},
                                   ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(city["counts"], ensure_ascii=False))


if __name__ == "__main__":
    main()
