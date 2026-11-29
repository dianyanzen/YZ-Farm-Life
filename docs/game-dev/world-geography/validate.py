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
assert len(boundaries) == 18 and all(x["valid"] and x["metric_crs"] == "EPSG:32748" for x in boundaries)
roads = read(HERE / "world-road-network-reference.json")["roads"]
water = read(HERE / "world-hydrography-reference.json")["waterways"]
bridges = read(HERE / "world-bridge-reference.json")["bridges"]
assert roads and water
assert all(shape(x["geometry"]).is_valid for x in roads + water)
assert len({x["source_id"] for x in roads}) == len(roads)
assert len({x["source_id"] for x in water}) == len(water)
assert len(read(HERE / "world-atlas-slot-mapping-review.json")["slots"]) == 52
assert len(read(HERE / "world-atlas-connectivity-review.json")["connections"]) == 72
candidate = read(HERE / "world-atlas-three-districts-candidate.json")
assert len(candidate["villages"]) == 18
assert len({v["administrative_code_official"] for v in candidate["villages"]}) == 18
assert all(v["valid"] for v in candidate["villages"])
for scenario in candidate["scenarios"]:
    cells, candidate_edges = scenario["cells"], scenario["edges"]
    assert scenario["locked_v1_slot_count"] == 52 and scenario["locked_v1_edge_count"] == 72
    locked = {c["candidate_id"]: c for c in cells if c["existing_v1_slot_id"]}
    assert set(locked) == ids
    for slot in slots:
        cell = locked[slot["id"]]
        assert (cell["col"], cell["row"], cell["village_prefix"], cell["name_candidate"], cell["play_status"], cell["content_status"]) == (
            slot["col"], slot["row"], slot["id"].split("-")[0], slot["candidate_name"], slot["play_status"], slot["content_status"])
    locked_edges = {frozenset((e["from"], e["to"])): e for e in candidate_edges if e["status"] == "LOCKED_EXISTING_V1_EDGE"}
    assert len(locked_edges) == 72
    for edge in edges:
        assert locked_edges[frozenset((edge["from"], edge["to"]))]["v1_status"] == edge["status"]
    assert len(cells) == len({c["candidate_id"] for c in cells}) == len({(c["col"], c["row"]) for c in cells})
    assert {c["village_prefix"] for c in cells} == {v["prefix"] for v in candidate["villages"]}
    assert scenario["components"] == [len(cells)] and not scenario["core_scene_conflicts"]
    candidate_by_id = {c["candidate_id"]: c for c in cells}
    candidate_graph = {key: set() for key in candidate_by_id}
    candidate_pairs = set()
    for edge in candidate_edges:
        left, right = edge["from"], edge["to"]
        assert left in candidate_by_id and right in candidate_by_id and left != right
        assert abs(candidate_by_id[left]["col"] - candidate_by_id[right]["col"]) + abs(candidate_by_id[left]["row"] - candidate_by_id[right]["row"]) == 1
        pair = frozenset((left, right))
        assert pair not in candidate_pairs
        candidate_pairs.add(pair)
        candidate_graph[left].add(right); candidate_graph[right].add(left)
    candidate_seen = {next(iter(candidate_by_id))}; pending = list(candidate_seen)
    while pending:
        for neighbor in candidate_graph[pending.pop()] - candidate_seen:
            candidate_seen.add(neighbor); pending.append(neighbor)
    assert len(candidate_seen) == len(cells)
    assert sum(c["play_status"] == "EXISTING_PLAYABLE" for c in cells) == 4
    assert all(c["play_status"] == "RESERVED_NON_PLAYABLE" and c["content_status"] == "EMPTY" for c in cells if not c["existing_v1_slot_id"])
    road_ids = {r["source_id"] for r in roads}
    water_ids = {w["source_id"] for w in water}
    for cell in cells:
        assert all(r["source_id"] in road_ids for r in cell["road_evidence"])
        assert all(w["source_id"] in water_ids for w in cell["water_evidence"])
    assert all(e["bidirectional"] and e["river_crossing_status"] in ("UNVERIFIED", "REQUIRES_BRIDGE_REVIEW")
               and e["access_status"] == "UNVERIFIED_EVEN_IF_COMMON_WAY" for e in candidate_edges)
print(json.dumps({"result": "PASS_STATIC_AND_OSM_GEOMETRY", "slots": len(slots), "reachable": len(visited),
                  "edges": len(edges), "official_wfs_polygons": len(boundaries), "roads": len(roads),
                  "waterways": len(water), "osm_bridge_tagged": len(bridges),
                  "osm_bridge_water_crossings": sum(bool(x["osm_water_crossings"]) for x in bridges),
                  "candidate_scenarios": [(s["cells_count"], s["edges_count"]) for s in candidate["scenarios"]]}, indent=2))
