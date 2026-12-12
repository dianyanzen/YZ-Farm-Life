"""Install reviewed PSL-02 artwork into a disposable World V2 review bundle."""

import argparse
import hashlib
import json
from pathlib import Path
import re

import numpy as np
from PIL import Image


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def encode_png(image):
    from io import BytesIO
    output = BytesIO()
    image.save(output, format="PNG", optimize=True)
    return output.getvalue()


def prepare_road(image):
    rgb = np.asarray(image.convert("RGB").resize((128, 128), Image.Resampling.LANCZOS), dtype=float).copy()

    def seam():
        return [float(np.abs(axis[0] - axis[-1]).mean()) for axis in (rgb, rgb.swapaxes(0, 1))]

    before = seam()
    for axis in (rgb, rgb.swapaxes(0, 1)):
        for offset in range(8):
            first, last = axis[offset].copy(), axis[-1-offset].copy()
            weight = (1 + np.cos(np.pi * offset / 8)) / 2
            midpoint = (first + last) / 2
            axis[offset] = first + weight * (midpoint - first)
            axis[-1-offset] = last + weight * (midpoint - last)
    after = seam()
    assert after == [0.0, 0.0]
    return Image.fromarray(np.rint(rgb).astype(np.uint8)), {"repeat_edge_delta_before": before, "repeat_edge_delta_after": after}


def prepare_prop(image, kind):
    assert image.mode == "RGBA", kind
    minimum, maximum = image.getchannel("A").getextrema()
    assert minimum == 0 and maximum >= 250, kind
    # Trim the isolated object's transparent margin and add a stable transparent guard area.
    alpha = image.getchannel("A")
    bounds = alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()
    assert bounds and 0 < bounds[0] < bounds[2] < image.width and 0 < bounds[1] < bounds[3] < image.height
    width, height = bounds[2] - bounds[0], bounds[3] - bounds[1]
    cropped = image.crop(bounds)
    cropped.thumbnail((224, 224), Image.Resampling.LANCZOS)
    left = (256 - cropped.width) // 2
    top = 240 - cropped.height
    target = Image.new("RGBA", (256, 256))
    target.paste(cropped, (left, top))
    # Render down to the intended in-world footprint with uniform scaling.
    size = {"faucet": 19.5, "tank": 16.5, "tree1": 58, "tree2": 43, "tree3": 46, "tree4": 40,
            "nursery": 18, "compost": 19, "shed-woodpile": 15, "home-pot": 13}[kind] * 256 / max(cropped.size)
    solid = np.asarray(alpha)[bounds[3]-max(3, int(height*.035)):bounds[3], bounds[0]:bounds[2]]
    if kind.startswith("tree"):
        root_center = float(np.nonzero(solid >= 128)[1].mean())
    else:
        root_center = width / 2
    anchor = [round((left + cropped.width * root_center / width) / 256, 6), 240 / 256]
    meta = {"source_alpha_range": [minimum, maximum], "source_alpha_bounds_32": bounds, "runtime_alpha_bounds":target.getchannel("A").getbbox(),
            "anchor": anchor, "draw_size_half_units": round(size, 5)}
    if kind == "faucet":
        def point(x, y):
            return [(left + (x-bounds[0]) * cropped.width/width)/256, (top + (y-bounds[1])*cropped.height/height)/256]
        meta["water_stream"] = [point(602, 391), point(602, 740)]
    return target, meta


def replace_once(text, marker, value):
    assert text.count(marker) == 1, f"Expected exactly one source marker: {marker[:120]}"
    return text.replace(marker, value, 1)


