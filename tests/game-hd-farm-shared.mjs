import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url), rules=require("../src/lib/game/farm-rules.cjs");
const html=readFileSync(new URL("../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html",import.meta.url),"utf8").replace(/\r\n/g,"\n");
const shared=readFileSync(new URL("../src/lib/game/farm-rules.cjs",import.meta.url),"utf8").replace(/\r\n/g,"\n");
const projection=readFileSync(new URL("../src/lib/game/farm-projection.mjs",import.meta.url),"utf8").replace(/\r\n/g,"\n");
assert.ok(html.includes("const module={exports:{}};\n"+shared+"return module.exports;"),"embedded farm rules must equal canonical source");
assert.ok(html.includes(projection.replace(/^export /gm,"")+"\nreturn psl02FarmProjection;"),"embedded projection must equal canonical source");
const begin=html.indexOf("/* BEGIN SHARED FARM RULES */"),end=html.indexOf("})();const manifest=",begin);
const core=new Function(html.slice(begin,end+5)+";return core;")();
assert.equal(core.selfTest(),78);
const coopRules=readFileSync(new URL("../src/lib/game/coop-rules.cjs",import.meta.url),"utf8").replace(/\r\n/g,"\n");
assert.ok(html.includes("const module={exports:{}};\n"+coopRules+"return module.exports;"),"embedded coop rules must equal canonical source");

function faceCoopObject(state, id) {
  const [,,ox,oy,width,height]=core.D.objects.find(([owner])=>owner===id);
  for (const [dir,[dx,dy]] of Object.entries(core.dirs)) {
    for (let x=ox;x<ox+width;x++) for (let y=oy;y<oy+height;y++) {
      if (!core.blocked(x-dx,y-dy)) return {...state,x:x-dx,y:y-dy,dir};
    }
  }
  assert.fail("No walkable approach for "+id);
}
const starter=core.initial();
assert.equal(core.action(starter,"feed"),starter,"feeding requires facing the feeder");
let coopState=core.action(faceCoopObject(starter,"feeder"),"feed");
assert.deepEqual(coopState.poultry,{feed:2,eggs:0,nest:0,fedDay:1});
assert.equal(core.action(coopState,"feed").poultry,coopState.poultry,"one feed per day");
assert.equal(core.action(faceCoopObject(coopState,"coop"),"collect").poultry.eggs,0);
coopState=core.nextDay(coopState);
coopState=core.action(faceCoopObject(coopState,"coop"),"collect");
assert.deepEqual(coopState.poultry,{feed:2,eggs:1,nest:0,fedDay:1});
assert.equal(core.action(coopState,"collect").poultry.eggs,1,"eggs cannot be collected twice");
assert.equal(core.nextDay(coopState).poultry.nest,0,"no egg on an unfed day");
assert.equal(starter.poultry.feed,3,"fixture input is immutable");

