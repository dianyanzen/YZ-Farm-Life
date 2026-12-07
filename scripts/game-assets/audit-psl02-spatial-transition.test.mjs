import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { auditSpatialTransition } from "./audit-psl02-spatial-transition.mjs";

// Reproduce the exact scoped comparison. Fetch the named candidate refs first.
const baseline="30ed8adaca8b38e8cdf6f997516a348c80a24fe1";
const candidate="0ed1e8973b4133b9cd0f3bfebbe3d4ae69394c7f";
const show=(ref,path)=>execFileSync("git",["show",ref+":"+path],{encoding:"utf8",maxBuffer:8*1024*1024});
const before=show(baseline,"experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html");
const after=show(candidate,"experiments/pasirluyu-hd-vertical-slice/world-v2.html");
const overlay=show(baseline,"scripts/deploy/psl02-native-art-overlay.mjs");
const audit=(html=after,renderer=overlay)=>auditSpatialTransition(before,html,renderer);
test("preserves scoped spatial invariants and access",()=>{
 const r=audit();
 assert.equal(r.status,"SPATIAL_METADATA_PASS_REVIEW_REQUIRED");
 assert.deepEqual(r.errors,[]);
 assert.equal(r.clear,19);
 assert.equal(r.overlaps,0);
 assert.equal(r.plots,48);
 assert.equal(r.reachablePlots,48);
 assert.equal(r.targets,13);
 assert.equal(r.reachable,814);
 assert.equal(r.paths,4);
 assert.equal(r.segmentSamples,79);
 assert.equal(r.uniquePathTiles,62);
 assert.equal(r.moved.length,9);
});
test("tank has distinct stand and vessel sources",()=>{
 const r=audit();
 assert.equal(r.assets,10);
 assert.equal(r.assetOwners,9);
});
test("changed locked spawn is rejected",()=>{
 assert.equal(audit(after.replace('"spawn":[9,6]','"spawn":[8,6]')).status,"FAIL");
});
test("path mismatch is rejected",()=>{
 assert.equal(audit(after,overlay.replace('const LIVING_PATHS=[[[3,4]','const LIVING_PATHS=[[[2,4]')).status,"FAIL");
});
test("duplicate tank part is rejected",()=>{
 assert.equal(audit(after.replace('"part":"vessel"','"part":"stand"')).status,"FAIL");
});
test("wrong renderer dimensions are rejected",()=>{
 assert.equal(audit(after,overlay.replace('"displayWidth":38','"displayWidth":39')).status,"FAIL");
});
