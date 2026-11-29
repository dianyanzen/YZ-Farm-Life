"""Validate atlas invariants and generated geographic evidence. Run after audit.py."""
import json
from pathlib import Path
from collections import deque
from shapely.geometry import shape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
read = lambda p: json.loads(p.read_text(encoding="utf-8"))
atlas = read(ROOT / "world-atlas-v1.json")
slots = atlas["slots"]
edges = atlas["road_connections"]
ids = {s["id"] for s in slots}
coords = {(s["col"], s["row"]) for s in slots}
assert len(slots) == len(ids) == len(coords) == 52
assert len(edges) == 72
by_id = {s["id"]: s for s in slots}
graph = {key: set() for key in ids}
edge_pairs = set()
for edge in edges:
    a, b = edge["from"], edge["to"]
    assert a in ids and b in ids and a != b and edge["bidirectional"]
    assert abs(by_id[a]["col"] - by_id[b]["col"]) + abs(by_id[a]["row"] - by_id[b]["row"]) == 1
    pair = frozenset((a, b))
    assert pair not in edge_pairs
    edge_pairs.add(pair)
    graph[a].add(b); graph[b].add(a)
visited = {"PSL-02"}; queue = deque(visited)
while queue:
    for neighbor in graph[queue.popleft()] - visited:
        visited.add(neighbor); queue.append(neighbor)
assert visited == ids
assert sum(s["play_status"] == "EXISTING_PLAYABLE" for s in slots) == 4
boundaries = read(HERE / "world-village-boundary-reference.json")["villages"]
assert len(boundaries) == 8 and all(x["valid"] and x["metric_crs"] == "EPSG:32748" for x in boundaries)
roads = read(HERE / "world-road-network-reference.json")["roads"]
water = read(HERE / "world-hydrography-reference.json")["waterways"]
bridges = read(HERE / "world-bridge-reference.json")["bridges"]
assert roads and water
assert all(shape(x["geometry"]).is_valid for x in roads + water)
assert len({x["source_id"] for x in roads}) == len(roads)
assert len({x["source_id"] for x in water}) == len(water)
assert len(read(HERE / "world-atlas-slot-mapping-review.json")["slots"]) == 52
assert len(read(HERE / "world-atlas-connectivity-review.json")["connections"]) == 72
print(json.dumps({"result": "PASS_STATIC_AND_OSM_GEOMETRY", "slots": len(slots), "reachable": len(visited),
                  "edges": len(edges), "historical_polygons": len(boundaries), "roads": len(roads),
                  "waterways": len(water), "osm_bridge_tagged": len(bridges),
                  "osm_bridge_water_crossings": sum(bool(x["osm_water_crossings"]) for x in bridges)}, indent=2))
