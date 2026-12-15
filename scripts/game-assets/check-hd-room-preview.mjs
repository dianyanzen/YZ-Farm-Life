#!/usr/bin/env node
// Read-only preflight. Availability is not visual approval or asset admission.
// The Docker-only stage script must not be used to bypass release policy.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import sharp from "sharp";

const root="game-assets/candidates/environments/psl02/production-masters";
const manifest=JSON.parse(readFileSync(join(root,"manifest.json"),"utf8").trimStart());
const omit=new Set(["INT-216","INT-217","INT-224","INT-232","INT-255"]);
const details=["homeBench","homePlant","shedSeedSack","shedPanel","shedWallShelf","shedVent"];
const rows=manifest.assets.filter(a=>/^masters\/INT-\d{3}-[a-z0-9-]+\.png$/.test(a.sourceFile));
if(rows.length!==29)throw new Error("Room candidate inventory changed; review the asset contract");
const expected=rows.filter(a=>!omit.has(a.assetId));
if(expected.length!==24||new Set(expected.map(a=>a.assetId)).size!==24)throw new Error("Unexpected room master IDs");
const problems=[];
for(const row of expected){
  const bytes=readFileSync(join(root,row.sourceFile));
  if(createHash("sha256").update(bytes).digest("hex")!==row.sourceSHA256)
    problems.push("SOURCE_HASH "+row.assetId);
}
const required=[...expected.map(a=>a.assetId),...details];
for(const key of details){
  try{const m=await sharp("game-assets/candidates/environments/psl02/room-details/"+key+".svg").metadata();if(m.format!=="svg")problems.push("SOURCE_FORMAT "+key);}
  catch{problems.push("SOURCE_MISSING "+key);}
}
for(const key of required){
  const p="public/game/hd-rooms/"+key+".png";
  try{
    const m=await sharp(p).metadata();
    if(m.format!=="png"||(m.pages??1)!==1||!m.width||!m.height||!m.hasAlpha)problems.push("RUNTIME_INVALID "+p);
  }catch{problems.push("RUNTIME_MISSING_OR_UNREADABLE "+p);}
}
console.log(JSON.stringify({candidateMasterCount:expected.length,detailCount:details.length,requiredRoomExports:required.length,problems,assetAdmission:"NOT_ESTABLISHED_BY_THIS_CHECK"},null,2));
if(problems.length)process.exitCode=1;
