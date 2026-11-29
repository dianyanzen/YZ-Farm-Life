"""Provisional single-grid scenarios for all 18 villages; no runtime output.

Run after audit.py: python three_districts.py. Requires shapely and pyproj.
Historical polygon data remain in the external cache and are not committed.
"""
import base64
import datetime as dt
import hashlib
import json
import math
import os
from pathlib import Path
import tempfile
import urllib.request

from pyproj import Geod, Transformer
from shapely.geometry import box, shape
from shapely.ops import transform, unary_union

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CACHE = Path(os.environ.get("YZ_ATLAS_CACHE", Path(tempfile.gettempdir()) / "yz-world-atlas-geography"))
CACHE.mkdir(parents=True, exist_ok=True)
V1 = json.loads((ROOT / "world-atlas-v1.json").read_text(encoding="utf-8"))
ADMIN = json.loads((ROOT / "world-atlas-administration-v1.json").read_text(encoding="utf-8"))
WGS_TO_UTM = Transformer.from_crs(4326, 32748, always_xy=True).transform
GEOD = Geod(ellps="WGS84")
TREE = "9b8ae6b522b8d409152d00801c4722820f25012e"
PREFIXES = {
    "Balonggede": "BLG", "Ciateul": "CTA", "Cigereleng": "CGR", "Pungkur": "PNG",
    "Kujangsari": "KJG", "Cikawao": "CKW", "Lingkar Selatan": "LGS",
    "Malabar": "MLB", "Paledang": "PLD", "Turangga": "TRG"
}


def get(url, name):
    path = CACHE / name
    if not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "YZ-Farm-Life/WorldAtlasResearch"}), timeout=60) as r:
            path.write_bytes(r.read())
    data = path.read_bytes()
    return data, hashlib.sha256(data).hexdigest()


tree_raw, tree_hash = get(f"https://api.github.com/repos/tryfatur/geojson-bandung/git/trees/{TREE}?recursive=1", f"historical-tree-{TREE}.json")
tree = json.loads(tree_raw)["tree"]
lookup = {x["path"].split("/")[-1].replace(".json", "").split("-")[-1]: x for x in tree if x["path"].endswith(".json")}
normal = lambda s: {"Balonggede": "balong_gede"}.get(s, s.lower().replace(" ", "_"))
WFS_URL = "https://geodata.bandung.go.id/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=geonode:administrasi_ar_5k&count=151&outputFormat=application/json"
official_raw, official_hash = get(WFS_URL, "official-bandung-administrasi-ar-5k.geojson")
official_features = json.loads(official_raw)["features"]
assert len(official_features) == 151
official_lookup = {(f["properties"]["wadmkc"], f["properties"]["wadmkd"].lower().replace(" ", "")): f for f in official_features}
polys, rows = {}, []
for district in ADMIN["requested_districts"]:
    for village in district["villages"]:
        key = normal(village)
        item = lookup.get(key)
        if not item:
            raise ValueError(f"No historical polygon: {village}")
        raw, raw_hash = get(f"https://api.github.com/repos/tryfatur/geojson-bandung/git/blobs/{item['sha']}", f"historical-{item['sha']}.json")
        feature = json.loads(base64.b64decode(json.loads(raw)["content"]))["features"][0]
        historical_polygon = transform(WGS_TO_UTM, shape(feature["geometry"]))
        official_feature = official_lookup.get((district["name"], village.lower().replace(" ", "")))
        if not official_feature:
            raise ValueError(f"No official polygon: {district['name']}/{village}")
        if official_feature["properties"].get("kdepum") != feature["properties"].get("id_kelurahan"):
            raise ValueError(f"Administrative code conflict: {district['name']}/{village}")
        polygon = transform(WGS_TO_UTM, shape(official_feature["geometry"]))
        prefix = next((r["prefix"] for r in V1["regions"] if r["village"] == village and r["district"] == district["name"]), PREFIXES.get(village))
        if not prefix:
            raise ValueError(village)
        polys[prefix] = polygon
        rows.append({"prefix": prefix, "district": district["name"], "village": village,
                     "administrative_code_historical": feature["properties"].get("id_kelurahan"),
                     "administrative_code_official": official_feature["properties"].get("kdepum"),
                     "official_feature_id": official_feature["id"],
                     "official_remark": official_feature["properties"].get("remark"),
                     "source_blob": item["sha"], "source_path": item["path"], "source_response_sha256": raw_hash,
                     "valid": polygon.is_valid, "area_km2_official": round(polygon.area / 1e6, 4),
                     "area_km2_official_geodesic": round(abs(GEOD.geometry_area_perimeter(shape(official_feature["geometry"]))[0]) / 1e6, 4),
                     "area_km2_historical": round(historical_polygon.area / 1e6, 4),
                     "official_historical_symmetric_difference_km2": round(polygon.symmetric_difference(historical_polygon).area / 1e6, 4),
                     "bbox_utm48s_m": [round(x, 1) for x in polygon.bounds],
                     "centroid_utm48s_m": [round(polygon.centroid.x, 1), round(polygon.centroid.y, 1)],
                     "point_on_surface_utm48s_m": [round(polygon.representative_point().x, 1), round(polygon.representative_point().y, 1)],
                     "status": "OFFICIAL_BANDUNG_WFS_GEOMETRY_LICENSE_NOT_SPECIFIED"})

