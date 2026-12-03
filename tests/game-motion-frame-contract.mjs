import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { expectedMotionSlots, inspectMotionPixels } from "../scripts/game-assets/motion-frame-contract.mjs";
const slots=expectedMotionSlots();
assert.equal(slots.length,144);
for(const key of ["assetId","runtimeFile","sourceFile"])assert.equal(new Set(slots.map(s=>s[key])).size,144);
assert.equal(slots.filter(s=>s.ownerId==="legacy:A01").length,84);
assert.deepEqual(Object.fromEntries(["basic","walk","run","weight"].map(a=>[a,slots.filter(s=>s.action===a).length])),{basic:72,walk:24,run:24,weight:24});
const neutral=slots.find(s=>s.pose==="neutral");
const body=new Uint8Array(24*32*4);
for(let y=1;y<30;y++)for(let x=8;x<16;x++)body[(y*24+x)*4+3]=255;
let result=inspectMotionPixels(neutral,24,32,body);
assert.deepEqual(result.errors,[]);
assert.deepEqual(result.bbox,[8,1,16,30]);assert.equal(result.visibleHeight,29);
const altered=body.slice();altered[0]=255;altered[1]=99;
assert.deepEqual(inspectMotionPixels(neutral,24,32,altered).visible,result.visible);
assert.ok(inspectMotionPixels(neutral,24,32,new Uint8Array(body.length)).errors.length);
assert.ok(inspectMotionPixels(neutral,23,32,body).errors.length);
const shifted=body.slice();shifted[(30*24+12)*4+3]=255;
assert.ok(inspectMotionPixels(neutral,24,32,shifted).errors.length);
const short=body.slice();short.fill(0,24*4,3*24*4);
assert.ok(inspectMotionPixels(neutral,24,32,short).errors.length);

