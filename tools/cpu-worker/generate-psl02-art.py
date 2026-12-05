"""Deterministic CPU-only original artwork for the isolated PSL-02 review lab."""
import argparse
import hashlib
import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

def rng_for(name):
    return random.Random(int.from_bytes(hashlib.sha256(name.encode()).digest()[:8], "big"))

def material(name):
    rng = rng_for(name)
    palette = {"grass": ((143,165,100),(117,145,76),(183,196,130)),
               "road": ((154,148,131),(125,121,110),(183,174,153)),
               "water": ((87,151,158),(64,122,134),(146,193,190)),
               "bank": ((172,157,113),(124,126,81),(204,183,137))}
    base, dark, light = palette[name]
    size = 128
    im = Image.new("RGB", (size,size), base)
    pix = im.load()
    for y in range(size):
        for x in range(size):
            n = 3*math.sin(2*math.pi*x/size)+2*math.cos(4*math.pi*y/size)+rng.uniform(-3,3)
            pix[x,y] = tuple(max(0,min(255,round(c+n))) for c in base)
    d = ImageDraw.Draw(im)
    for i in range(440 if name=="grass" else 190):
        x,y = rng.randrange(size),rng.randrange(size)
        dx = rng.choice((-2,-1,1,2))
        col = tuple(round(.65*a+.35*b) for a,b in zip(base,dark if i%2 else light))
        for ox in (-size,0,size):
            for oy in (-size,0,size):
                xx,yy=x+ox,y+oy
                if name=="grass": d.line((xx,yy,xx+dx,yy-3),fill=col,width=1)
                elif name=="water": d.line((xx,yy,xx+5,yy),fill=col,width=1)
                else: d.ellipse((xx,yy,xx+2,yy+1),fill=col)
    return im.convert("RGBA")

def soil(name,state):
    rng=rng_for(name)
    im=Image.new("RGBA",(128,128)); d=ImageDraw.Draw(im)
    colors={"dry":("#776d49","#a48c5b","#b29b69","#8b764d"),
            "tilled":("#745438","#9a704a","#ad8054","#80603f"),
            "wet":("#4f4336","#69513e","#80634b","#473c31")}
    shadow,edge,fill,furrow=colors[state]
    d.rounded_rectangle((4,9,123,124),radius=13,fill=shadow)
    d.rounded_rectangle((5,4,122,119),radius=12,fill=edge)
    d.rounded_rectangle((10,9,117,113),radius=9,fill=fill)
    for row in range(3):
        yy=28+row*25
        d.line([(17,yy),(42,yy-2),(78,yy+1),(111,yy)],fill=furrow,width=4)
        d.line((18,yy+4,109,yy+4),fill=edge,width=2)
    for i in range(90):
        x,y=rng.randint(15,112),rng.randint(14,108)
        d.ellipse((x,y,x+rng.randint(1,3),y+1),fill=edge if i%2 else furrow)
    if state=="wet": d.line((22,99,47,97),fill="#a08b75",width=2)
    return im

def crop(name,stage):
    rng=rng_for(name)
    im=Image.new("RGBA",(128,128));d=ImageDraw.Draw(im)
    x=64+rng.randrange(-5,6);y=87;h=16+stage*11+rng.randrange(-2,3)
    d.ellipse((x-20,y-5,x+20,y+7),fill=(49,67,36,85))
    d.line((x,y,x,y-h),fill="#365d37",width=5)
    for k in range(2+stage):
        yy=round(y-7-k*h/(3+stage))
        sign=-1 if k%2==0 else 1
        xx=x+sign*(13+k+rng.randrange(-2,3))
        col=(rng.randint(75,120),rng.randint(125,170),rng.randint(48,72))
        d.polygon([(x,yy),(xx,yy-10),(xx+sign*rng.randrange(7,12),yy-7),(xx,yy+4)],fill=col)
        d.line((x,yy,xx,yy-4),fill="#acc86b",width=2)
    d.ellipse((x-5,y-h-8,x+6,y-h+6),fill="#a3c45d")
    if stage==3:
        for dx,dy in [(-13,-10),(12,-18),(4,-5)]:
            d.ellipse((x+dx-5,y-h+dy-3,x+dx+5,y-h+dy+8),fill="#d9b24d",outline="#a27b35",width=2)
    return im

def banana():
    im=Image.new("RGBA",(256,256));d=ImageDraw.Draw(im)
    d.ellipse((81,224,175,250),fill=(43,64,34,90))
    d.polygon([(112,238),(140,238),(143,94),(123,88)],fill="#818c47")
    d.line((126,231,132,102),fill="#b4b16c",width=5)
    for points,col in [
        ([(130,114),(63,63),(12,78),(38,113),(96,127)],"#58843e"),
        ([(132,109),(68,26),(30,14),(53,59),(106,102)],"#7fa74d"),
        ([(134,107),(155,14),(179,4),(182,59),(154,113)],"#94b95b"),
        ([(139,117),(212,47),(252,51),(232,95),(175,128)],"#649841"),
        ([(138,124),(211,122),(244,155),(209,160),(164,140)],"#4d793b"),
        ([(124,124),(54,126),(17,160),(54,161),(99,145)],"#719744")]:
        d.polygon(points,fill=col)
        d.line((points[0],points[1],points[2]),fill="#b6cc78",width=3)
    for i in range(5):
        d.ellipse((135+i*4,145+(i%2)*4,145+i*4,165+(i%2)*4),fill="#b5b74c",outline="#72843b",width=2)
    return im

def main():
    ap=argparse.ArgumentParser();ap.add_argument("output",type=Path);ap.add_argument("plots_json")
    a=ap.parse_args();plots=json.loads(a.plots_json)
    expected={(x,y) for x0,y0,w,h in [(2,8,8,3),(2,12,6,4)] for y in range(y0,y0+h) for x in range(x0,x0+w)}
    if len(plots)!=48 or set(map(tuple,plots))!=expected: raise ValueError("Unexpected PSL-02 plot inventory")
    a.output.mkdir(parents=True,exist_ok=False)
    rows=[]
    def save(name,im,owner,kind):
        path=a.output/name
        im.save(path,format="PNG",optimize=True)
        raw=path.read_bytes()
        rows.append(dict(file=name,owner=owner,kind=kind,w=im.width,h=im.height,sha256=hashlib.sha256(raw).hexdigest()))
    for name in ("grass","road","water","bank"):
        save("material-"+name+".png",material(name),"PSL-02","surface-material")
    save("banana.png",banana(),"banana","object")
    for x,y in sorted(expected):
        owner=f"plot-{x}-{y}"
        for state in ("dry","tilled","wet"):
            name=f"{owner}-soil-{state}.png";save(name,soil(name,state),owner,"soil")
        for stage in range(4):
            name=f"{owner}-crop-{stage}.png";save(name,crop(name,stage),owner,"crop")
    assert len(rows)==341 and len({r["sha256"] for r in rows})==341
    (a.output/"manifest.json").write_text(json.dumps({"status":"PILOT_ONLY","generator":"PSL02_CPU_ART_V1","assets":rows},sort_keys=True,indent=2),encoding="utf-8")
    print("PROCEDURAL_ART_GENERATED=341")

if __name__=="__main__":
    main()