adjacency = []
for i, a in enumerate(rows):
    for b in rows[i + 1:]:
        pa, pb = polys[a["prefix"]], polys[b["prefix"]]
        length = pa.boundary.intersection(pb.boundary).length
        overlap = pa.intersection(pb).area
        if length > 1 or overlap > 1:
            adjacency.append({"a": a["prefix"], "b": b["prefix"], "shared_boundary_m": round(length, 1),
                              "overlap_m2": round(overlap, 1)})

core = [s for s in V1["slots"] if s["play_status"] == "EXISTING_PLAYABLE"]
mean_col = sum(s["col"] + .5 for s in core) / 4
mean_row = sum(s["row"] + .5 for s in core) / 4
psl_centroid = polys["PSL"].centroid
union = unary_union(list(polys.values()))
scenarios = []
for width, height in ((300, 150), (450, 225), (600, 300)):
    base_x = psl_centroid.x - mean_col * width
    base_y = psl_centroid.y + mean_row * height
    anchors = []
    for xstep in range(-10, 11):
        for ystep in range(-10, 11):
            ox, oy = base_x + xstep * width / 10, base_y + ystep * height / 10
            conflicts = 0
            for s in core:
                c = box(ox + s["col"] * width, oy - (s["row"] + 1) * height,
                        ox + (s["col"] + 1) * width, oy - s["row"] * height)
                owner = max(polys, key=lambda k: polys[k].intersection(c).area)
                conflicts += owner != "PSL"
            anchors.append((conflicts, xstep * xstep + ystep * ystep, ox, oy))
    best = min(anchors)
    origin_x, origin_y = best[2], best[3]
    west, south, east, north = union.bounds
    cols = range(math.floor((west - origin_x) / width) - 1, math.ceil((east - origin_x) / width) + 1)
    rmin = math.floor((origin_y - north) / height) - 1
    rmax = math.ceil((origin_y - south) / height) + 1
    cells, counts = [], {r["prefix"]: 0 for r in rows}
    for col in cols:
        for row in range(rmin, rmax + 1):
            cell = box(origin_x + col * width, origin_y - (row + 1) * height,
                       origin_x + (col + 1) * width, origin_y - row * height)
            areas = sorted(((p.intersection(cell).area, k) for k, p in polys.items() if p.intersects(cell)), reverse=True)
            if not areas or areas[0][0] < 0.1 * cell.area:
                continue
            winner = areas[0][1]
            counts[winner] += 1
            cells.append({"col": col, "row": row, "village_prefix": winner,
                          "coverage_fraction": round(areas[0][0] / cell.area, 3),
                          "second_village_prefix": areas[1][1] if len(areas) > 1 and areas[1][0] > 0.05 * cell.area else None,
                          "second_fraction": round(areas[1][0] / cell.area, 3) if len(areas) > 1 else 0})
    by_coord = {(c["col"], c["row"]): c for c in cells}
    core_conflicts = []
    for s in core:
        cell = by_coord.get((s["col"], s["row"]))
        if not cell or cell["village_prefix"] != "PSL":
            core_conflicts.append({"slot": s["id"], "grid_owner": cell["village_prefix"] if cell else None})
    v1_comparison = []
    for s in V1["slots"]:
        cell = by_coord.get((s["col"], s["row"]))
        actual = cell["village_prefix"] if cell else None
        v1_comparison.append({"v1_slot_id": s["id"], "v1_region": s["id"].split("-")[0],
                              "candidate_region_at_same_grid_coordinate": actual,
                              "status": "SAME_REGION" if actual == s["id"].split("-")[0] else "DIFFERENT_OR_NO_COVERAGE"})
    # Lock every V1 slot before adding candidates. Geodata may describe a
    # different polygon at a fixed coordinate, but cannot move/rename V1.
    v1_by_coord = {(s["col"], s["row"]): s for s in V1["slots"]}
    for s in V1["slots"]:
        coordinate = (s["col"], s["row"])
        observed = by_coord.get(coordinate)
        by_coord[coordinate] = {"col": s["col"], "row": s["row"],
                                "village_prefix": s["id"].split("-")[0],
                                "coverage_fraction": observed["coverage_fraction"] if observed else 0,
                                "geographic_owner_before_lock": observed["village_prefix"] if observed else None,
                                "locked_v1_slot_id": s["id"]}
    cells = list(by_coord.values())
    counts = {r["prefix"]: 0 for r in rows}
    for c in cells:
        counts[c["village_prefix"]] += 1
    for c in sorted(cells, key=lambda x: (x["village_prefix"], x["row"], x["col"])):
        existing = v1_by_coord.get((c["col"], c["row"]))
        if existing:
            c["candidate_id"] = existing["id"]
            c["name_candidate"] = existing["candidate_name"]
            c["status"] = "LOCKED_EXISTING_V1"
            c["existing_scene_id"] = existing.get("scene_id")
            c["existing_v1_slot_id"] = existing["id"]
            c["play_status"] = existing["play_status"]
            c["content_status"] = existing["content_status"]
            continue
        c["candidate_id"] = f"G{width}-{c['village_prefix']}-{c['col']:+d}-{c['row']:+d}"
        c["name_candidate"] = next(r["village"] for r in rows if r["prefix"] == c["village_prefix"]) + " / grid candidate"
        c["status"] = "PROVISIONAL_GEOMETRIC_GRID_NOT_GAME_ZONE"
        c["existing_scene_id"] = None
        c["existing_v1_slot_id"] = None
        c["play_status"] = "RESERVED_NON_PLAYABLE"
        c["content_status"] = "EMPTY"
    game_graph = {c["candidate_id"]: set() for c in cells}
    candidate_edges = []
    existing_pairs = set()
    for edge in V1["road_connections"]:
        left, right = edge["from"], edge["to"]
        existing_pairs.add(frozenset((left, right)))
        candidate_edges.append({"from": left, "to": right, "bidirectional": True,
                                "status": "LOCKED_EXISTING_V1_EDGE", "v1_status": edge["status"],
                                "river_crossing_status": "UNVERIFIED"})
        game_graph[left].add(right)
        game_graph[right].add(left)
    for c in cells:
        for dx, dy in ((1, 0), (0, 1)):
            n = by_coord.get((c["col"] + dx, c["row"] + dy))
            if n and not (c["existing_v1_slot_id"] and n["existing_v1_slot_id"]):
                candidate_edges.append({"from": c["candidate_id"], "to": n["candidate_id"],
                                        "bidirectional": True, "status": "GEOMETRIC_NEIGHBOR_ONLY_ACCESS_UNVERIFIED",
                                        "river_crossing_status": "UNVERIFIED"})
                game_graph[c["candidate_id"]].add(n["candidate_id"])
                game_graph[n["candidate_id"]].add(c["candidate_id"])
    seen, components = set(), []
    for node in game_graph:
        if node in seen:
            continue
        pending, component = [node], []
        while pending:
            current = pending.pop()
            if current in seen:
                continue
            seen.add(current); component.append(current); pending.extend(game_graph[current] - seen)
        components.append(len(component))
    scenarios.append({"scenario_id": f"GLOBAL_{width}X{height}M", "crs": "EPSG:32748",
                      "anchor": "official Pasirluyu polygon centroid aligned to mean center of four existing scene cells; all 52 V1 slots locked",
                      "origin_utm48s_m": [round(origin_x, 1), round(origin_y, 1)],
                      "origin_shift_from_centroid_alignment_m": [round(origin_x - base_x, 1), round(origin_y - base_y, 1)],
                      "minimum_core_owner_conflicts_found": best[0],
                      "cell_size_m": [width, height], "cell_area_km2": round(width * height / 1e6, 4),
                      "cells_count": len(cells), "edges_count": len(candidate_edges), "components": components,
                      "count_by_prefix": counts, "core_scene_conflicts": core_conflicts,
                      "locked_v1_slot_count": 52, "locked_v1_edge_count": 72,
                      "v1_coordinate_comparison": v1_comparison,
                      "cells": cells, "edges": candidate_edges})

