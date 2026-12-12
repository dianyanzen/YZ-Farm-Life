"""Reduce cached Bandung WFS geometry to village order only.

Raw polygons and coordinates remain outside the repository because the WFS
metadata did not specify a redistribution license. This is design reference.
"""
from hashlib import sha256
from pathlib import Path
import json
import os
import re
import tempfile

from shapely.geometry import shape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SOURCE = Path(os.environ.get("YZ_ATLAS_WFS_CACHE", Path(tempfile.gettempdir()) / "yz-world-atlas-geography" / "official-bandung-administrasi-ar-5k.geojson"))
ADMIN = json.loads((ROOT / "src/lib/game/data/bandung-master-registry.json").read_text(encoding="utf-8"))
FEATURES = json.loads(SOURCE.read_text(encoding="utf-8"))["features"]
assert len(FEATURES) == 151

def norm(value):
    return re.sub("[^a-z0-9]", "", value.lower())

aliases = {"cijawura": "cijaura", "cihargeulis": "cihaurgeulis"}
features = {(norm(f["properties"]["wadmkc"]), norm(f["properties"]["wadmkd"])): f for f in FEATURES}
districts = {}
for district in ADMIN["districts"]:
    rows = []
    for village in district["villages"]:
        key = aliases.get(norm(village["name"]), norm(village["name"]))
        feature = features[(norm(district["name"]), key)]
        centroid = shape(feature["geometry"]).centroid
        rows.append((village["id"], centroid.x, centroid.y))
    districts[district["id"]] = {
        "west_to_east": [r[0] for r in sorted(rows, key=lambda r: (r[1], r[2]))],
        "north_to_south": [r[0] for r in sorted(rows, key=lambda r: (-r[2], r[1]))],
    }
output = {
    "status": "GEOGRAPHY_REFERENCE_ONLY_PROVISIONAL",
    "source": "Pemkot Bandung WFS geonode:administrasi_ar_5k, 151 features",
    "source_sha256": sha256(SOURCE.read_bytes()).hexdigest(),
    "source_license": "NOT_SPECIFIED_RAW_GEOMETRY_NOT_REDISTRIBUTED",
    "geometry_or_coordinates_included": False,
    "districts": districts,
}
(HERE / "world-atlas-v2-orientation-reference.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Stored ordinal orientation for {len(districts)} districts and {sum(len(x['west_to_east']) for x in districts.values())} villages")
