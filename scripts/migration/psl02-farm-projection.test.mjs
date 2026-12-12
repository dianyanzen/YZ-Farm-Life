import test from "node:test";
import assert from "node:assert/strict";
import { makeFarmProjection, psl02FarmProjection as projection, PSL02_LEGACY_FARM_RECT as legacy, PSL02_HD_FARM_RECTS as hd } from "./psl02-farm-projection.mjs";

test("48 plots round-trip with crop, watering and harvest state intact",()=>{
 const original=Array.from({length:48},(_,i)=>({x:3+i%8,y:8+Math.floor(i/8),stage:i%5-1,watered:i%2===0,harvests:i%4}));
 const snapshot=JSON.stringify(original);
 const mapped=projection.projectPlots(original);
 assert.equal(new Set(mapped.map(p=>p.x+","+p.y)).size,48);
 assert.deepEqual(projection.restorePlots(mapped),original);
 assert.equal(JSON.stringify(original),snapshot);
 assert.deepEqual(projection.toHd({x:3,y:8}),{x:2,y:8});
 assert.deepEqual(projection.toHd({x:10,y:13}),{x:9,y:13});
});
test("sparse saves and empty farms retain state",()=>{
 const p=[{x:10,y:13,stage:3,watered:true,harvests:2}];
 assert.deepEqual(projection.restorePlots(projection.projectPlots(p)),p);
 assert.deepEqual(projection.projectPlots([]),[]);
});
test("rejects duplicate and unmapped coordinates",()=>{
 const p={x:3,y:8};
 assert.throws(()=>projection.projectPlots([p,p]));
 assert.throws(()=>projection.toHd({x:11,y:13}));
 assert.throws(()=>projection.toLegacy({x:47,y:23}));
});
test("rejects overlap and incorrect plot counts",()=>{
 assert.throws(()=>makeFarmProjection(legacy,[[2,8,8,3],[2,8,6,4]]));
 assert.throws(()=>makeFarmProjection(legacy,[[2,8,8,5]]));
});