out = {"status": "PROVISIONAL_RESEARCH_NOT_FINAL_ATLAS", "generated_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
       "historical_tree": TREE, "historical_tree_response_sha256": tree_hash,
       "source_license": "OFFICIAL_WFS_METADATA_LICENSE_NOT_SPECIFIED_DO_NOT_REDISTRIBUTE_RAW_POLYGONS",
       "official_source": {"url": WFS_URL, "sha256": official_hash, "features_downloaded": len(official_features),
                           "layer": "geonode:administrasi_ar_5k", "portal_publication_date": "2026-07-14",
                           "metadata_license": "not_specified", "crs": "EPSG:4326"},
       "villages": rows, "adjacency_historical": adjacency,
       "v1_baseline": {"villages": 8, "slots": 52, "edges": 72, "playable": 4},
       "scenarios": scenarios,
       "limits": ["Global grid is one mathematical frame, not calibrated to Earth by measured game anchors.",
                  "Official WFS geometry is available but dataset license is not specified; raw geometry is cached externally.",
                  "Candidate grid neighbors are not verified roads, bridges, or playable portals.",
                  "No scenario is selected as final; V1 registry remains unchanged."]}
(HERE / "world-atlas-three-districts-candidate.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"villages": len(rows), "adjacency_pairs": len(adjacency),
                  "scenarios": [{k: s[k] for k in ("scenario_id", "cells_count", "edges_count", "components", "core_scene_conflicts")} for s in scenarios]}, indent=2))
