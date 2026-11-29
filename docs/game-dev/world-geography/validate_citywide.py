"""Independent structural QA for the citywide game design atlas."""
from collections import Counter, deque
from pathlib import Path
import json

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent
atlas = json.loads((HERE / "world-atlas-citywide-compact.json").read_text(encoding="utf-8"))
admin = json.loads((HERE / "bandung-admin-citywide-snapshot.json").read_text(encoding="utf-8"))
runtime_registry = HERE.parents[2] / "src/lib/game/data/bandung-master-registry.json"
if runtime_registry.exists() and json.loads(runtime_registry.read_text(encoding="utf-8")) != admin:
    raise AssertionError("Administrative snapshot differs from canonical runtime registry")
v1 = json.loads((DOCS / "world-atlas-v1.json").read_text(encoding="utf-8"))
seed_data = json.loads((HERE / "world-atlas-three-districts-candidate.json").read_text(encoding="utf-8"))
seed = next(s for s in seed_data["scenarios"] if s["scenario_id"] == "GLOBAL_600X300M")

def pair(a, b):
    return tuple(sorted((a, b)))

def check(condition, message):
    if not condition:
        raise AssertionError(message)

districts = {d["id"]: d for d in admin["districts"]}
villages = {v["id"]: (d, v) for d in admin["districts"] for v in d["villages"]}
slots = {s["id"]: s for s in atlas["slots"]}
positions = {(s["col"], s["row"]): s["id"] for s in atlas["slots"]}
check(len(districts) == 30 and len(villages) == 151, "canonical administration count")
check(len(atlas["districts"]) == 30, "atlas districts")
check(len(slots) == len(atlas["slots"]) == len(positions), "duplicate slot ID or coordinate")
check({s["village_id"] for s in slots.values()} == set(villages), "missing or extra village")
for s in slots.values():
    check(s["village_id"] in villages and s["district_id"] == villages[s["village_id"]][0]["id"], f"wrong parent: {s['id']}")
    check(s["play_status"] in {"EXISTING_PLAYABLE", "RESERVED_NON_PLAYABLE"}, f"play status: {s['id']}")
    check(s["play_status"] == "EXISTING_PLAYABLE" or s["content_status"] == "EMPTY", f"nonempty reserve: {s['id']}")
check(sum(s["play_status"] == "EXISTING_PLAYABLE" for s in slots.values()) == 4, "playable count")
for old in v1["slots"]:
    s = slots.get(old["id"])
    check(s and (s["col"], s["row"]) == (old["col"], old["row"]) and
          (s["district"], s["village"]) == (old["district"], old["village"]), f"V1 slot changed: {old['id']}")
for old in seed["cells"]:
    s = slots.get(old["candidate_id"])
    check(s and (s["col"], s["row"]) == (old["col"], old["row"]), f"seed slot changed: {old['candidate_id']}")

roads = {r["id"]: r for r in atlas["roads"]}
road_pairs = {pair(r["from"], r["to"]) for r in roads.values()}
check(len(roads) == len(road_pairs), "duplicate road")
for old in v1["road_connections"]:
    check(pair(old["from"], old["to"]) in road_pairs, f"V1 road missing: {old}")
for old in seed["edges"]:
    check(pair(old["from"], old["to"]) in road_pairs, f"seed road missing: {old}")
opposite = {"N": "S", "S": "N", "E": "W", "W": "E"}
for r in roads.values():
    a, b = slots[r["from"]], slots[r["to"]]
    dx, dy = b["col"] - a["col"], b["row"] - a["row"]
    check(abs(dx) + abs(dy) == 1, f"non-cardinal road: {r['id']}")
    check(r["from_port"]["side"] == {(0,-1):"N",(1,0):"E",(0,1):"S",(-1,0):"W"}[(dx,dy)], f"road port side: {r['id']}")
    check(r["to_port"]["side"] == opposite[r["from_port"]["side"]], f"road seam pair: {r['id']}")
    check(r["from_port"]["position"] == r["to_port"]["position"] and r["from_port"]["width"] == r["to_port"]["width"], f"road seam dimensions: {r['id']}")
adj = {sid: set() for sid in slots}
for r in roads.values():
    adj[r["from"]].add(r["to"])
    adj[r["to"]].add(r["from"])
seen, queue = {"PSL-02"}, deque(["PSL-02"])
while queue:
    for next_id in adj[queue.popleft()]:
        if next_id not in seen:
            seen.add(next_id)
            queue.append(next_id)
check(seen == set(slots), "isolated slots")

check(len(atlas["waterways"]) == 1, "waterway count")
river = atlas["waterways"][0]
ordered = river["ordered_slot_ids"]
check(len(ordered) == len(set(ordered)) == len(river["seams"]) + 1, "water path repeats or breaks")
check(ordered.index("PSL-02") < ordered.index("WAT-01") < ordered.index("PSL-04"), "story route")
check(slots[ordered[0]]["row"] == min(s["row"] for s in slots.values()), "not at north atlas boundary")
check(slots[ordered[-1]]["row"] == max(s["row"] for s in slots.values()), "not at south atlas boundary")
for i, seam in enumerate(river["seams"]):
    check((seam["from"], seam["to"]) == (ordered[i], ordered[i+1]), f"water direction: {seam['id']}")
    a, b = slots[seam["from"]], slots[seam["to"]]
    dx, dy = b["col"] - a["col"], b["row"] - a["row"]
    check(abs(dx) + abs(dy) == 1, f"water leap: {seam['id']}")
    port_a, port_b = seam["from_port"], seam["to_port"]
    check(port_a["side"] == {(0,-1):"N",(1,0):"E",(0,1):"S",(-1,0):"W"}[(dx,dy)], f"water side: {seam['id']}")
    check(port_b["side"] == opposite[port_a["side"]] and port_a["position"] == port_b["position"] and port_a["width"] == port_b["width"], f"water seam mismatch: {seam['id']}")
    check(port_a["direction"] == "out" and port_b["direction"] == "in", f"water direction port: {seam['id']}")
    check(any(p["seam_id"] == seam["id"] for p in a["water_ports"]) and any(p["seam_id"] == seam["id"] for p in b["water_ports"]), f"slot water port missing: {seam['id']}")

crossings = {x["id"]: x for x in atlas["crossings"]}
check(len(crossings) == len(atlas["crossings"]), "duplicate crossing")
for road in roads.values():
    touches_water = road["from"] in ordered or road["to"] in ordered
    check(bool(road.get("crossing_id")) == touches_water, f"road-water structure missing: {road['id']}")
    if touches_water:
        crossing = crossings.get(road["crossing_id"])
        check(crossing and crossing["road_id"] == road["id"] and crossing["stream_id"] == river["id"] and crossing["type"] in {"bridge", "riverside_causeway"}, f"invalid crossing: {road['id']}")

counts = atlas["counts"]
check((counts["slots"], counts["roads"], counts["water_seams"], counts["crossings"]) ==
      (len(slots), len(roads), len(river["seams"]), len(crossings)), "stale counts")
print(f"PASS: 30 districts, 151 villages, {len(slots)} slots, {len(roads)} roads, {len(river['seams'])} river seams, {len(crossings)} structures; 52 V1 slots and 72 V1 roads intact")