def install(bundle, masters, phase, evidence):
    entry = bundle / "lab/psl02/index.html"
    art_dir = entry.parent / "assets/procedural"
    html = entry.read_bytes().decode("utf-8")
    eol = "\r\n" if "\r\n" in html else "\n"
    manifest_raw = re.search(r"const rows=(\[\{\x22file\x22:[^\n]+?\]);if\(rows\.length!==", html).group(1)
    rows = json.loads(manifest_raw)
    expected_count = {"road": 341, "props": 341, "waterways": 344, "trees": 345, "yard": 348}[phase]
    assert len(rows) == len({row["file"] for row in rows}) == expected_count
    for row in rows:
        assert sha256((art_dir / row["file"]).read_bytes()) == row["sha256"], row["file"]
    before_entry = sha256(entry.read_bytes())
    spec = [("ENV-009-road.png", "material-road.png", "PSL-02")] if phase == "road" else [
        ("ARC-009-faucet.png", "faucet.png", "faucet"),
        ("VEG-002-tree1.png", "tree1.png", "tree1"),
        ("PRP-006-tank.png", "tank.png", "tank")]
    if phase == "waterways":
        spec = [("PSL-02-water.png", "material-water.png", "PSL-02"),
                ("PSL-02-bridge.png", "material-bridge.png", "deck")]
    if phase == "trees":
        spec = [("VEG-003-tree2.png", "tree2.png", "tree2"),
                ("PSL-02-jackfruit-tree3.png", "tree3.png", "tree3"),
                ("PSL-02-jamblang-tree4.png", "tree4.png", "tree4")]
    if phase == "yard":
        spec = [("PSL-02-nursery.png", "nursery.png", "nursery"),
                ("PSL-02-compost.png", "compost.png", "compost"),
                ("PRP-003-shed-woodpile.png", "shed-woodpile.png", "shed-woodpile"),
                ("PRP-001-home-pot.png", "home-pot.png", "home-pot")]
    is_prop = phase in ("props", "trees", "yard")
    prepared = []
    results = []
    for master_name, runtime_name, owner in spec:
        master = masters / master_name
        with Image.open(master) as image:
            original_dims = image.size
            rendered, measurements = prepare_prop(image, owner) if is_prop else prepare_road(image)
        runtime = art_dir / runtime_name
        content = encode_png(rendered)
        digest = sha256(content)
        old = next((row for row in rows if row["file"] == runtime_name), None)
        if old:
            assert old and old["owner"] == owner and old["kind"] == "surface-material"
            old_hash = old["sha256"]
            old["sha256"] = digest
        else:
            assert old is None and not runtime.exists()
            old_hash = None
            rows.append({"file":runtime_name,"h":rendered.height,"kind":"object" if is_prop else "surface-material","owner":owner,"sha256":digest,"w":rendered.width})
        prepared.append((runtime, content))
        results.append({"master":master_name,"source_sha256":sha256(master.read_bytes()),"source_dimensions":original_dims,
                        "runtime":runtime_name,"runtime_sha256":digest,"runtime_dimensions":rendered.size,
                        "baseline_sha256":old_hash,"owner":owner,"provenance":"Native Codex ImageGen",**measurements})
    assert len({row["sha256"] for row in rows}) == len(rows)
    html = replace_once(html, manifest_raw, json.dumps(rows, separators=(",", ":")))
    if len(rows) != expected_count:
        html = replace_once(html, f"if(rows.length!=={expected_count})", f"if(rows.length!=={len(rows)})")
    if is_prop:
        placement = {
            item["owner"]: {"image":item["runtime"],"anchor":item["anchor"],"size":item["draw_size_half_units"],
                            **({"stream":item["water_stream"]} if "water_stream" in item else {})}
            for item in results
        }
    if phase in ("trees", "yard"):
        raw = re.search(r"const reviewProps=(\{[^\n]+?\});", html).group(1)
        existing = json.loads(raw)
        assert not existing.keys() & placement.keys()
        existing.update(placement)
        html = replace_once(html, raw, json.dumps(existing, separators=(",", ":")))
    if phase == "trees":
        html = replace_once(html, 'o[0]==="tree1"?12:7,3', 'o[0].startsWith("tree")?placement.size*.19:7,o[0].startsWith("tree")?4:3')
    if phase == "yard":
        html = replace_once(html, "function drawReviewProp(o) {", "function drawReviewProp(o, id=o[0], fraction=.5) {")
        html = replace_once(html, "const placement=reviewProps[o[0]];", "const placement=reviewProps[id];")
        html = replace_once(html, "const x=(o[2]+o[4]/2)*TILE,y=(o[3]+o[5])*TILE-2;",
                            "const x=(o[2]+o[4]*fraction)*TILE,y=(o[3]+o[5])*TILE-2;")
        html = replace_once(html, "if(paintEnvironmentObject(o)||paintUtility(o))return;", """if(paintEnvironmentObject(o)){
  if(o[0]==="home")drawReviewProp(o,"home-pot",.93);
  if(o[0]==="shed")drawReviewProp(o,"shed-woodpile",.13);
  return;
 }if(paintUtility(o))return;""".replace("\n", eol))
    if phase == "props":
        renderer = f"""const reviewProps={json.dumps(placement, separators=(',', ':'))};
 function drawReviewProp(o) {{
  const placement=reviewProps[o[0]];
  if(!placement)return false;
  const image=artImage(placement.image);
  if(!image)return false;
  const x=(o[2]+o[4]/2)*TILE,y=(o[3]+o[5])*TILE-2;
  const size=placement.size,left=x-placement.anchor[0]*size,top=y-placement.anchor[1]*size;
  oval(ctx,x,y,o[0]==="tree1"?12:7,3,"#40593240");
  ctx.drawImage(image,left,top,size,size);
  if(placement.stream&&s.irrigation){{
   const [[x0,y0],[x1,y1]]=placement.stream;
   stroke(ctx,left+x0*size,top+y0*size,left+x1*size,top+y1*size,.7,"#a8e4e1");
  }}
  return true;
 }}
 function drawObject(o){{if(drawReviewProp(o))return;"""
        html = replace_once(html, "function drawObject(o){", renderer.replace("\n", eol))
    with evidence.open("x", encoding="utf-8") as report:
        for runtime, content in prepared:
            runtime.write_bytes(content)
        entry.write_bytes(html.encode("utf-8"))
        json.dump({"status":"LOCAL_REVIEW_ONLY","phase":phase,"before_entry_sha256":before_entry,
                   "after_entry_sha256":sha256(entry.read_bytes()),"assets":results}, report, indent=2)
        report.write("\n")
    print(json.dumps({"status":"ART_INSTALLED","phase":phase,"assets":[item["runtime"] for item in results],"evidence":str(evidence)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("phase", choices=["road", "props", "waterways", "trees", "yard"])
    parser.add_argument("bundle", type=Path)
    parser.add_argument("masters", type=Path)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    install(args.bundle, args.masters, args.phase, args.evidence)

