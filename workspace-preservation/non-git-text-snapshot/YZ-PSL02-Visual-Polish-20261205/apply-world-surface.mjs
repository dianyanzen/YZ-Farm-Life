import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

assert.ok(process.argv.length === 3 || process.argv.length === 4,
  'Usage: node apply-world-surface.mjs <review bundle> [new review bundle]');
const origin = resolve(process.argv[2]);
const output = process.argv[3] ? resolve(process.argv[3]) : origin;
const entry = 'lab/psl02/index.html';
const original = readFileSync(join(origin, entry), 'utf8');
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
let html = original;

function replace(before, after) {
  assert.equal(html.split(before).length, 2, 'Expected one World V2 marker: ' + before);
  html = html.replace(before, () => after);
}

const legacyRoad = 'for(const r of D.roads){curve(r.c,r.w+.02,"#a5a075");curve(r.c,r.w+.012,"#c6b68b");curve(r.c,r.w,"#88877b");curve(r.c,r.w*.87,artMaterial("road","#99968a",true));curve(r.c,r.w*.12,"#aba79970")}';
const oldFocus = 'const focus=[[7,5],[12,6],[1.7,7],[1.5,11],[9.5,10],[11.8,15],[16,5],[30,9],[39,6],[43,18],[37,18]];';
const newFocus = 'const focus=[[1.8,5],[5.9,4.6],[9.2,4.35],[12.85,4.9],[1.4,7.5],[1.4,10.4],[10.7,9.6],[11.9,14.2],[16,5],[30,9],[39,6],[43,18],[37,18]];';
const oldSize = 'plants.push({x,y,kind:rnd()<.23?"flower":rnd()<.23?"fern":"grass",size:.8+rnd()*.55,phase:rnd()*Math.PI*2});';
const newSize = 'plants.push({x,y,kind:rnd()<(local?.33:.19)?"flower":rnd()<(local?.34:.17)?"fern":"grass",size:(local?.9:.7)+rnd()*.68,phase:rnd()*Math.PI*2});';
const beforeApproaches = ' for(const [a,b,w,h] of D.farms)for(let y=b;y<b+h;y++)for(let x=a;x<a+w;x++)paintPlot(x,y,s.plots[x+","+y]);';
const paintPlot = ' function paintPlot(x,y,p){';

