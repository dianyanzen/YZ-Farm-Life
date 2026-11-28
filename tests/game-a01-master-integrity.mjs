import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const run = spawnSync(process.execPath,["scripts/game-assets/audit-a01-identity-masters.mjs","--strict"],{encoding:"utf8"});
assert.equal(run.status,0,run.stderr || run.stdout);
const report=JSON.parse(run.stdout);
assert.equal(report.expected,15);
assert.equal(report.verified,15);
assert.equal(report.complete,true);
assert.deepEqual(report.errors,[]);
assert.equal(report.visualQA,"NOT REVIEWED BY OWNER","binary checks do not grant visual approval");
console.log("A01 identity-v2 master integrity: 15 binary assets verified; visual approval remains pending: PASS");
