#!/usr/bin/env node
/** Read-only audit of committed A01 normalized-motion candidates. Not release admission. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expectedMotionSlots, inspectMotionPixels } from "./motion-frame-contract.mjs";
import { decodeMotionPng } from "./motion-png.mjs";

const readJson = path => JSON.parse(readFileSync(path, "utf8"));
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const failUnless = (condition,message) => { if (!condition) throw Error(message); };
const manifest = readJson("game-assets/catalog/yanzen-a01-normalized-motion-qa.json");
const plan = readJson("game-assets/catalog/yanzen-identity-v2-plan.json");
const intake = readJson("game-assets/catalog/yanzen-a01-production-intake.json");
const slots = expectedMotionSlots().filter(slot => slot.ownerId === "legacy:A01");
failUnless(manifest.entries.length === slots.length && new Set(manifest.entries.map(e=>e.assetId)).size === slots.length, "Invalid normalized inventory");
failUnless(manifest.scale === 29/1407, "Unexpected fixed normalization scale");
const fingerprints = new Map(), results = [];
for (const slot of slots) {
 const result = {assetId:slot.assetId,action:slot.action,direction:slot.direction,frameIndex:slot.frameIndex,pose:slot.pose};
 try {
  const records = manifest.entries.filter(e=>e.assetId===slot.assetId);
  const plans = plan.entries.filter(e=>e.assetId===slot.assetId);
  const pending = intake.candidates.filter(e=>e.assetId===slot.assetId && e.status==="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING" && e.runtimeApproved===false);
  failUnless(records.length===1 && plans.length===1 && pending.length===1,"Missing or ambiguous candidate record");
  const [record]=records,[entry]=plans,[candidate]=pending;
  failUnless(record.runtimeApproved===false && entry.runtimeApproved===false,"Unexpected approval state: review separately");
  const expectedPath="game-assets/candidates/characters/A01-v2/normalized-motion/"+slot.action+"/"+slot.direction+"/frame-"+String(slot.frameIndex).padStart(2,"0")+".png";
  failUnless(record.normalizedPath===expectedPath,"Unexpected normalized file path");
  failUnless(/^game-assets\/candidates\/characters\/A01-v2\/individual\/[a-f0-9]+(?:-v\d+)?\.png$/.test(candidate.sourcePath),"Invalid source path");
  failUnless(record.sourcePath===candidate.sourcePath && entry.candidatePath===candidate.sourcePath && record.sourceSHA256===candidate.sha256 && entry.candidateSHA256===candidate.sha256 && record.sourceGitBlobSha===candidate.gitBlobSha,"Source metadata mismatch");
  failUnless(same(record.canvasSize,slot.canvasSize) && same(record.footAnchor,slot.footAnchor) && same(entry.canvasSize,slot.canvasSize) && same(entry.footAnchor,slot.footAnchor),"Canvas or anchor mismatch");
  const source=readFileSync(candidate.sourcePath);
  failUnless(sha256(source)===candidate.sha256 && gitBlob(source)===record.sourceGitBlobSha,"Source bytes mismatch");
  const bytes=readFileSync(record.normalizedPath);
  failUnless(bytes.length===record.bytes && gitBlob(bytes)===record.normalizedGitBlobSha,"Normalized bytes mismatch");
  const png=decodeMotionPng(bytes,slot);
  const measured=inspectMotionPixels(slot,png.width,png.height,png.rgba);
  Object.assign(result,{sourcePath:record.sourcePath,normalizedPath:record.normalizedPath,normalizedSHA256:sha256(bytes),visibleAlphaBounds:measured.bbox,visibleHeight:measured.visibleHeight,footAnchor:slot.footAnchor,errors:[...measured.errors]});
  failUnless(same(measured.bbox,record.visibleAlphaBounds) && measured.visibleHeight===record.visibleHeight,"Stored measurement drift");
  // Compare pixels even for height-blocked frames. Never accept an exception here.
  if(measured.visible && measured.visibleSize){
   const fingerprint=sha256(Buffer.concat([Buffer.from(measured.visibleSize.join("x")+":"),Buffer.from(measured.visible)]));
   result.visibleFingerprintSHA256=fingerprint;
   if(fingerprints.has(fingerprint))result.errors.push("Duplicate visible pixels with "+fingerprints.get(fingerprint));
   else fingerprints.set(fingerprint,slot.assetId);
  }
  result.status=result.errors.length?"BLOCKED":"TECHNICAL_CANDIDATE_PASS_VISUAL_PENDING";
 }catch(error){result.status="BLOCKED";result.errors=[...(result.errors??[]),String(error.message??error)];}
 results.push(result);
}
const byAction={};
for(const row of results){
 const group=byAction[row.action]??={required:0,technicalPass:0,blocked:0,heights:{}};
 group.required++;
 group[row.status==="BLOCKED"?"blocked":"technicalPass"]++;
 if(Number.isInteger(row.visibleHeight))group.heights[row.visibleHeight]=(group.heights[row.visibleHeight]??0)+1;
}
const blocked=results.filter(row=>row.status==="BLOCKED").length;
console.log(JSON.stringify({scope:"Committed A01 normalized-motion candidates; no artwork approval or runtime promotion",alphaThreshold:50,scale:manifest.scale,expected:slots.length,technicalPass:slots.length-blocked,blocked,productionApproved:0,byAction,results},null,2));
if(blocked)process.exitCode=1;
