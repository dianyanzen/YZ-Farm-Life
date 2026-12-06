import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

// Scoped review of the existing World V2 source contracts; not a new runtime engine.
export function auditSpatialTransition(before,after,overlay){
 const literal=(s,n)=>{const p="const "+n+"=",l=s.split(/\r?\n/).map(x=>x.trim()).filter(x=>x.startsWith(p));if(l.length!==1)throw Error("Expected one literal: "+n);return JSON.parse(l[0].slice(p.length).replace(/;$/,""));};
 const old=literal(before,"D"),d=literal(after,"D"),paths=literal(after,"LIVING_PATHS"),assets=literal(after,"LIVING_ASSETS"),render=literal(overlay,"livingMasterPlan"),renderPaths=literal(overlay,"LIVING_PATHS");
 const errors=[],flags=[],w=48,h=24,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(ok,msg)=>{if(!ok)errors.push(msg);};
 for(const key of ["source","water","roads","deck","oldRoads","farms","spawn"])check(eq(old[key],d[key]),"Changed locked "+key);
 check(eq(old.objects.map(o=>[o[0],o[1],...o.slice(4)]),d.objects.map(o=>[o[0],o[1],...o.slice(4)])),"Changed object identity or size");
 check(eq(Object.keys(old.targets),Object.keys(d.targets)),"Changed target IDs");
 check(eq(paths,renderPaths),"Path mismatch between lab and overlay");
 const objects=new Map(d.objects.map(o=>[o[0],o.slice(2,6)])),boxes=[...objects.values(),...d.farms];
 const inside=(b,x,y)=>x>=b[0]&&x<b[0]+b[2]&&y>=b[1]&&y<b[1]+b[3];
 const sample=c=>Array.from({length:1001},(_,i)=>{const t=i/1000;return [0,1].map(k=>(1-t)**3*c[0][k]+3*(1-t)**2*t*c[1][k]+3*(1-t)*t*t*c[2][k]+t**3*c[3][k]);});
 const layers=[{id:"water",r:.07,pts:sample(d.water)},{id:"deck",r:.0475,pts:sample(d.deck)},...d.roads.map((r,i)=>({id:"road-"+i,r:r.w/2+.01,pts:sample(r.c)}))];
 const near=(x,y,l)=>l.pts.some(([a,b])=>Math.hypot((x+.5)/w-a,(y+.5)/h-b)<=l.r);
 const gap=(b,l)=>Math.min(...l.pts.map(([a,c])=>Math.hypot(Math.max(b[0]/w-a,0,a-(b[0]+b[2])/w),Math.max(b[1]/h-c,0,c-(b[1]+b[3])/h))))-l.r;
 let overlaps=0;for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const [x,y,a,b]=boxes[i],[u,v,c,e]=boxes[j];if(x<u+c&&u<x+a&&y<v+e&&v<y+b)overlaps++;}
 check(overlaps===0,"Footprint overlap");
 check(boxes.every(b=>b.length===4&&b.every(Number.isInteger)&&b[0]>=1&&b[1]>=1&&b[2]>0&&b[3]>0&&b[0]+b[2]<=w-1&&b[1]+b[3]<=h-1),"Footprint outside interior");
 const clearance=boxes.map((b,i)=>({id:[...objects.keys()][i]??"farm-"+(i-objects.size),gaps:layers.map(l=>({id:l.id,gap:gap(b,l)}))}));
 const clear=clearance.filter(c=>c.gaps.every(l=>l.gap>0)).length;check(clear===boxes.length,"Footprint intersects infrastructure envelope");
 const farm=(x,y)=>d.farms.some(b=>inside(b,x,y));
 const mask=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x>=1&&x<=w-2&&y>=1&&y<=h-2&&![...objects.values()].some(b=>inside(b,x,y))&&(!near(x,y,layers[0])||near(x,y,layers[1]))));
 const walk=(x,y)=>mask[y]?.[x]===true;
 const seen=new Set(),queue=[];if(walk(...d.spawn)){queue.push(d.spawn);seen.add(d.spawn.join(","));}else errors.push("Blocked spawn");
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=a+","+b;if(walk(a,b)&&!seen.has(k)){seen.add(k);queue.push([a,b]);}}}
 const plots=d.farms.reduce((n,b)=>n+b[2]*b[3],0),reachablePlots=[...seen].filter(k=>farm(...k.split(",").map(Number))).length,targets=Object.entries(d.targets).filter(([,p])=>seen.has(p.join(","))).length;
 check(plots===48&&reachablePlots===48,"Farm access regression");check(targets===13&&Object.keys(d.targets).length===13,"Target access regression");
 let segmentSamples=0;const pathTiles=new Set();
 for(const route of paths){if(!Array.isArray(route)||route.length<2){errors.push("Invalid path");continue;}for(let i=1;i<route.length;i++){const [x,y]=route[i-1],[a,b]=route[i];if(![x,y,a,b].every(Number.isInteger)||(x!==a&&y!==b)||Math.abs(a-x)+Math.abs(b-y)>w+h){errors.push("Invalid path segment");continue;}const dx=Math.sign(a-x),dy=Math.sign(b-y);for(let j=0;j<=Math.abs(a-x)+Math.abs(b-y);j++){const px=x+j*dx,py=y+j*dy,k=px+","+py;segmentSamples++;pathTiles.add(k);if(!walk(px,py)||farm(px,py)||!seen.has(k))errors.push("Blocked, farm or unreachable path tile "+k);}}}
 const unique=(a,k)=>new Set(a.map(x=>x[k])).size===a.length;
 check(unique(assets,"name")&&unique(assets,"blob")&&unique(render,"name")&&unique(render,"sourceBlob"),"Duplicate master identity");
 check(assets.length===render.length,"Overlay inventory count mismatch");
 const ownerParts=new Map();
 for(const r of assets){const parts=ownerParts.get(r.owner)??[];parts.push(r.part??null);ownerParts.set(r.owner,parts);
 check(objects.has(r.owner)&&/^[a-f0-9]{40}$/.test(r.blob??"")&&/^[a-z0-9-]+\.png$/.test(r.name??"")&&[r.bytes,r.width,r.height].every(n=>Number.isSafeInteger(n)&&n>0),"Invalid living asset "+r.name);
 const q=render.find(x=>x.name===r.name);check(q&&q.owner===r.owner&&q.sourceBlob===r.blob&&q.displayWidth===r.width&&q.displayHeight===r.height&&(q.part??null)===(r.part??null),"Overlay binding mismatch "+r.name);}
 for(const [owner,parts] of ownerParts){check(owner==="tank"?eq(parts,["stand","vessel"]):eq(parts,[null]),"Invalid multipart order or duplicate owner "+owner);}
 const moved=d.objects.filter((o,i)=>!eq(o.slice(2,4),old.objects[i]?.slice(2,4))).map(o=>({owner:o[0],from:old.objects.find(p=>p[0]===o[0]).slice(2,4),to:o.slice(2,4)}));
 flags.push("Tank deck contact, actual PNG alpha/scale, path swept width, physical hydrology and visual approval require review");
 return {status:errors.length?"FAIL":"SPATIAL_METADATA_PASS_REVIEW_REQUIRED",objects:objects.size,footprints:boxes.length,clear,overlaps,plots,reachablePlots,targets,reachable:seen.size,paths:paths.length,segmentSamples,uniquePathTiles:pathTiles.size,assets:assets.length,assetOwners:ownerParts.size,moved,clearance,flags,errors};
}

export function runSpatial(beforeRef,afterRef,overlayRef){
 const refs=[beforeRef,afterRef,overlayRef];
 if(!refs.every(r=>/^[a-f0-9]{40}$/.test(r??"")))throw Error("Supply three full local Git commit SHAs");
 const show=(ref,path)=>execFileSync("git",["show",ref+":"+path],{encoding:"utf8",maxBuffer:8*1024*1024});
 const report=auditSpatialTransition(show(beforeRef,"experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html"),show(afterRef,"experiments/pasirluyu-hd-vertical-slice/world-v2.html"),show(overlayRef,"scripts/deploy/psl02-native-art-overlay.mjs"));
 report.revisions={beforeRef,afterRef,overlayRef};
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{const report=runSpatial(...process.argv.slice(2));console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}
}
