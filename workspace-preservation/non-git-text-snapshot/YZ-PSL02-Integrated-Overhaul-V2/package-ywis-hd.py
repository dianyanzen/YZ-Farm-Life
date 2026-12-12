from pathlib import Path
import hashlib,json,shutil,sys
from PIL import Image

source=Path("YZ-PSL02-Integrated-Overhaul-V2")
repo=Path("YZ-YWIS-HD-GitHub")
dest=repo/"game-assets/candidates/environments/psl02/ywis-hd"
catalog=[
("W01","water-tank","western-farm-tank","existing"),
("W02","faucet","watering-can-faucet","existing"),
("W03","tank-stand","western-farm-tank-stand","default"),
("W04","pump","river-intake-pump","default"),
("W05","intake","river-intake-head","default"),
("W06","intake-screen","river-intake-screen","default"),
("W07","pipe-straight","buried-crossing-pipe","straight"),
("W08","valve-open","farm-distribution-valve","open"),
("W09","valve-closed","farm-distribution-valve","closed"),
("W10","distribution-channel-dry","farm-distribution-channel","dry"),
("W11","distribution-channel-wet","farm-distribution-channel","wet"),
("W12","drain","farm-drainage-channel","default"),
("W13","settling-basin","farm-settling-basin","default"),
("W14","conditional-outlet","farm-drainage-outlet","conditional")]
inputs=json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig"))
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert set(inputs)=={row[0] for row in catalog}
rows=[]
for id,name,owner,variant in catalog:
 item=inputs[id]
 path=Path(item["path"])
 with Image.open(path) as im:
  assert im.format=="PNG" and im.mode=="RGBA", (id,im.format,im.mode)
  im.load()
  bounds=im.getchannel("A").point(lambda v:255 if v>=32 else 0).getbbox()
  assert bounds and 0<bounds[0]<bounds[2]<im.width and 0<bounds[1]<bounds[3]<im.height,(id,bounds,im.size)
  alpha=im.getchannel("A").getextrema()
  assert alpha[0]==0 and alpha[1]>=250,(id,alpha)
  row={"assetId":id,"ownerId":owner,"variant":variant,"sourceFile":"masters/"+id+"-"+name+".png",
       "sourceSHA256":digest(path),"canvasSize":list(im.size),"visibleAlphaBounds":bounds,"alphaRange":alpha,
       "provenance":item["provenance"],"status":"CONDITIONAL_HD_CANDIDATE" if id=="W14" else "HD_CANDIDATE",
       "runtimeFile":None,"placement":None}
  if item.get("prompt"): row["generationPrompt"]=item["prompt"]
  rows.append(row)
assert len({r["sourceSHA256"] for r in rows})==14
(dest/"masters").mkdir(parents=True,exist_ok=False)
for row in rows:
 shutil.copyfile(inputs[row["assetId"]]["path"],dest/row["sourceFile"])
 assert digest(dest/row["sourceFile"])==row["sourceSHA256"]
manifest={"scope":"PSL-02 YWIS W01-W14 HD review candidate masters","native_calls_this_batch":11,"alphaBoundsThreshold":32,
          "runtimeRegistration":"NOT_STARTED","assets":rows}
(dest/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
print("14 unique HD files passed PNG decode, alpha bounds, and SHA-256 verification")

