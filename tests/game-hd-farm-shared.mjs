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
console.log("PASS: shared crop rules, canonical projection, four-harvest lifecycle, rain, immutable state and HD geometry");
