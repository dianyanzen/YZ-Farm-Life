import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { expectedMotionSlots } from "../scripts/game-assets/motion-frame-contract.mjs";

const run = spawnSync(process.execPath,["scripts/game-assets/reconcile-a01-queue.mjs"],{encoding:"utf8"});
assert.equal(run.status,0,run.stderr || run.stdout);
const queue=JSON.parse(run.stdout);
assert.deepEqual(queue.productionRequired,{basic:12,walk:24,run:24,weight:24,activityBody:101,total:185});
// Check actual production file pairs instead of freezing the historical missing counts.
const motionSlots=expectedMotionSlots().filter(slot=>slot.ownerId==="legacy:A01");
const pairedMotion=motionSlots.filter(slot=>existsSync(slot.sourceFile)&&existsSync(slot.runtimeFile)).length;
assert.equal(motionSlots.length,84);
assert.deepEqual(queue.motion,{total:84,existingCandidates:pairedMotion,missing:84-pairedMotion});
assert.deepEqual(queue.props,{total:16,present:16});
assert.deepEqual(queue.errors,[]);
const plan=JSON.parse(readFileSync("game-assets/catalog/yanzen-identity-v2-plan.json","utf8"));
assert.equal(plan.entries.length,212);
assert.equal(plan.supersededConsumptionBody.length,20);
assert.equal(plan.entries.filter(x=>x.category==="motion").length,84);
assert.equal(plan.entries.filter(x=>x.category==="activity-body").length,101);
const pairedActivity=plan.entries.filter(x=>x.category==="activity-body"&&x.existingSourceFile&&x.existingRuntimeFile&&existsSync(x.existingSourceFile)&&existsSync(x.existingRuntimeFile)).length;
assert.deepEqual(queue.activityBody,{total:101,legacyPresent:pairedActivity,missing:101-pairedActivity});
assert.ok(plan.entries.every(x=>x.category!=="activity-body" || !["bala-bala","nasi-tutug","kopi-hitam","teh-hangat"].includes(x.action)));
const intake=JSON.parse(readFileSync("game-assets/catalog/yanzen-a01-production-intake.json","utf8"));
const activeIds=new Set(plan.entries.filter(x=>["motion","activity-body"].includes(x.category)).map(x=>x.assetId));
assert.equal(queue.staged,new Set(intake.candidates.filter(x=>x.status==="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING"&&activeIds.has(x.assetId)).map(x=>x.assetId)).size);
assert.equal(plan.entries.filter(x=>x.category==="activity-prop"&&x.status==="EXISTING_PROP_VISUAL_AND_ATTACHMENT_REVIEW_PENDING").length,16);
const items=JSON.parse(readFileSync("game-assets/catalog/yanzen-a01-consumables-plan.json","utf8"));
assert.equal(items.entries.length,12);
assert.equal(new Set(items.entries.map(x=>x.assetId)).size,12);
assert.ok(plan.entries.filter(x=>["expression","portrait"].includes(x.category)).every(x=>x.runtimeApproved===false));
const outsideTmp=spawnSync(process.execPath,["scripts/game-assets/stage-a01-frame.mjs","motion:A01/basic/down/frame-00","public/game/assets/characters/stage1.png"],{encoding:"utf8"});
assert.notEqual(outsideTmp.status,0,"stager rejects sources outside tmp/");
assert.match(outsideTmp.stderr,/tmp\/ handoff folder/);
console.log("A01 queue: 185 active body/motion slots, 20 superseded consumption bodies, 12 independent item states; rejected candidates remain isolated: PASS");

// Candidate hashes must remain bound to the selected artwork, not the old runtime.
const pending = intake.candidates.filter(x=>x.status==="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING");
assert.equal(new Set(pending.map(x=>x.assetId)).size,pending.length);
const pendingById = new Map(pending.map(x=>[x.assetId,x]));
for(const [key,entries] of Object.entries({motion:plan.entries.filter(x=>x.category==="motion"),activityBody:plan.entries.filter(x=>x.category==="activity-body"),consumables:items.entries})) {
 const staged=entries.filter(x=>pendingById.has(x.assetId)).length;
 assert.deepEqual(queue.candidateCoverage[key],{required:entries.length,staged,missing:entries.length-staged});
}
assert.equal(queue.staged,queue.candidateCoverage.motion.staged+queue.candidateCoverage.activityBody.staged);
for (const entry of [...plan.entries,...items.entries]) {
 const candidate=pendingById.get(entry.assetId);
 if (!candidate) continue;
 assert.equal(entry.candidatePath,candidate.sourcePath,entry.assetId);
 assert.equal(entry.candidateSHA256,candidate.sha256,entry.assetId);
 assert.equal(entry.sourceSHA256,candidate.sha256,entry.assetId);
 assert.equal(entry.runtimeApproved,false,entry.assetId);
 assert.equal(entry.runtimeSHA256,undefined,entry.assetId+" must not claim a promoted runtime hash");
}