const resolverSource = ts.transpileModule(readFileSync("src/lib/game/yanzen-sprite.ts", "utf8"), {
 compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const qaSource = ts.transpileModule(readFileSync("src/lib/game/a01-runtime-qa.ts", "utf8"), {
 compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
function loadQa(hostname, enabled) {
 const exports = {};
 runInNewContext(qaSource, { exports, window: { location: { hostname } },
  process: { env: { NEXT_PUBLIC_YZ_A01_RUNTIME_QA: enabled ? "1" : "" } } });
 return exports;
}
for (const enabled of [undefined, false, true]) {
 const exports = {};
 runInNewContext(resolverSource, {
  exports, ...(enabled === undefined ? {} : {
   process: { env: { NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE: enabled ? "1" : "" } },
  }),
  require: name => name === "./a01-runtime-qa" ? loadQa("localhost", false) : { WORLD: { tile: 20 } },
 });
 assert.equal(Object.keys(exports.yanzenIdleCandidates).length, enabled ? 4 : 0);
 for (const dir of ["down", "left", "right", "up"]) {
  const frame = { position: { x: 4, y: 3, dir }, state: {}, pose: null };
  const legacy = exports.yanzenSprite(frame);
  const exists = key => Object.hasOwn(exports.yanzenIdleCandidates, key);
  const idle = exports.yanzenSprite(frame, undefined, undefined, exists);
  assert.equal(idle.source, enabled ? "asset" : "people");
  assert.equal(idle.x, legacy.x);
  assert.equal(idle.y, legacy.y);
  assert.equal(exports.yanzenSprite({ ...frame, pose: 2 }, undefined, undefined, exists).source, "gaits");
 }
}
assert.equal(Object.keys(loadQa("example.com", true).a01RuntimeQaAssets()).length,0);
const qa=loadQa("127.0.0.1",true);
const qaAssets=qa.a01RuntimeQaAssets();
assert.equal(Object.keys(qaAssets).length,197);
const qaResolver={};
runInNewContext(resolverSource,{exports:qaResolver,
 require:name=>name==="./a01-runtime-qa"?qa:{WORLD:{tile:20}}});
const frame={position:{x:4,y:3,dir:"down"},state:{},pose:null};
const hasKey=key=>Object.hasOwn(qaAssets,key);
// A01 local QA must fall back for the complete motion action if one
// other direction/frame is absent, without affecting activity selection.
for (const [action, motion, missing, fallback, expected] of [
 ["basic", {}, "qa-a01-basic-up-1", "people", "qa-a01-basic-down-1"],
 ["walk", {pose:2}, "qa-a01-walk-up-5", "gaits", "qa-a01-walk-down-2"],
 ["run", {pose:2,running:true}, "qa-a01-run-left-0", "gaits", "qa-a01-run-down-2"],
 ["weight", {weight:{row:0,column:1,shiftX:0,shiftY:0}}, "qa-a01-weight-up-left-2", "turns", "qa-a01-weight-down-1"],
]) {
 const motionFrame={...frame,...motion};
 const available=qaResolver.yanzenSprite(motionFrame,undefined,undefined,hasKey);
 assert.equal(available.source,"asset",action);
 assert.equal(available.key,expected);
 const incomplete=key=>key!==missing&&hasKey(key);
 assert.equal(qaResolver.yanzenSprite(motionFrame,undefined,undefined,incomplete).source,fallback,action);
 assert.equal(qaResolver.yanzenSprite(motionFrame,{key:"sleep-2"},undefined,incomplete).key,"qa-a01-sleep-down-2");
}
for(const [index,state] of [[2,"full"],[3,"partial"],[4,"empty"]]){
 const activity={key:"kopi-hitam-"+index,propKey:"kopi-hitam-"+index+"-prop"};
 const candidate=qaResolver.yanzenSprite(frame,activity,undefined,hasKey);
 assert.equal(candidate.key,"qa-a01-drink-down-"+index);
 assert.equal(candidate.prop.key,"qa-a01-item-kopi-hitam-"+state);
 assert.ok(Number.isInteger(candidate.prop.x) && Number.isInteger(candidate.prop.y));
 assert.equal(qaResolver.yanzenSprite(frame,activity,undefined,key=>key!==candidate.prop.key).key,activity.key);
}
assert.equal(qaResolver.yanzenSprite(frame,{key:"sleep-2"},undefined,hasKey).key,"qa-a01-sleep-down-2");
assert.equal(qaResolver.yanzenSprite(frame,{key:"sit-2"},undefined,hasKey).key,"qa-a01-sit-down-2");
assert.equal(qaResolver.yanzenSprite(frame,{key:"faucet-left-2"},undefined,hasKey).key,"qa-a01-faucet-left-2");
assert.equal(qaResolver.yanzenSprite(frame,{key:"bala-bala-4"},undefined,hasKey).prop,undefined);
console.log("PASS: 144 motion slots, unique ownership, fixed bounds, RGBA normalization and rejection fixtures");

// NPC atomic QA is opt-in and never mixes owners or partial animation packs.
const npcQaSource = ts.transpileModule(readFileSync("src/lib/game/atomic-npc-motion.ts","utf8"), {
 compilerOptions:{module:ts.ModuleKind.CommonJS},
}).outputText;
function loadNpcQa(local, enabled) {
 const exports={};
 runInNewContext(npcQaSource,{exports,require:()=>({a01RuntimeQaEnabled:()=>local}),
  process:{env:{NEXT_PUBLIC_YZ_NPC_ATOMIC_QA:enabled?"1":""}}});
 return exports;
}
assert.equal(Object.keys(loadNpcQa(false,true).npcAtomicQaAssets()).length,0);
assert.equal(Object.keys(loadNpcQa(true,false).npcAtomicQaAssets()).length,0);
const npcQa=loadNpcQa(true,true), npcAssets=npcQa.npcAtomicQaAssets();
assert.equal(Object.keys(npcAssets).length,60);
assert.equal(new Set(Object.values(npcAssets)).size,60);
assert.equal(npcQa.npcAtomicQaFrame("A03","down",1,k=>Object.hasOwn(npcAssets,k)),"qa-npc-a03-basic-down-1");
assert.equal(npcQa.npcAtomicQaFrame("A03","down",1,k=>k!=="qa-npc-a03-basic-up-2"),undefined);
assert.equal(npcQa.npcAtomicQaFrame("A01","down",1,()=>true),undefined);
assert.equal(npcQa.npcAtomicQaFrame("A03","down",3,()=>true),undefined);
console.log("NPC individual motion QA selector: 60 independent URLs, complete-owner pack and local opt-in guards PASS");

// The candidate stager is provenance-only: no source-rectangle extraction,
// production master/runtime copy, runtime approval, or silent promotion.
const npcStager = readFileSync("scripts/game-assets/stage-npc-motion-candidates.mjs", "utf8");
assert.match(npcStager,/TECHNICAL_CANDIDATE_VISUAL_QA_PENDING/);
assert.match(npcStager,/runtimeApproved: false/);
assert.doesNotMatch(npcStager,/game-assets\/masters\/characters\/motion/);
assert.doesNotMatch(npcStager,/public\/game\/assets\/characters\/motion/);
assert.match(npcStager,/duplicate visible art/);
assert.match(npcStager,/QA body touches canvas edge/);
console.log("NPC candidate stager: non-production provenance and atomic QA guards PASS");
