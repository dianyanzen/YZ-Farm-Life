// Phase 1: deterministic quota and topology primitives; no runtime changes.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
function requireCondition(ok,msg){if(!ok)throw new Error(msg)}

function allocateLargestRemainder(rows,total){
 requireCondition(Number.isInteger(total)&&total>=0&&rows.length>0,"Invalid allocation input");
 requireCondition(new Set(rows.map(r=>r.id)).size===rows.length&&rows.every(r=>Number.isSafeInteger(r.area)&&r.area>0),"Duplicate IDs or invalid area");
 const area=rows.reduce((s,r)=>s+r.area,0);
 const result=rows.map(r=>({...r,quota:Math.floor(total*r.area/area),remainder:(total*r.area)%area}));
 let remaining=total-result.reduce((s,r)=>s+r.quota,0);
 const ranked=[...result].sort((a,b)=>b.remainder-a.remainder||(a.id<b.id?-1:a.id>b.id?1:0));
 for(let i=0;i<remaining;i++)ranked[i].quota++;
 return result.map(({remainder,...r})=>r)
}

function buildQuota(areas,admin,v1,old){
 const seed={"bdg/regol":29,"bdg/lengkong":39,"bdg/bandung-kidul":43};
 requireCondition(areas.length===30&&admin.districts.length===30,"Expected 30 districts");
 const nameMap=new Map(areas);
 requireCondition(nameMap.size===30,"Duplicate source district");
 const rows=admin.districts.map(d=>({id:d.id,name:d.name,area:nameMap.get(d.name),villages:d.villages.length,v1Minimum:v1.slots.filter(s=>s.district===d.name).length,oldSlots:old.counts.slots_by_district[d.name]}));
 requireCondition(rows.every(r=>Number.isInteger(r.area)&&r.area>0&&Number.isInteger(r.oldSlots)),"Missing area or old slot count");
 requireCondition(new Set(rows.map(r=>r.id)).size===30&&rows.reduce((s,r)=>s+r.villages,0)===151,"Registry mismatch");
 const area=rows.reduce((s,r)=>s+r.area,0),seedArea=rows.filter(r=>r.id in seed).reduce((s,r)=>s+r.area,0);
 const seedSlots=Object.values(seed).reduce((s,n)=>s+n,0);
 requireCondition(area===16731&&seedArea===1626&&seedSlots===111,"Area/seed reconciliation failed");
 const total=Math.round(seedSlots*area/seedArea);
 const standard=new Map(allocateLargestRemainder(rows,total).map(r=>[r.id,r.quota]));
 const free=allocateLargestRemainder(rows.filter(r=>!(r.id in seed)),total-seedSlots);
 const quotas=new Map([...Object.entries(seed),...free.map(r=>[r.id,r.quota])]);
 const result=rows.map(r=>{const target=quotas.get(r.id),baseline=standard.get(r.id),minimum=r.v1Minimum;requireCondition(target>=minimum&&target>=r.villages,"Quota below minimum");requireCondition(Math.abs(target-baseline)<=Math.max(2,baseline*.1),"Seed deviation exceeds tolerance");return {...r,area_km2:r.area/100,area_share_pct:r.area/area*100,unconstrained_quota:baseline,quota:target,quota_delta_from_old:target-r.oldSlots,seed_locked:r.id in seed,actual_slots:null};});
 requireCondition(result.reduce((s,r)=>s+r.quota,0)===total,"Quota sum mismatch");
 return {status:"QUOTA_BASELINE_VALIDATED_GRID_NOT_BUILT",area_total_km2:area/100,seed_area_km2:seedArea/100,seed_slots:seedSlots,nominal_reference_cell_m:[600,300],effective_area_km2_per_quota:area/100/total,total_quota:total,old_slots:result.reduce((s,r)=>s+r.oldSlots,0),district_count:30,village_count:151,rows:result};
}

function coordKey(x,y){return `${x},${y}`}

function neighbors(x,y){return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]}

function topology(cells){
 requireCondition(Array.isArray(cells)&&cells.length>0&&cells.every(c=>Number.isSafeInteger(c.col)&&Number.isSafeInteger(c.row)),"Invalid cells");
 const coords=new Set(cells.map(c=>coordKey(c.col,c.row))); const duplicateCoords=cells.length-coords.size;
 const xs=cells.map(c=>c.col),ys=cells.map(c=>c.row),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 requireCondition((maxX-minX+3)*(maxY-minY+3)<=1000000,"Grid bounds too large");
 const flood=(start,allowed)=>{const seen=new Set(),queue=[start];for(let i=0;i<queue.length;i++){const [x,y]=queue[i],k=coordKey(x,y);if(seen.has(k)||!allowed(x,y))continue;seen.add(k);for(const p of neighbors(x,y))queue.push(p);}return seen};
 const unseen=new Set(coords);let components=0;
 while(unseen.size){const p=unseen.values().next().value.split(",").map(Number);for(const k of flood(p,(x,y)=>coords.has(coordKey(x,y))))unseen.delete(k);components++}
 const outside=flood([minX-1,minY-1],(x,y)=>x>=minX-1&&x<=maxX+1&&y>=minY-1&&y<=maxY+1&&!coords.has(coordKey(x,y)));
 let holes=0;for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const k=coordKey(x,y);if(!coords.has(k)&&!outside.has(k))holes++}
 return {cells:cells.length,uniqueCoords:coords.size,duplicateCoords,components,internalEmptyCells:holes,bounds:[minX,minY,maxX,maxY],boundingBoxCells:(maxX-minX+1)*(maxY-minY+1),pass:duplicateCoords===0&&components===1&&holes===0};
}

