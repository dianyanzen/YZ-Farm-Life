"""Rebuild planning-only geographic evidence. Requires shapely and pyproj.

Raw OSM and historical geometries are cached outside the repository; only derived
measurements and source identifiers are committed. Run: python audit.py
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
import xml.etree.ElementTree as ET

from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, shape
from shapely.ops import polygonize, transform, unary_union

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).resolve().parent
CACHE = Path(os.environ.get("YZ_ATLAS_CACHE", Path(tempfile.gettempdir()) / "yz-world-atlas-geography"))
CACHE.mkdir(parents=True, exist_ok=True)
V1_REGIONS = json.loads((ROOT / "world-atlas-v1.json").read_text(encoding="utf-8"))["regions"]
candidate_path = OUT / "world-atlas-three-districts-candidate.json"
if candidate_path.exists():
    REGIONS = [{"prefix": x["prefix"], "district": x["district"], "village": x["village"],
                "historical_blob_sha": x["source_blob"], "historical_polygon_area_km2": x["area_km2_historical"]}
               for x in json.loads(candidate_path.read_text(encoding="utf-8"))["villages"]]
else:
    REGIONS = V1_REGIONS
WGS_TO_UTM = Transformer.from_crs(4326, 32748, always_xy=True).transform
NOW = dt.datetime.now(dt.timezone.utc).isoformat()


def fetch(url, name):
    path = CACHE / name
    if not path.exists():
        req = urllib.request.Request(url, headers={"User-Agent": "YZ-Farm-Life/WorldAtlasResearch (planning only)"})
        with urllib.request.urlopen(req, timeout=90) as response:
            path.write_bytes(response.read())
    data = path.read_bytes()
    return data, {"url": url, "cache_name": name, "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}


def dump(name, payload):
    (OUT / name).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def json_blob(sha):
    url = f"https://api.github.com/repos/tryfatur/geojson-bandung/git/blobs/{sha}"
    raw, record = fetch(url, f"historical-{sha}.json")
    obj = json.loads(base64.b64decode(json.loads(raw)["content"]))
    return shape(obj["features"][0]["geometry"]), record


polys = {}
poly_sources = {}
official_by_code = {}
if candidate_path.exists():
    official_info = json.loads(candidate_path.read_text(encoding="utf-8"))["official_source"]
    official_raw, official_record = fetch(official_info["url"], "official-bandung-administrasi-ar-5k.geojson")
    official_by_code = {f["properties"]["kdepum"]: f for f in json.loads(official_raw)["features"]}
    candidate_codes = {x["prefix"]: x["administrative_code_official"] for x in json.loads(candidate_path.read_text(encoding="utf-8"))["villages"]}
for region in REGIONS:
    historical, historical_src = json_blob(region["historical_blob_sha"])
    if official_by_code:
        polygon = shape(official_by_code[candidate_codes[region["prefix"]]]["geometry"])
        src = {"official_feature_id": official_by_code[candidate_codes[region["prefix"]]]["id"],
               "official_wfs_sha256": official_record["sha256"], "historical_comparator_sha256": historical_src["sha256"]}
    else:
        polygon, src = historical, historical_src
    polys[region["prefix"]] = polygon
    poly_sources[region["prefix"]] = src

metric = {k: transform(WGS_TO_UTM, v) for k, v in polys.items()}
boundaries = []
for a in range(len(REGIONS)):
    for b in range(a + 1, len(REGIONS)):
        left, right = REGIONS[a]["prefix"], REGIONS[b]["prefix"]
        common = metric[left].boundary.intersection(metric[right].boundary).length
        overlap = metric[left].intersection(metric[right]).area
        if common > 1 or overlap > 1:
            boundaries.append({"a": left, "b": right, "shared_boundary_m": round(common, 1), "overlap_m2": round(overlap, 1)})

village_rows = []
for r in REGIONS:
    k = r["prefix"]
    p, m = polys[k], metric[k]
    point = p.representative_point()
    village_rows.append({
        "id": k, "district": r["district"], "village": r["village"], "source_type": "OFFICIAL_WFS_LICENSE_NOT_SPECIFIED" if official_by_code else "UNLICENSED_HISTORICAL_COMPARATOR",
        "historical_comparator_blob_sha": r["historical_blob_sha"], "official_feature_id": src.get("official_feature_id"),
        "crs": "EPSG:4326" if official_by_code else "OGC:CRS84", "metric_crs": "EPSG:32748",
        "valid": p.is_valid, "empty": p.is_empty, "geometry_type": p.geom_type,
        "area_km2": round(m.area / 1e6, 4), "bbox_lonlat": [round(x, 7) for x in p.bounds],
        "centroid_lonlat": [round(p.centroid.x, 7), round(p.centroid.y, 7)],
        "point_on_surface_lonlat": [round(point.x, 7), round(point.y, 7)],
        "historical_comparator_area_km2": r["historical_polygon_area_km2"],
        "official_boundary_status": "WFS_VERIFICATION_TECHNICAL_2025" if official_by_code else "UNVERIFIED"
    })

# Independent OSM administrative relation for Pasirluyu. A relation is assembled
# from member ways rather than its label point or its bounding rectangle.
relation_raw, relation_source = fetch("https://api.openstreetmap.org/api/0.6/relation/13290170/full", "osm-relation-13290170-full.xml")
relation_tree = ET.fromstring(relation_raw)
relation_nodes = {n.attrib["id"]: (float(n.attrib["lon"]), float(n.attrib["lat"])) for n in relation_tree.findall("node")}
relation_ways = {w.attrib["id"]: w for w in relation_tree.findall("way")}
relation = next(r for r in relation_tree.findall("relation") if r.attrib["id"] == "13290170")
outer_lines = []
for member in relation.findall("member"):
    if member.attrib.get("type") != "way" or member.attrib.get("role") != "outer":
        continue
    w = relation_ways[member.attrib["ref"]]
    outer_lines.append(LineString([relation_nodes[n.attrib["ref"]] for n in w.findall("nd")]))
osm_polygons = list(polygonize(unary_union(outer_lines)))
if osm_polygons:
    osm_pasirluyu = unary_union(osm_polygons)
    osm_m = transform(WGS_TO_UTM, osm_pasirluyu)
    comparison_m = metric["PSL"]
    osm_boundary_comparison = {"source_id": "osm:relation/13290170", "source_version": relation.attrib.get("version"),
        "valid": osm_pasirluyu.is_valid, "polygon_count": len(osm_polygons),
        "area_km2": round(osm_m.area / 1e6, 4), "comparison_area_km2": round(comparison_m.area / 1e6, 4),
        "comparison_source": "OFFICIAL_WFS" if official_by_code else "HISTORICAL",
        "intersection_km2": round(osm_m.intersection(comparison_m).area / 1e6, 4),
        "symmetric_difference_km2": round(osm_m.symmetric_difference(comparison_m).area / 1e6, 4),
        "bbox_lonlat": [round(x, 7) for x in osm_pasirluyu.bounds],
        "status": "OSM_COMPARATOR_NOT_OFFICIAL"}
else:
    osm_boundary_comparison = {"source_id": "osm:relation/13290170", "status": "ASSEMBLY_FAILED"}

# OSM API map is a real geometry snapshot, not a rendered basemap. The padded
# polygon union bounds are split into <=0.009-degree cells for reliable fetch.
west, south, east, north = unary_union(list(polys.values())).bounds
pad = 0.002
west, south, east, north = west - pad, south - pad, east + pad, north + pad
step = 0.009
nx, ny = math.ceil((east - west) / step), math.ceil((north - south) / step)
nodes, node_tags, ways, osm_sources = {}, {}, {}, []
for ix in range(nx):
    for iy in range(ny):
        x0, x1 = west + ix * step, min(east, west + (ix + 1) * step)
        y0, y1 = south + iy * step, min(north, south + (iy + 1) * step)
        url = f"https://api.openstreetmap.org/api/0.6/map?bbox={x0:.7f},{y0:.7f},{x1:.7f},{y1:.7f}"
        raw, source = fetch(url, f"osm-global-{x0:.4f}-{y0:.4f}-{x1:.4f}-{y1:.4f}.xml")
        osm_sources.append(source)
        tree = ET.fromstring(raw)
        for n in tree.findall("node"):
            nodes[n.attrib["id"]] = (float(n.attrib["lon"]), float(n.attrib["lat"]))
            if n.findall("tag"):
                node_tags[n.attrib["id"]] = {t.attrib["k"]: t.attrib["v"] for t in n.findall("tag")}
        for w in tree.findall("way"):
            ways[w.attrib["id"]] = w

road_rows, water_rows, bridge_rows, landmark_rows, landuse_rows = [], [], [], [], []
scope_union = unary_union(list(polys.values()))
for osm_id, way in ways.items():
    tags = {t.attrib["k"]: t.attrib["v"] for t in way.findall("tag")}
    coords = [nodes[n.attrib["ref"]] for n in way.findall("nd") if n.attrib["ref"] in nodes]
    if "landuse" in tags and len(coords) >= 4 and coords[0] == coords[-1]:
        land_polygon = Polygon(coords)
        if land_polygon.is_valid and land_polygon.intersects(scope_union):
            landuse_rows.append({"source_id": f"osm:way/{osm_id}", "landuse": tags["landuse"],
                                 "geometry": land_polygon.__geo_interface__,
                                 "villages_intersected_boundary": [r["prefix"] for r in REGIONS if land_polygon.intersects(polys[r["prefix"]])],
                                 "source_status": "OSM_LANDUSE_POLYGON_INCOMPLETE_COVERAGE"})
    kind = "road" if "highway" in tags else "water" if "waterway" in tags else None
    if not kind:
        continue
    if len(coords) < 2:
        continue
    line = LineString(coords)
    crossed = [r["prefix"] for r in REGIONS if line.intersects(polys[r["prefix"]])]
    if not crossed:
        continue
    row = {"source_id": f"osm:way/{osm_id}", "source_version": way.attrib.get("version"), "source_timestamp": way.attrib.get("timestamp"),
           "name": tags.get("name"), "class": tags.get("highway" if kind == "road" else "waterway"),
           "villages_intersected_boundary": crossed, "length_m_inside_scope": round(transform(WGS_TO_UTM, line.intersection(scope_union)).length, 1),
           "bbox_lonlat": [round(v, 7) for v in line.bounds], "geometry": {"type": "LineString", "coordinates": coords},
           "bridge": tags.get("bridge"), "layer": tags.get("layer"), "tunnel": tags.get("tunnel"),
           "source_status": "OSM_GEOMETRY_WITH_OFFICIAL_WFS_OVERLAY" if official_by_code else "OSM_GEOMETRY_WITH_HISTORICAL_POLYGON_OVERLAY"}
    (road_rows if kind == "road" else water_rows).append(row)
    if kind == "road" and tags.get("bridge") not in (None, "no"):
        bridge_rows.append({"source_id": row["source_id"], "name": row["name"], "bridge_tag": tags["bridge"],
                            "waterway_crossing_status": "UNVERIFIED", "villages_intersected_boundary": crossed})

for osm_id, tags in node_tags.items():
    # Public facilities only; no names of people or private businesses.
    if not any(t in tags for t in ("amenity", "public_transport", "leisure", "historic")):
        continue
    if not tags.get("name"):
        continue
    coord = nodes[osm_id]
    crossed = [r["prefix"] for r in REGIONS if polys[r["prefix"]].covers(Point(coord))]
    if crossed:
        landmark_rows.append({"source_id": f"osm:node/{osm_id}", "name": tags["name"],
                              "type": next((tags[t] for t in ("amenity", "public_transport", "leisure", "historic") if t in tags), None),
                              "point_lonlat": coord, "villages_containing_boundary": crossed,
                              "status": "OSM_POINT_OFFICIAL_WFS_BOUNDARY_OVERLAY" if official_by_code else "OSM_POINT_HISTORICAL_BOUNDARY_OVERLAY"})

for bridge in bridge_rows:
    road = next(r for r in road_rows if r["source_id"] == bridge["source_id"])
    line = shape(road["geometry"])
    matches = []
    for water in water_rows:
        intersection = line.intersection(shape(water["geometry"]))
        if not intersection.is_empty:
            matches.append({"water_source_id": water["source_id"], "water_name": water["name"],
                            "intersection_geometry": intersection.__geo_interface__})
    bridge["osm_water_crossings"] = matches
    bridge["waterway_crossing_status"] = "OSM_TAG_AND_GEOMETRY_SUPPORT" if matches else "UNVERIFIED"

atlas = json.loads((ROOT / "world-atlas-v1.json").read_text(encoding="utf-8"))
slots = atlas.get("slots", [])
edges = atlas.get("road_connections", [])
slot_rows = []
for s in slots:
    slot_rows.append({"slot_id": s["id"], "region": s["id"].split("-")[0], "v1_col": s.get("col"), "v1_row": s.get("row"),
                      "geo_point": None, "mapped_road_ids": [], "mapped_water_ids": [],
                      "status": "UNVERIFIED_NO_CALIBRATED_GAME_GEO_TRANSFORM", "recommendation": "Retain V1 position pending calibrated game-to-Earth anchor and owner review"})
edge_rows = []
for e in edges:
    left, right = e["from"].split("-")[0], e["to"].split("-")[0]
    shared = next((x for x in boundaries if {x["a"], x["b"]} == {left, right}), None) if left != right else None
    cross_roads = [r["source_id"] for r in road_rows if left != right and left in r["villages_intersected_boundary"] and right in r["villages_intersected_boundary"]]
    edge_rows.append({"from": e.get("from"), "to": e.get("to"), "v1_status": e.get("status"),
                      "geographic_status": "UNVERIFIED", "regional_shared_boundary_m": shared["shared_boundary_m"] if shared else None,
                      "candidate_same_way_crossing_ids": cross_roads[:20], "candidate_same_way_crossing_count": len(cross_roads),
                      "road_source_id": None, "bridge_source_id": None,
                      "reason": "Neither slot endpoint has a verified geographic footprint; regional evidence cannot certify a slot edge"})

dump("world-geography-source-manifest.json", {"as_of_utc": NOW,
    "official_wfs_source": official_record if official_by_code else None,
    "official_wfs_metadata": {"url": "https://geodata.bandung.go.id/api/v2/datasets/?filter%7Bname%7D=administrasi_ar_5k",
                              "publication_date": "2026-07-14T03:53:39Z", "license_identifier": "not_specified",
                              "feature_remark": "Hasil Kesepakatan | Verifikasi Teknis 2025"} if official_by_code else None,
    "commercial_visual_crosscheck": [
        {"service": "Google Maps", "url": "https://www.google.com/maps/@-6.945,107.622,14z", "date": "2026-11-29", "method": "Single browser visual inspection of district overview; no imagery or geometry retained", "scope": "Regional overview only; not all 18 villages individually verified", "status": "PARTIAL"},
        {"service": "Google Earth", "url": "https://earth.google.com/web/@-6.945,107.622,1000a,10000d,35y,0h,0t,0r", "date": "2026-11-29", "method": "Single browser visual inspection of satellite overview; no imagery or geometry retained", "scope": "Regional overview only; not all 18 villages individually verified", "status": "PARTIAL"}
    ],
    "historical_repository_tree": "9b8ae6b522b8d409152d00801c4722820f25012e", "historical_license_status": "NO_LICENSE_FOUND_DO_NOT_REDISTRIBUTE_RAW",
    "historical_polygon_sources": poly_sources,
    "osm_pasirluyu_relation_source": relation_source,
    "osm_map_sources": osm_sources, "osm_license": "ODbL 1.0; © OpenStreetMap contributors",
    "raw_storage": "External cache only, path controlled by YZ_ATLAS_CACHE", "official_boundary_status": "AVAILABLE_LICENSE_NOT_SPECIFIED" if official_by_code else "UNAVAILABLE",
    "official_source_attempts": [
        {"name": "Bandung Geodata", "url": "https://geodata.bandung.go.id/", "result": "151-feature official WFS acquired; metadata license not specified, raw geometry cached outside repository" if official_by_code else "Landing page accessible; no polygon snapshot acquired"},
        {"name": "BIG BATAS_DESAKEL_AR", "url": "https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_DESAKEL_AR/MapServer/0/query", "result": "TLS handshake timeout; no geometry acquired"}
    ],
    "secondary_statistical_source": {"name": "BPS Bandung Kidul 2022 village area", "url": "https://bandungkota.bps.go.id/id/statistics-table/1/MjIxMCMx/total-population--percentage-distribution-of-population--area--population-density--and-sex-ratio-o-by-village-in-bandung-kidul-subdistrict--2022.html", "wates_km2": 1.57},
    "rdtr_2024_reference": {"name": "Peraturan Wali Kota Bandung 29/2024 RDTR 2024–2044, Pasal 10", "url": "https://jdih.bandung.go.id/index.php/media/1661f413-41e3-4e92-a96d-71ba515ad0ee?download=true", "wates_entire_block_km2": 0.5994, "interpretation_status": "CONFLICTS_WITH_WFS_AND_BPS_REQUIRES_RECONCILIATION"}})
dump("world-village-boundary-reference.json", {"status": "OFFICIAL_WFS_WITH_OSM_HISTORICAL_COMPARATORS" if official_by_code else "HISTORICAL_AND_OSM_COMPARATORS_ONLY", "villages": village_rows, "pairwise_findings": boundaries,
    "osm_pasirluyu_comparison": osm_boundary_comparison})
dump("world-road-network-reference.json", {"status": "OSM_GEOMETRY_OVER_OFFICIAL_WFS_BOUNDARIES" if official_by_code else "OSM_GEOMETRY_OVER_HISTORICAL_BOUNDARIES", "roads": road_rows})
dump("world-hydrography-reference.json", {"status": "OSM_GEOMETRY_FLOW_DIRECTION_UNVERIFIED", "waterways": water_rows})
dump("world-bridge-reference.json", {"status": "OSM_BRIDGE_TAG_ONLY_CROSSINGS_UNVERIFIED", "bridges": bridge_rows})
dump("world-landmark-reference.json", {"status": "OSM_PUBLIC_POI_OFFICIAL_WFS_BOUNDARY_OVERLAY" if official_by_code else "OSM_PUBLIC_POI_HISTORICAL_BOUNDARY_OVERLAY", "landmarks": landmark_rows})
dump("world-landuse-reference.json", {"status": "OSM_PARTIAL_LANDUSE_WAY_COVERAGE", "landuse_polygons": landuse_rows})
dump("world-atlas-slot-mapping-review.json", {"status": "NO_GLOBAL_TRANSFORM", "slots": slot_rows})
dump("world-atlas-connectivity-review.json", {"status": "GRAPH_ONLY_GEO_UNVERIFIED", "connections": edge_rows})
print(json.dumps({"polygon_count": len(village_rows), "osm_nodes": len(nodes), "osm_ways": len(ways),
                  "roads": len(road_rows), "waterways": len(water_rows), "bridge_tagged": len(bridge_rows),
                  "landmarks": len(landmark_rows), "landuse_polygons": len(landuse_rows), "slots": len(slot_rows), "edges": len(edge_rows), "cache": str(CACHE)}, indent=2))
