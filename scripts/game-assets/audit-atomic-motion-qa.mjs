#!/usr/bin/env node
/** Read-only preflight for the genuine individual A01 motion QA exports.
 * Uses the exact same PNG and pixel contract as production strict. Never copies,
 * approves, promotes or edits a source/runtime asset. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expectedMotionSlots, inspectMotionPixels } from "./motion-frame-contract.mjs";
import { decodeMotionPng } from "./motion-png.mjs";

const readJson=path=>JSON.parse(readFileSync(path,"utf8"));
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const intake=readJson("game-assets/catalog/yanzen-a01-production-intake.json");
const manifest=readJson("tmp/a01-runtime-qa/manifest.json");
const slots=expectedMotionSlots().filter(slot=>slot.ownerId==="legacy:A01");
const fingerprints=new Map(), results=[];
for(const slot of slots){
  const key=slot.action+"-"+slot.direction+"-"+slot.frameIndex;
  try{
    const matches=intake.candidates.filter(c=>c.assetId===slot.assetId&&c.status==="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING"&&c.runtimeApproved===false);
    if(matches.length!==1)throw Error("Missing or ambiguous active candidate");
    const [candidate]=matches;
    const records=manifest.filter(row=>row.key===key);
    if(records.length!==1)throw Error("Missing or ambiguous QA export record");
    const [record]=records;
    if(!/^game-assets\/candidates\/characters\/A01-v2\/individual\/[a-f0-9]+(?:-v\d+)?\.png$/.test(candidate.sourcePath))throw Error("Invalid source path");
    if(record.path!==candidate.sourcePath||record.sha256!==candidate.sha256||hash(readFileSync(candidate.sourcePath))!==candidate.sha256)throw Error("Source provenance mismatch");
    const bytes=readFileSync("tmp/a01-runtime-qa/"+key+".png");
    const exportHash=hash(bytes);
    if(exportHash!==record.qaExportSHA256)throw Error("QA export hash missing or stale; rerun exporter");
    const image=decodeMotionPng(bytes,slot);
    const inspection=inspectMotionPixels(slot,image.width,image.height,image.rgba);
    if(inspection.errors.length)throw Error(inspection.errors.join("; "));
    const fingerprint=hash(Buffer.concat([Buffer.from(inspection.visibleSize.join("x")+":"),Buffer.from(inspection.visible)]));
    if(fingerprints.has(fingerprint))throw Error("Duplicate visible pixels with "+fingerprints.get(fingerprint));
    fingerprints.set(fingerprint,slot.assetId);
    results.push({assetId:slot.assetId,sourcePath:candidate.sourcePath,qaExportSHA256:exportHash,visibleAlphaBounds:inspection.bbox,footAnchor:slot.footAnchor,status:"TECHNICAL_CANDIDATE_PASS_VISUAL_APPROVAL_PENDING"});
  }catch(error){results.push({assetId:slot.assetId,status:"BLOCKED",reason:String(error.message??error)});}
}
const pass=results.filter(row=>row.status==="TECHNICAL_CANDIDATE_PASS_VISUAL_APPROVAL_PENDING").length;
console.log(JSON.stringify({expected:slots.length,technicalCandidatePass:pass,blocked:slots.length-pass,productionApproved:0,scope:"A01 motion QA exports only; no promotion, no release PASS",results},null,2));
if(pass!==slots.length)process.exitCode=1;
