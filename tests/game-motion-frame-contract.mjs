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
for (const enabled of [undefined, false, true]) {
 const exports = {};
 runInNewContext(resolverSource, {
  exports, ...(enabled === undefined ? {} : {
   process: { env: { NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE: enabled ? "1" : "" } },
  }),
  require: () => ({ WORLD: { tile: 20 } }),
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
console.log("PASS: 144 motion slots, unique ownership, fixed bounds, RGBA normalization and rejection fixtures");
