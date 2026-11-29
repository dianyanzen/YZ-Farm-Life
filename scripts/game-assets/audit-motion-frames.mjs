#!/usr/bin/env node
/** Read-only admission audit: missing or invalid frame files never pass strict mode. */
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { decodeMotionPng as decode } from "./motion-png.mjs";
import { expectedMotionSlots, inspectMotionPixels } from "./motion-frame-contract.mjs";

const sha=b=>createHash("sha256").update(b).digest("hex");
const slots=expectedMotionSlots(),report={expected:slots.length,missing:[],invalid:[],pixelDuplicates:[],valid:[],visualQA:"NOT VERIFIED"};
const hashes=new Map();
for(const slot of slots){
 const path=slot.runtimeFile;
 if(!existsSync(path)||!existsSync(slot.sourceFile)){report.missing.push({assetId:slot.assetId,runtimeMissing:!existsSync(path),sourceMissing:!existsSync(slot.sourceFile)});continue;}
 try{
  const bytes=readFileSync(path),master=readFileSync(slot.sourceFile);
  const image=decode(bytes,slot),inspection=inspectMotionPixels(slot,image.width,image.height,image.rgba);
  if(inspection.errors.length)throw Error(inspection.errors.join("; "));
  // Master is an independent, directly authored PNG. Runtime may be a same-owner
  // exact export. In this pilot contract master and runtime are pixel-identical.
  const original=decode(master,slot),originalInspection=inspectMotionPixels(slot,original.width,original.height,original.rgba);
  if(originalInspection.errors.length)throw Error("master: "+originalInspection.errors.join("; "));
  if(!Buffer.from(original.rgba).equals(image.rgba))throw Error("master/runtime RGBA mismatch");
  const fingerprint=sha(Buffer.concat([Buffer.from(inspection.visibleSize.join("x")+":"),Buffer.from(inspection.visible)]));
  if(hashes.has(fingerprint))report.pixelDuplicates.push({assetId:slot.assetId,duplicateOf:hashes.get(fingerprint)});
  else hashes.set(fingerprint,slot.assetId);
  report.valid.push({assetId:slot.assetId,sourceSHA256:sha(master),runtimeSHA256:sha(bytes),
   visibleAlphaBounds:inspection.bbox,footAnchor:slot.footAnchor,visibleHeight:inspection.visibleHeight});
 }catch(error){report.invalid.push({assetId:slot.assetId,error:String(error.message??error)});}
}
report.staticPass=report.valid.length===slots.length&&!report.invalid.length&&!report.missing.length&&!report.pixelDuplicates.length;
console.log(JSON.stringify(report,null,2));
if(process.argv.includes("--strict")&&!report.staticPass)process.exitCode=1;