const surfaceCode = `
 // The authored road geometry controls both rendering and navigation. Only its finish changes here.
 const roadCenterline=(points,t)=>points[0].map((_,i)=>{
  const u=1-t;
  return u**3*points[0][i]+3*u*u*t*points[1][i]+3*u*t*t*points[2][i]+t**3*points[3][i];
 });
 const roadSamples=core.D.roads.map(r=>Array.from({length:241},(_,i)=>roadCenterline(r.c,i/240)));
 const stoneTones=["#bead8a","#ccb995","#b6a382","#c3b08d"];
 const curbBands=core.D.roads.map((r,roadIndex)=>{
  const paths=stoneTones.map(()=>new Path2D());
  const points=roadSamples[roadIndex];
  const edges=(i,sign)=> {
   const [x,y]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   return [x,y,sign*-dy/len,sign*dx/len];
  };
  for(const sign of [-1,1]){
   let start=0,distance=0,tone=0;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    distance+=Math.hypot((b[0]-a[0])*MW,(b[1]-a[1])*MH);
    if(distance<7+(tone%4)*.8)continue;
    const e=edges(start,sign),f=edges(i,sign);
    const xy=([x,y,nx,ny],radius)=>[(x+nx*radius)*MW,(y+ny*radius)*MH];
    start=i;distance=0;
    const mid=xy([(e[0]+f[0])/2,(e[1]+f[1])/2,(e[2]+f[2])/2,(e[3]+f[3])/2],r.w/2);
    const throughJunction=core.D.roads.some((other,j)=>j!==roadIndex&&roadSamples[j].some(([x,y])=>
     Math.hypot(mid[0]/MW-x,mid[1]/MH-y)<other.w/2+.002
    ));
    if(throughJunction)continue;
    const inset=(a,b)=>a.map((v,i)=>v+(b[i]-v)*.05);
    const inner=r.w/2-.0015,outer=r.w/2+.0068;
    const eIn=xy(e,inner),fIn=xy(f,inner),eOut=xy(e,outer),fOut=xy(f,outer);
    const band=paths[tone++%paths.length];
    band.moveTo(...inset(eIn,fIn));
    band.lineTo(...inset(fIn,eIn));
    band.lineTo(...inset(fOut,eOut));
    band.lineTo(...inset(eOut,fOut));
    band.closePath();
   }
  }
  return paths;
 });
 function paintRoadSurfaces(roads){
  for(const r of roads)curve(r.c,r.w+.026,"#6d83465c");
  for(const r of roads)curve(r.c,r.w+.017,"#877c5e");
  for(const r of roads)curve(r.c,r.w,"#615e56");
  for(const r of roads)curve(r.c,r.w*.94,artMaterial("road","#777467",true));
  for(const bands of curbBands)for(const [i,band] of bands.entries()){
   ctx.fillStyle=stoneTones[i];
   ctx.fill(band);
  }
 }

 // Door landings are flat surface treatments under existing objects and interactions.
 const yardLandings=core.D.objects.filter(([id])=>id==="home"||id==="shed").map(([id,,x,y,w,h])=>{
  const entrance=core.D.targets[id];
  const centerX=(entrance[0]+.5)*TILE,groundY=(y+h)*TILE;
  const endY=(entrance[1]+1)*TILE+3;
  return {x,w,centerX,groundY,endY};
 });
 function paintDoorLandings(){
  if($("blueprint-only").checked)return;
  for(const {x,w,centerX,groundY,endY} of yardLandings){
   const ellipse=(cx,cy,rx,ry,stops)=>{
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(rx,ry);
    const fill=ctx.createRadialGradient(0,0,0,0,0,1);
    for(const [offset,color] of stops)fill.addColorStop(offset,color);
    ctx.fillStyle=fill;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
   };
   ellipse((x+w/2)*TILE,groundY,w*TILE/2+8,9,[[0,"#46553377"],[1,"#46553300"]]);
   ellipse(centerX,(groundY+endY)/2,16,(endY-groundY)/2+7,[[0,"#ad8b49c7"],[.58,"#a68a4c6e"],[1,"#a68a4c00"]]);
   const apron=new Path2D();
   apron.roundRect(centerX-12,groundY-.5,24,6.5,[1,1,2,2]);
   apron.roundRect(centerX-8.25,groundY+9,17,4.75,[2.5,1.5,2.5,1.5]);
   apron.roundRect(centerX-5.5,groundY+16,10.75,3.75,[1.5,1.5,2,2]);
   ctx.save();
   ctx.fillStyle=artMaterial("bank","#a69660");
   ctx.fill(apron);
   ctx.fillStyle="#c4b38b6e";
   ctx.fill(apron);
   ctx.strokeStyle="#5c54385c";
   ctx.lineWidth=.72;
   ctx.stroke(apron);
   ctx.restore();
  }
 }

`;

replace(paintPlot, surfaceCode + paintPlot);
replace(oldFocus, newFocus);
replace(oldSize, newSize);
replace(legacyRoad, 'paintRoadSurfaces(D.roads);');
replace(beforeApproaches, ' paintDoorLandings();\n' + beforeApproaches);

if(output !== origin){
  assert.ok(!existsSync(output), 'Choose a new output directory');
  cpSync(origin, output, {recursive:true, errorOnExist:true, force:false});
}
writeFileSync(join(output, entry), html, 'utf8');
console.log(JSON.stringify({output, entry, before:sha256(original), after:sha256(html)},null,2));

