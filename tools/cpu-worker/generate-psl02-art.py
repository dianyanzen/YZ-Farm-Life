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
    if name in ("grass", "road"):
        return organic_material(name)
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

def noise_field(seed, size, cells):
    rng = rng_for(seed)
    grid = Image.new('L', (cells * 3, cells * 3))
    values = [rng.randrange(256) for _ in range(cells * cells)]
    grid.putdata([values[(y % cells)*cells+x % cells] for y in range(cells*3) for x in range(cells*3)])
    return list(grid.resize((size*3, size*3), Image.Resampling.BICUBIC).crop((size,size,size*2,size*2)).getdata())

def organic_material(name):
    size = 128
    rng = rng_for('v2-'+name)
    coarse = noise_field(name+'-coarse',size,4)
    middle = noise_field(name+'-middle',size,13)
    fine = noise_field(name+'-fine',size,37)
    base = (139,164,91) if name == 'grass' else (151,146,132)
    im = Image.new('RGB',(size,size)); pixels=[]
    for i in range(size*size):
        n = (coarse[i]-128)*.16+(middle[i]-128)*.09+(fine[i]-128)*.045
        pixels.append(tuple(max(0,min(255,round(c+n*k))) for c,k in zip(base,(1,.95,.72))))
    im.putdata(pixels); d=ImageDraw.Draw(im)
    for i in range(420 if name=='grass' else 260):
        x,y=rng.randrange(size),rng.randrange(size)
        if name=='grass':
            if middle[y*size+x]<85 and i%3: continue
            h=rng.randint(2,5); lean=rng.choice((-2,-1,1,2))
            col=rng.choice(('#79954c','#a3b767','#8ca752','#bac77b'))
            for ox in (-size,0,size):
                for oy in (-size,0,size):
                    xx,yy=x+ox,y+oy
                    d.line([(xx,yy),(xx+lean//2,yy-h//2),(xx+lean,yy-h)],fill=col,width=1)
        else:
            w,h=rng.randint(1,4),rng.randint(1,3)
            col=rng.choice(('#817e73','#a8a294','#b6ad9c','#918b7e'))
            for ox in (-size,0,size):
                for oy in (-size,0,size):
                    xx,yy=x+ox,y+oy
                    d.ellipse((xx,yy,xx+w,yy+h),fill=col)
    return im.convert('RGBA')

def organic_soil(name,state):
    size=128
    owner=name.rsplit('-soil-',1)[0]
    large=noise_field(owner+'-earth',size,7)
    detail=noise_field(owner+'-clods',size,29)
    grain=noise_field(owner+'-grain',size,61)
    colors={'dry':(145,110,72),'tilled':(127,83,48),'wet':(88,65,47)}
    base=colors[state]; heights=[]; coverage=[]
    for y in range(size):
        for x in range(size):
            i=y*size+x
            # Irregular perimeter, no thick bevel or manufactured border.
            edge=min(x-3,124-x,y-3,124-y)
            corner=max(0,10-min(x,127-x))*max(0,10-min(y,127-y))/22
            edge += (large[i]-128)/34-corner
            coverage.append(max(0,min(255,round((edge+1)*110))))
            wave=y+3*math.sin(x/23)+(large[i]-128)/25
            furrow=0 if state=='dry' else 2.3*math.cos(wave*math.tau/29)
            heights.append((large[i]-128)*.017+(detail[i]-128)*.012+furrow)
    pixels=[]
    for y in range(size):
        for x in range(size):
            i=y*size+x
            dx=heights[y*size+min(127,x+1)]-heights[y*size+max(0,x-1)]
            dy=heights[min(127,y+1)*size+x]-heights[max(0,y-1)*size+x]
            shade=max(-25,min(25,-dx*7-dy*10))+(large[i]-128)*.075+(grain[i]-128)*.035
            shade-=max(0,1-coverage[i]/255)*6
            rgb=tuple(max(0,min(255,round(c+shade*k))) for c,k in zip(base,(1,.85,.65)))
            pixels.append((*rgb,coverage[i]))
    im=Image.new('RGBA',(size,size));im.putdata(pixels)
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
            name=f"{owner}-soil-{state}.png";save(name,organic_soil(name,state),owner,"soil")
        for stage in range(4):
            name=f"{owner}-crop-{stage}.png";save(name,crop(name,stage),owner,"crop")
    assert len(rows)==341 and len({r["sha256"] for r in rows})==341
    (a.output/"manifest.json").write_text(json.dumps({"status":"PILOT_ONLY","generator":"PSL02_CPU_ART_V2","assets":rows},sort_keys=True,indent=2),encoding="utf-8")
    print("PROCEDURAL_ART_GENERATED=341")

if __name__=="__main__":
    main()
