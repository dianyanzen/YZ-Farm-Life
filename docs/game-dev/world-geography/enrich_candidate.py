"""Attach OSM feature evidence to every provisional global-grid candidate cell.

Run after three_districts.py and audit.py. Never infers access from proximity.
"""
import json
from pathlib import Path
from collections import Counter

from pyproj import Transformer
from shapely.geometry import Point, box, shape
from shapely.ops import transform
from shapely.strtree import STRtree

HERE = Path(__file__).resolve().parent
read = lambda name: json.loads((HERE / name).read_text(encoding="utf-8"))
candidate = read("world-atlas-three-districts-candidate.json")
roads = read("world-road-network-reference.json")["roads"]
waters = read("world-hydrography-reference.json")["waterways"]
bridges = read("world-bridge-reference.json")["bridges"]
landmarks = read("world-landmark-reference.json")["landmarks"]
landuses = read("world-landuse-reference.json")["landuse_polygons"]
project = Transformer.from_crs(4326, 32748, always_xy=True).transform


def line_index(rows):
    geoms = [transform(project, shape(row["geometry"])) for row in rows]
    return geoms, STRtree(geoms)


road_geoms, road_tree = line_index(roads)
water_geoms, water_tree = line_index(waters)
poi_geoms = [transform(project, Point(*p["point_lonlat"])) for p in landmarks]
poi_tree = STRtree(poi_geoms)
landuse_geoms = [transform(project, shape(x["geometry"])) for x in landuses]
landuse_tree = STRtree(landuse_geoms)
bridge_ids = {b["source_id"] for b in bridges}
for scenario in candidate["scenarios"]:
    width, height = scenario["cell_size_m"]
    ox, oy = scenario["origin_utm48s_m"]
    for cell in scenario["cells"]:
        footprint = box(ox + cell["col"] * width, oy - (cell["row"] + 1) * height,
                        ox + (cell["col"] + 1) * width, oy - cell["row"] * height)
        nearby_roads = [(road_geoms[int(i)].intersection(footprint).length, roads[int(i)]) for i in road_tree.query(footprint)]
        nearby_water = [(water_geoms[int(i)].intersection(footprint).length, waters[int(i)]) for i in water_tree.query(footprint)]
        nearby_poi = [landmarks[int(i)] for i in poi_tree.query(footprint) if footprint.covers(poi_geoms[int(i)])]
        nearby_landuse = [(landuse_geoms[int(i)].intersection(footprint).area, landuses[int(i)]) for i in landuse_tree.query(footprint)]
        nearby_landuse = sorted((x for x in nearby_landuse if x[0] > 10), key=lambda x: -x[0])
        nearby_roads = sorted((x for x in nearby_roads if x[0] > 1), key=lambda x: -x[0])
        nearby_water = sorted((x for x in nearby_water if x[0] > 1), key=lambda x: -x[0])
        cell["road_evidence"] = [{"source_id": r["source_id"], "name": r["name"], "meters_in_cell": round(length, 1)} for length, r in nearby_roads[:8]]
        cell["water_evidence"] = [{"source_id": r["source_id"], "name": r["name"], "meters_in_cell": round(length, 1)} for length, r in nearby_water[:8]]
        cell["bridge_candidate_ids"] = [r["source_id"] for _, r in nearby_roads if r["source_id"] in bridge_ids]
        cell["public_landmark_evidence"] = [{"source_id": r["source_id"], "name": r["name"], "type": r["type"]} for r in nearby_poi[:12]]
        cell["landuse_evidence"] = [{"source_id": r["source_id"], "landuse": r["landuse"],
                                     "area_m2_in_cell": round(area, 1)} for area, r in nearby_landuse[:8]]
        cell["character_evidence"] = {"road_classes": dict(Counter(r["class"] for _, r in nearby_roads)),
                                      "public_poi_types": dict(Counter(r["type"] for r in nearby_poi)),
                                      "landuse_types": dict(Counter(r["landuse"] for _, r in nearby_landuse)),
                                      "status": "OSM_PARTIAL_OBSERVATION_NOT_FINAL_ZONE_CHARACTER"}
        if cell["existing_v1_slot_id"]:
            continue
        regional = next(r for r in candidate["villages"] if r["prefix"] == cell["village_prefix"])
        cx = ox + (cell["col"] + .5) * width
        cy = oy - (cell["row"] + .5) * height
        center = regional["centroid_utm48s_m"]
        east = "Timur" if cx - center[0] > width * .35 else "Barat" if cx - center[0] < -width * .35 else "Tengah"
        north = "Utara" if cy - center[1] > height * .35 else "Selatan" if cy - center[1] < -height * .35 else "Tengah"
        direction = " ".join(x for x in (north, east) if x != "Tengah") or "Tengah"
        cell["name_candidate"] = f"Zona {regional['village']} {direction} ({cell['col']},{cell['row']})"
        cell["name_status"] = "PROVISIONAL_GRID_DIRECTION_NOT_LOCAL_TOPONYM"
    by_id = {c["candidate_id"]: c for c in scenario["cells"]}
    for edge in scenario["edges"]:
        a, b = by_id[edge["from"]], by_id[edge["to"]]
        common_road = {r["source_id"] for r in a["road_evidence"]} & {r["source_id"] for r in b["road_evidence"]}
        common_water = {r["source_id"] for r in a["water_evidence"]} & {r["source_id"] for r in b["water_evidence"]}
        edge["common_osm_road_way_ids"] = sorted(common_road)
        edge["common_osm_water_way_ids"] = sorted(common_water)
        edge["river_crossing_status"] = "REQUIRES_BRIDGE_REVIEW" if common_water else "UNVERIFIED"
        edge["access_status"] = "UNVERIFIED_EVEN_IF_COMMON_WAY"
        edge["bridge_candidate_ids"] = sorted(set(a["bridge_candidate_ids"]) | set(b["bridge_candidate_ids"])) if common_water else []

(HERE / "world-atlas-three-districts-candidate.json").write_text(json.dumps(candidate, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"scenarios": [{"id": s["scenario_id"], "cells": len(s["cells"]),
                                 "cells_with_roads": sum(bool(c["road_evidence"]) for c in s["cells"]),
                                 "cells_with_water": sum(bool(c["water_evidence"]) for c in s["cells"]),
                                 "cells_with_poi": sum(bool(c["public_landmark_evidence"]) for c in s["cells"]),
                                 "cells_with_landuse": sum(bool(c["landuse_evidence"]) for c in s["cells"]),
                                 "edges_requiring_bridge_review": sum(e["river_crossing_status"] == "REQUIRES_BRIDGE_REVIEW" for e in s["edges"])} for s in candidate["scenarios"]]}, indent=2))
