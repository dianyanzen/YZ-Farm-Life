"""Project the reviewed citywide design into the anonymous, read-only /maps page."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "docs/game-dev/world-geography/world-atlas-citywide-compact.json"
TARGET = ROOT / "public/maps.html"
TEMPLATE = ROOT / "scripts/world-map/maps-template.html"
atlas = json.loads(SOURCE.read_text(encoding="utf-8"))
assert atlas["status"] == "DESIGN_VALIDATED"
districts = atlas["districts"]
villages = [(district, village) for district in districts for village in district["villages"]]
slots = atlas["slots"]
roads = atlas["roads"]
river = atlas["waterways"][0]
assert len(districts) == 30 and len(villages) == 151
assert sum(s["play_status"] == "EXISTING_PLAYABLE" for s in slots) == 4

projection = {
    "label": "Compact World",
    "districts": [[d["id"], d["name"]] for d in districts],
    "villages": [[v["id"], v["name"], d["id"]] for d, v in villages],
    "cells": [[s["id"], s["village_id"], s["col"], s["row"], s["name"],
               1 if s["play_status"] == "EXISTING_PLAYABLE" else 0] for s in slots],
    "roads": [[r["from"], r["to"], 1 if r["status"] == "LOCKED_V1" else 0] for r in roads],
    "river": river["ordered_slot_ids"],
    "bridge_slots": sorted({x["at_slot"] for x in atlas["crossings"] if x["type"] == "bridge"}),
    "counts": [len(districts), len(villages), len(slots), len(roads)],
}
raw = json.dumps(projection, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
html = TEMPLATE.read_text(encoding="utf-8")
updated, count = re.subn(r'(<script id="atlas-data" type="application/json">).*?(</script>)',
                         lambda m: m.group(1) + raw + m.group(2), html, count=1, flags=re.S)
if count != 1:
    raise ValueError("Missing atlas-data script in public/maps.html")
TARGET.write_text(updated, encoding="utf-8")
print(f"Projected {len(districts)} districts, {len(villages)} villages, {len(slots)} cells, {len(roads)} roads")