function maskCoverage(cells,expectedMask){
 const actual=new Set(cells.map(c=>coordKey(c.col,c.row))),expected=new Set(expectedMask.map(c=>coordKey(c.col,c.row)));
 const missing=[...expected].filter(k=>!actual.has(k)),extra=[...actual].filter(k=>!expected.has(k));
 return {missing:missing.length,extra:extra.length,pass:!missing.length&&!extra.length};
}

function regionContinuity(cells,key){
 const groups=new Map();for(const c of cells){requireCondition(typeof c[key]==="string"&&c[key],"Missing region ID");if(!groups.has(c[key]))groups.set(c[key],[]);groups.get(c[key]).push(c)}
 const disconnected=[...groups].map(([id,cs])=>({id,components:topology(cs).components})).filter(r=>r.components!==1);
 return {regions:groups.size,disconnected,pass:disconnected.length===0};
}

function quotaCompliance(cells,quotaRows){
 const counts=new Map();for(const c of cells)counts.set(c.district_id,(counts.get(c.district_id)||0)+1);
 const known=new Set(quotaRows.map(r=>r.id));const unknown=[...counts.keys()].filter(k=>!known.has(k));
 const failures=quotaRows.map(r=>({id:r.id,actual:counts.get(r.id)||0,quota:r.quota,tolerance:Math.max(2,r.quota*.1)})).filter(r=>Math.abs(r.actual-r.quota)>r.tolerance);
 return {unknown,failures,pass:!unknown.length&&!failures.length};
}

function riverCore(ids){
 const required=["ANC-03","ANC-05","PSL-02","WAT-01","PSL-04"],start=ids.indexOf(required[0]);
 return {pass:start>=0&&required.every((id,i)=>ids[start+i]===id)&&!ids.includes("PSL-03")&&new Set(ids).size===ids.length};
}

function selfTests(){
 const tests=[];const test=(name,ok)=>{requireCondition(ok,name);tests.push(name)};
 const square=Array.from({length:9},(_,i)=>({col:i%3,row:Math.floor(i/3),district_id:"d"}));
 test("solid mask passes",topology(square).pass);
 test("interior deletion fails",!topology(square.filter((_,i)=>i!==4)).pass&&topology(square.filter((_,i)=>i!==4)).internalEmptyCells===1);
 test("duplicate coordinate fails",!topology([...square,square[0]]).pass);
 test("disconnected land fails",!topology([{col:0,row:0},{col:2,row:0}]).pass);
 test("open notch detected against independent mask",!maskCoverage(square.slice(1),square).pass);
 test("region split fails",!regionContinuity([{col:0,row:0,district_id:"a"},{col:1,row:0,district_id:"b"},{col:2,row:0,district_id:"a"}],"district_id").pass);
 test("wrong quota fails",!quotaCompliance(square,[{id:"d",quota:30}]).pass);
 test("river core passes",riverCore(["north","ANC-03","ANC-05","PSL-02","WAT-01","PSL-04","south"]).pass);
 test("Gang river intrusion fails",!riverCore(["north","PSL-03","ANC-03","ANC-05","PSL-02","WAT-01","PSL-04"]).pass);
 test("missing river predecessor fails",!riverCore(["ANC-05","PSL-02","WAT-01","PSL-04"]).pass);
 test("largest remainder stable tie",allocateLargestRemainder([{id:"b",area:1},{id:"a",area:1}],1).find(r=>r.id==="a").quota===1);
 return tests;
}
export {allocateLargestRemainder,buildQuota,topology,maskCoverage,regionContinuity,quotaCompliance,riverCore,selfTests};
const here=fileURLToPath(new URL(".",import.meta.url));
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const read=p=>JSON.parse(readFileSync(resolve(here,p),"utf8"));
 const source=read("bandung-area-bps-2023.json");
 const q=buildQuota(source.areas,read("bandung-admin-citywide-snapshot.json"),read("../world-atlas-v1.json"),read("world-atlas-citywide-compact.json"));
 const output=JSON.stringify(q,null,2)+"\n";
 const path=resolve(here,"world-atlas-v2-quota.json");
 if(process.argv.includes("--write"))writeFileSync(path,output);else requireCondition(readFileSync(path,"utf8").replace(/\r\n/g,"\n")===output,"Quota artifact stale");
 console.log(JSON.stringify({quota:q.total_quota,tests:selfTests()},null,2));
}
