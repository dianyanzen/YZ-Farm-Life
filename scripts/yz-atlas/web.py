"""Export standalone map previews and individual plant stages. Never pack or cut art.

The archive must contain peta/kec-*.png, kelurahan/kel-*.png, and
 tanaman-individual/<slug>/stage-0.png through stage-3.png. All 377 canonical
entries and all 784 plant stages are required before any output is written.
"""
import argparse
import hashlib
import json
import re
import struct
import zipfile
from pathlib import Path

VIEWER = '''<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atlas Bandung · YZ Life</title>
<style>body{margin:1rem auto;padding:0 1rem;max-width:44rem;background:#f6f2e7;color:#213e34;font:1rem system-ui}select{font:inherit;padding:.5rem;max-width:100%}img{display:block;max-width:100%;height:auto;image-rendering:pixelated;margin-top:1rem}a{color:#255c49}</style>
<a href="/game">Kembali ke permainan</a><h1>Atlas Bandung</h1><label>Kategori <select id="category"></select></label> <label>Nama <select id="place"></select></label> <label id="stageLabel" hidden>Tahap <select id="stage"><option value="0">Semai</option><option value="1">Muda</option><option value="2">Berkembang</option><option value="3">Siap panen</option></select></label><img id="preview" alt=""><p id="status" role="status"></p>
<script>
const entries=DATA;
const category=document.querySelector('#category'),place=document.querySelector('#place'),stage=document.querySelector('#stage'),stageLabel=document.querySelector('#stageLabel'),preview=document.querySelector('#preview'),statusLine=document.querySelector('#status');
function show(){const [kind,name,source]=entries[Number(place.value)];const plant=Array.isArray(source);stageLabel.hidden=!plant;preview.alt=kind+' '+name+(plant?' · '+stage.selectedOptions[0].text:'');statusLine.textContent=plant?'Referensi tanaman per tahap.':'Peta referensi fiksi, bukan lokasi playable.';preview.src=plant?source[Number(stage.value)]:source;}
preview.onerror=()=>{statusLine.textContent='Gambar gagal dimuat.'};
function list(){place.replaceChildren();entries.forEach(([kind,name],i)=>{if(kind===category.value)place.add(new Option(name,i))});stage.value='0';show()}
for(const k of new Set(entries.map(e=>e[0])))category.add(new Option(k,k));
category.onchange=list;place.onchange=()=>{stage.value='0';show()};stage.onchange=show;list();
const initial=new URLSearchParams(location.search).get('kecamatan');if(initial){const opt=[...place.options].find(o=>o.text.toLowerCase().replaceAll(' ','')===initial.toLowerCase().replaceAll(' ',''));if(opt){place.value=opt.value;show()}}
</script></html>'''


def png_dimensions(data):
    if len(data)<33 or data[:8]!=b"\x89PNG\r\n\x1a\n" or data[12:16]!=b"IHDR":
        raise ValueError("Invalid PNG header")
    width,height=struct.unpack(">II",data[16:24])
    if not (0<width<=4096 and 0<height<=4096):
        raise ValueError("Invalid preview dimensions")
    return width,height


def export(archive,dest,root=None):
    dest=Path(dest)
    if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):
        raise ValueError("Destination must be empty; preserve the prior version for rollback")
    root=Path(root) if root is not None else Path(__file__).resolve().parents[2]
    html=(root/"public/game/atlas/index.html").read_text(encoding="utf8")
    start=html.index("const entries=")+len("const entries=")
    canonical=json.JSONDecoder().raw_decode(html[start:])[0]
    if [sum(r[0]==k for r in canonical) for k in ("Kecamatan","Kelurahan","Tanaman")] != [30,151,196] or len(canonical)!=377:
        raise ValueError("Canonical atlas labels changed")
    outputs,records,hashes={},[],set()
    with zipfile.ZipFile(archive) as z:
        for kind,name,*_ in canonical:
            slug=name.strip().lower().replace(" ","-")
            if not re.fullmatch(r"[a-z0-9-]+",slug):
                raise ValueError("Unsafe source identifier: "+slug)
            if kind=="Tanaman":
                urls,dimensions=[],None
                for stage in range(4):
                    source=f"tanaman-individual/{slug}/stage-{stage}.png"
                    data=z.read(source);size=png_dimensions(data)
                    if dimensions is not None and dimensions!=size:
                        raise ValueError("Inconsistent plant stage canvas: "+slug)
                    dimensions=size
                    digest=hashlib.sha256(data).hexdigest()
                    if digest in hashes:
                        raise ValueError("Byte-identical individual plant stage: "+source)
                    hashes.add(digest)
                    url=f"plants/{slug}/stage-{stage}.png"
                    outputs[url]=data;urls.append(url)
                records.append([kind,name,urls,None,None,*dimensions])
            else:
                district=kind=="Kecamatan"
                filename=("kec-" if district else "kel-")+slug+".png"
                source=("peta/" if district else "kelurahan/")+filename
                data=z.read(source);width,height=png_dimensions(data)
                url="maps/"+("kecamatan/" if district else "kelurahan/")+filename
                outputs[url]=data
                records.append([kind,name,url,None,None,width,height])
    for name in ("LICENSE-rpg-urban.txt","LICENSE-tiny-town.txt"):
        outputs[name]=(root/"public/game/atlas"/name).read_bytes()
    if len(outputs)!=181+196*4+2:
        raise ValueError("Missing or duplicate output paths")
    outputs["index.html"]=VIEWER.replace("=DATA;","="+json.dumps(records,ensure_ascii=False).replace("<","\\u003c")+";").encode("utf8")
    dest.mkdir(parents=True,exist_ok=True)
    for url,data in outputs.items():
        path=dest/url;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
    return len(records)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=Path)
    parser.add_argument("destination",type=Path)
    args=parser.parse_args()
    print(f"{export(args.archive,args.destination)} individual reference entries")
