"""Apply the first PSL-02 infrastructure art batch to a separate Lab copy."""
import hashlib, json, re, sys
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
from PIL import Image

base = Path(__file__).resolve().parents[1]
prior = base / "YZ-PSL02-Visual-Polish-20261205/install-art.py"
sys.dont_write_bytecode = True
spec = spec_from_file_location("psl_material_preparer", prior)
shared = module_from_spec(spec)
spec.loader.exec_module(shared)
bundle, master, evidence = map(Path, sys.argv[1:])
entry = bundle / "lab/psl02/index.html"
raw = entry.read_bytes()
assert shared.sha256(raw) == "c53a5ced4de1cec7529428fe9f817b66b190fce9db34fe8181fbda58b65dfb6a"
html = raw.decode("utf-8")
eol = "\r\n" if "\r\n" in html else "\n"
def replace(marker, replacement):
    global html
    html = shared.replace_once(html, marker, replacement.replace("\n", eol))

assets = entry.parent / "assets/procedural"
manifest = re.search(r'const rows=(\[\{"file":[^\n]+?\]);if\(rows\.length!==', html).group(1)
rows = json.loads(manifest)
assert len(rows) == 355
with Image.open(master) as image:
    assert image.mode == "RGB"
    generated, edge_checks = shared.prepare_road(image)
name = "material-lane.png"
runtime = shared.encode_png(generated)
runtime_hash = shared.sha256(runtime)
assert not (assets/name).exists() and runtime_hash not in {row["sha256"] for row in rows}
rows.append({"file":name,"h":128,"w":128,"kind":"surface-material","owner":"PSL-02","sha256":runtime_hash})
replace(manifest,json.dumps(rows,separators=(",",":")))
replace("if(rows.length!==355)","if(rows.length!==356)")
replace('for(const r of roads)curve(r.c,r.w*.94,artMaterial("road","#777467",true));',
'''for(const r of roads){
   const isMain=r.w===.07;
   const finish=isMain?artMaterial("road","#777467",true):artMaterial("lane","#9a8d72",true);
   curve(r.c,r.w*.94,finish);
  }''')
replace('curve(D.water,.101,artMaterial("water","#508b96",true),[],true);',
'''const riverSurface=artMaterial("water","#508b96",true);
 if(typeof riverSurface!=="string"){
  // Offset the existing surface only. The reduced-motion clock remains frozen.
  const downstreamOffset=(ambientTime*1.3)%32;
  riverSurface.setTransform(new DOMMatrix([1/(MW*4),0,0,1/(MH*4),0,downstreamOffset/MH]));
 }
 curve(D.water,.101,riverSurface,[],true);''')
replace('curve(D.deck,.095,"#665d49");','curve(D.deck,.110,"#665d49");')
replace('curve(D.deck,.086,"#a49774");','curve(D.deck,.106,"#a49774");')
replace('curve(D.deck,.077,artMaterial("bridge","#c7b38a",true));',
'''// The existing southern walking row grounds at Y=876 world px.
 curve(D.deck,.105,artMaterial("bridge","#c7b38a",true));''')
core_regex = r"const core=\(function core\(\)\{.*?\}\)\(\);"
assert re.search(core_regex,html,re.S).group() == re.search(core_regex,raw.decode(),re.S).group()
entry_data = html.encode("utf-8")
with evidence.open("x",encoding="utf-8") as report:
    (assets/name).write_bytes(runtime)
    entry.write_bytes(entry_data)
    json.dump({"status":"EXPERIMENTAL","base_revision":"5bd896744b8daa3b5d725f10c731a68c127c4b4e",
               "entry_sha256":shared.sha256(entry_data),
               "art":{"file":name,"owner":"PSL-02 neighborhood-road surface","native_imagegen_calls":1,
                      "master":master.name,"master_sha256":shared.sha256(master.read_bytes()),
                      "runtime_sha256":runtime_hash,"edge_checks":edge_checks},
               "bridge":{"structure":"STRUCT-004","south_walk_foot_y_world":876,
                         "old_outer_edge_y_world":871.2,"new_outer_edge_y_world":878.4,
                         "new_deck_surface_edge_y_world":876,"scope":"visual-only"},
               "core_unchanged":True,"physical_hydrology":"REVIEW_REQUIRED"},report,indent=2)
    report.write("\n")
print(json.dumps({"status":"INSTALLED","textures":len(rows),"runtime_sha256":runtime_hash}))