const warehouseRules=readFileSync(new URL("../src/lib/game/warehouse-rules.cjs",import.meta.url),"utf8").replace(/\r\n/g,"\n");
assert.ok(html.includes("const module={exports:{}};\n"+warehouseRules+"return module.exports;"),"embedded warehouse rules must equal canonical source");
const {moveWarehouseTool}=require("../src/lib/game/warehouse-rules.cjs");
const originalTools=core.initial().inventory,storedHoe=moveWarehouseTool(originalTools,"hoe","store","Cangkul").inventory;
assert.equal(storedHoe.equippedTool,"water");
assert.deepEqual(storedHoe.carriedTools,["water"]);
assert.deepEqual(storedHoe.storedTools,["hoe"]);
const noHoe={...core.initial(),inventory:storedHoe,x:9,y:7,dir:"front"};
assert.equal(core.action(noHoe,"hoe"),noHoe);
const withHoe={...noHoe,inventory:moveWarehouseTool(storedHoe,"hoe","take","Cangkul").inventory};
assert.equal(core.action(withHoe,"hoe").plots["9,8"].stage,-1);
assert.deepEqual(originalTools.carriedTools,["hoe","water"]);
const {farmMutation,advanceCropDay}=rules;
let plots=[],seeds=12;
const at={x:3,y:8};
for(const action of ["hoe","seed"]){const r=farmMutation(plots,seeds,false,at,action);assert.equal(r.changed,true);plots=r.plots;seeds=r.seeds;}
assert.equal(seeds,11);
for(let cycle=1;cycle<=4;cycle++){
 while(plots[0].stage<3){plots=advanceCropDay(farmMutation(plots,seeds,false,at,"water").plots,2,false);}
 plots=farmMutation(plots,seeds,false,at,"water").plots;
 const before=JSON.stringify(plots),r=farmMutation(plots,seeds,false,at,"harvest");
 assert.equal(JSON.stringify(plots),before);assert.equal(r.harvestDelta,1);plots=r.plots;
 if(cycle<4){assert.equal(plots[0].harvests,cycle);assert.equal(plots[0].watered,true);assert.equal(plots[0].stage,1);}else assert.equal(plots.length,0);
}
assert.equal(farmMutation([],0,false,at,"seed").changed,false);
assert.equal(advanceCropDay([{...at,stage:0,watered:false}],5,false)[0].watered,true);
assert.equal(core.audit().reachablePlots,48);
assert.equal(core.auditFootpath().conflicts.length,0);
// Exhaustive navigation and crop identity checks across the locked 48 x 24 HD scene.
const start=core.initial(),destinations=core.W*core.H;
let reachable=0,blocked=0,routeSteps=0,edges=0,plotActions=0;
for(let y=0;y<core.H;y++)for(let x=0;x<core.W;x++){
 const route=core.route(start,[[x,y]]);
 if(core.blocked(x,y)){assert.equal(route,null);blocked++;continue;}
 assert.ok(Array.isArray(route),"open tile must be reachable: "+x+","+y);
 let state=start;for(const direction of route){const next=core.move(state,direction);assert.ok(next.x!==state.x||next.y!==state.y);assert.equal(core.blocked(next.x,next.y),false);state=next;routeSteps++;}
 assert.equal(state.x,x);assert.equal(state.y,y);reachable++;
 for(const [direction,[dx,dy]] of Object.entries(core.dirs)){
  const next=core.move(state,direction),obstacle=core.blocked(x+dx,y+dy);
  assert.equal(next.x,obstacle?x:x+dx);assert.equal(next.y,obstacle?y:y+dy);
  assert.equal(next.dir,direction);edges++;
 }
 if(core.farm(x,y)){
  const approach=Object.entries(core.dirs).find(([,d])=>!core.blocked(x-d[0],y-d[1]));
  assert.ok(approach,"plot needs an accessible approach");
  const [dir,[dx,dy]]=approach,s={...start,x:x-dx,y:y-dy,dir};
  const tilled=core.action(s,"hoe");assert.equal(tilled.canonicalPlots.length,1);assert.equal(tilled.plots[x+","+y].stage,-1);
  const seeded=core.action(tilled,"plant");assert.equal(seeded.seeds,11);
  assert.equal(seeded.plots[x+","+y].stage,0);assert.equal(core.action(seeded,"plant"),seeded);
  plotActions++;
 }
}
assert.equal(reachable,797);assert.equal(reachable+blocked,destinations);assert.equal(plotActions,48);
for(const target of Object.values(core.D.targets))assert.ok(Array.isArray(core.route(start,[target])));
assert.equal(core.action(start,"invalid"),start);
assert.ok(!html.includes('id="psl-map"'));assert.ok(!html.includes('<strong>Yanzen</strong>'));
assert.ok(html.includes('world.focus({preventScroll:true});ids.add'));
console.log(JSON.stringify({reachable,blocked,routeSteps,edges,plotActions,targets:Object.keys(core.D.targets).length}));
console.log("PASS: shared crop rules, canonical projection, four-harvest lifecycle, rain, immutable state and HD geometry");
