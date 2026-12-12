"""Build a PSL-02 landscape candidate from the verified local World V2 package."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

import numpy as np
from PIL import Image


PINNED_ENTRY_SHA256 = "562ce49995eef09a4e77d4b49b7c8465caad68210f9af7449ef72d70b60e307a"
SCENERY = (
    ("yard-banana", (0.86, 6.25), (34, 37), True),
    ("yard-fence", (8, 0.88), (53, 13.2), False),
    ("river-rock", (19.83, 17.60), (15.6, 10), False),
)
SOIL = ("tilled", "wet")

sys.dont_write_bytecode = True
prior_tools = Path(__file__).resolve().parents[1] / "YZ-PSL02-Visual-Polish-20261205"
sys.path.insert(0, str(prior_tools))
from importlib.util import module_from_spec, spec_from_file_location

spec = spec_from_file_location("psl02_install_art", prior_tools / "install-art.py")
shared = module_from_spec(spec)
spec.loader.exec_module(shared)
sha256, encode_png, replace_once = shared.sha256, shared.encode_png, shared.replace_once


def rgba_bounds(asset):
    assert asset.mode == "RGBA"
    alpha = asset.getchannel("A")
    minimum, maximum = alpha.getextrema()
    assert minimum == 0 and maximum >= 250
    box = alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()
    assert box and 0 < box[0] < box[2] < asset.width and 0 < box[1] < box[3] < asset.height
    return box


def prepare_scenery(image, cap, rooted):
    box = rgba_bounds(image)
    clipped = image.crop(box)
    original_width = clipped.width
    root_x = original_width / 2
    if rooted:
        depth = max(4, round(clipped.height*.035))
        contact = np.asarray(clipped.getchannel("A"))[-depth:]
        root_x = float(np.nonzero(contact >= 128)[1].mean())
        assert np.isfinite(root_x)
    clipped.thumbnail((224, 224), Image.Resampling.LANCZOS)
    left, top = (256 - clipped.width) // 2, 240 - clipped.height
    runtime = Image.new("RGBA", (256, 256))
    runtime.paste(clipped, (left, top))
    size = min(cap[0] / clipped.width, cap[1] / clipped.height) * 256
    pivot = [(left + clipped.width * root_x / original_width) / 256, 240 / 256]
    return runtime, {"source_alpha_bounds_32": box, "runtime_alpha_bounds": runtime.getchannel("A").getbbox(),
                     "ground_anchor": pivot, "draw_size_half_units": size,
                     "visible_size_half_units": [clipped.width * size / 256, clipped.height * size / 256]}


def prepare_soil(image):
    box = rgba_bounds(image)
    clipped = image.crop(box)
    clipped.thumbnail((118, 92), Image.Resampling.LANCZOS)
    left, top = (128-clipped.width)//2, (128-clipped.height)//2
    runtime = Image.new("RGBA", (128, 128))
    runtime.paste(clipped, (left, top))
    return runtime, {"source_alpha_bounds_32": box, "runtime_alpha_bounds": runtime.getchannel("A").getbbox()}


def html_script(content, marker, value):
    eol = "\r\n" if "\r\n" in content else "\n"
    return replace_once(content, marker, value.replace("\n", eol))


def register_scenery(html, visuals, placements):
    raw = re.search(r"const reviewProps=(\{[^\n]+?\});", html).group(1)
    props = json.loads(raw)
    assert not props.keys() & visuals.keys()
    props.update(visuals)
    html = replace_once(html, raw, json.dumps(props, separators=(",", ":")))
    html = html_script(html, "function drawReviewProp(o, id=o[0], fraction=.5) {", """function drawReviewProp(o, id=o[0], fraction=.5) {
  return paintReviewProp(id, (o[2]+o[4]*fraction)*TILE, (o[3]+o[5])*TILE-2);
 }
 function paintReviewProp(id,x,y) {""")
    html = replace_once(html, "  const x=(o[2]+o[4]*fraction)*TILE,y=(o[3]+o[5])*TILE-2;", "")
    html = replace_once(html, 'o[0].startsWith("tree")?placement.size*.19:7,o[0].startsWith("tree")?4:3',
                        'placement.shadow?.[0]??(id.startsWith("tree")?placement.size*.19:7),placement.shadow?.[1]??(id.startsWith("tree")?4:3)')
    shadow = 'oval(ctx,x,y,placement.shadow?.[0]??(id.startsWith("tree")?placement.size*.19:7),placement.shadow?.[1]??(id.startsWith("tree")?4:3),"#40593240");'
    html = html_script(html, shadow, '''if(placement.postSpacing) {
   for(const offset of [-placement.postSpacing,placement.postSpacing]) {
    oval(ctx,x+offset,y,2.4,1.35,"#40593252");
   }
  }else ''' + shadow)
    declaration = "function drawObject(o){"
    static_anchors = "const reviewScenery=" + json.dumps(placements, separators=(",", ":")) + ";"
    html = html_script(html, declaration, static_anchors + "\n " + declaration)
    marker = "{depth:y,order:D.objects.length,draw:()=>actor(x,y,active)}"
    html = html_script(html, marker, """...reviewScenery.map(([id,px,py],i) => ({
  depth:py*TILE,
  order:D.objects.length+i,
  draw:()=>paintReviewProp(id,px*TILE,py*TILE)
 })),{depth:y,order:D.objects.length+reviewScenery.length,draw:()=>actor(x,y,active)}""")
    return html


def build(bundle, masters, evidence):
    entry = bundle / "lab/psl02/index.html"
    directory = entry.parent / "assets/procedural"
    saved = entry.read_bytes()
    assert sha256(saved) == PINNED_ENTRY_SHA256, "Unexpected review input"
    html = saved.decode("utf-8")
    core = re.search(r"const core=\(function core\(\)\{.*?\}\)\(\);", html, re.S).group()
    raw = re.search(r'const rows=(\[\{"file":[^\n]+?\]);if\(rows\.length!==', html).group(1)
    rows = json.loads(raw)
    assert len(rows) == len({r["file"] for r in rows}) == 352
    for row in rows:
        assert sha256((directory / row["file"]).read_bytes()) == row["sha256"], row["file"]

    assets, visuals, placements, pending_writes = [], {}, [], []

    def record(name, owner, kind, file, image, measurements):
        data = encode_png(image)
        digest = sha256(data)
        previous = next((row for row in rows if row["file"] == file), None)
        if previous is None:
            assert not (directory / file).exists()
            rows.append({"file": file, "h": image.height, "kind": kind, "owner": owner, "sha256": digest, "w": image.width})
            old_hash = None
        else:
            assert previous["owner"] == owner and previous["kind"] == kind
            assert (previous["w"], previous["h"]) == image.size
            old_hash = previous["sha256"]
            previous["sha256"] = digest
        pending_writes.append((directory / file, data))
        assets.append({"master": name.name, "file": file, "kind": kind, "owner": owner,
                       "master_sha256": sha256(name.read_bytes()), "runtime_sha256": digest,
                       "old_runtime_sha256": old_hash, "runtime_size": image.size,
                       "provenance": "Native Codex ImageGen", **measurements})

    for tag, position, cap, rooted in SCENERY:
        master = masters / (tag + ".png")
        with Image.open(master) as image:
            runtime, measurements = prepare_scenery(image, cap, rooted)
        file = tag + ".png"
        record(master, tag, "object", file, runtime, {**measurements, "anchor_tiles": position})
        width, _ = measurements["visible_size_half_units"]
        visuals[tag] = {"image": file, "anchor": measurements["ground_anchor"],
                        "size": measurements["draw_size_half_units"], "shadow": [round(.34 * width, 2), 1.7]}
        if tag == "yard-fence":
            visuals[tag]["postSpacing"] = round(.44 * width, 2)
        placements.append([tag, *position])

    for state in SOIL:
        owner = "plot-2-12"
        file = f"{owner}-soil-{state}.png"
        master = masters / ("south-" + state + ".png")
        with Image.open(master) as image:
            runtime, measurements = prepare_soil(image)
        record(master, owner, "soil", file, runtime, measurements)

    assert len(rows) == len({r["sha256"] for r in rows}) == 355
    html = replace_once(html, raw, json.dumps(rows, separators=(",", ":")))
    html = replace_once(html, "if(rows.length!==352)", "if(rows.length!==355)")
    html = register_scenery(html, visuals, placements)
    assert re.search(r"const core=\(function core\(\)\{.*?\}\)\(\);", html, re.S).group() == core

    entry_bytes = html.encode("utf-8")
    with evidence.open("x", encoding="utf-8") as output:
        for target, data in pending_writes:
            target.write_bytes(data)
        entry.write_bytes(entry_bytes)
        json.dump({"status": "LOCAL_REVIEW_ONLY", "baseline_entry_sha256": PINNED_ENTRY_SHA256,
                   "runtime_entry_sha256": sha256(entry_bytes), "unchanged_core_sha256": sha256(core.encode("utf-8")),
                   "assets": assets, "rendered_texture_count": len(rows)}, output, indent=2)
        output.write("\n")
    print(json.dumps({"status": "LANDSCAPE_INSTALLED", "changed_textures": len(assets), "manifest_rows": len(rows)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    parser.add_argument("masters", type=Path)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    build(args.bundle, args.masters, args.evidence)

