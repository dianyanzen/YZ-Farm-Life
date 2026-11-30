#!/usr/bin/env node
/** Read-only preflight before stage-a01-frame.mjs supersedes Basic or Walking artwork. */
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, lstatSync } from "node:fs";
import { resolve, sep } from "node:path";
import { expectedMotionSlots, inspectMotionPixels } from "./motion-frame-contract.mjs";
import { decodeMotionPng } from "./motion-png.mjs";
import { toolkit } from "./whole-png-motion-export.mjs";
function assess({hash,knownHashes,errors,visibleKey,otherKeys,currentKey}){
 const blockers=[...errors];
 if(knownHashes.includes(hash))blockers.push("Source bytes already assigned in intake");
 if(!visibleKey)blockers.push("No visible fingerprint");
 else if(otherKeys.includes(visibleKey))blockers.push("Duplicate visible pixels in another motion slot");
 if(visibleKey && visibleKey===currentKey)blockers.push("No visible change from current candidate");
 return {status:blockers.length?"BLOCKED":"TECHNICAL_PREFLIGHT_PASS_VISUAL_PENDING",blockers,runtimeApproved:false};
}
const hash=b=>createHash("sha256").update(b).digest("hex");
const blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const json=n=>JSON.parse(readFileSync("game-assets/catalog/"+n+".json","utf8"));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const key=m=>m.visible&&m.visibleSize?hash(Buffer.concat([Buffer.from(m.visibleSize.join("x")+":"),Buffer.from(m.visible)])):null;
function main(){
 const [id,input]=process.argv.slice(2);
 check(process.argv.length===4&&id&&input,"Usage: node scripts/game-assets/preflight-a01-basic-replacement.mjs <assetId> <tmp/file.png>");
 const slots=expectedMotionSlots().filter(s=>s.ownerId==="legacy:A01");
 const slot=slots.find(s=>s.assetId===id&&["basic","walk"].includes(s.action));check(slot,"Expected A01 Basic or Walking slot");
 const path=resolve(input),root=realpathSync("tmp")+sep;
 check(!lstatSync(path).isSymbolicLink()&&realpathSync(path).startsWith(root),"Use non-symlink file under tmp/");
 const bytes=readFileSync(path);check(bytes.length<=16*1024*1024,"Input exceeds 16 MiB");
 const intake=json("yanzen-a01-production-intake"),plan=json("yanzen-identity-v2-plan"),manifest=json("yanzen-a01-normalized-motion-qa");
 check(manifest.scale===29/1407&&manifest.entries.length===slots.length&&new Set(manifest.entries.map(e=>e.assetId)).size===slots.length,"Unexpected manifest");
 const peers=[];let current;
 for(const s of slots){
  const cs=intake.candidates.filter(c=>c.assetId===s.assetId&&c.status==="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING"&&c.runtimeApproved===false),ms=manifest.entries.filter(m=>m.assetId===s.assetId),ps=plan.entries.filter(p=>p.assetId===s.assetId);
  check(cs.length===1&&ms.length===1&&ps.length===1,"Ambiguous slot "+s.assetId);
  const [c]=cs,[m]=ms,[p]=ps;
  check(m.runtimeApproved===false&&p.runtimeApproved===false&&m.sourcePath===c.sourcePath&&m.sourceSHA256===c.sha256&&m.sourceGitBlobSha===c.gitBlobSha&&p.candidatePath===c.sourcePath&&p.candidateSHA256===c.sha256,"Stale metadata "+s.assetId);
  check(same(m.canvasSize,s.canvasSize)&&same(m.footAnchor,s.footAnchor)&&same(p.canvasSize,s.canvasSize)&&same(p.footAnchor,s.footAnchor),"Contract drift "+s.assetId);
  check(/^game-assets\/candidates\/characters\/A01-v2\/individual\/[a-f0-9]+(?:-v\d+)?\.png$/.test(c.sourcePath),"Unexpected source path");
  const old=readFileSync(c.sourcePath);check(hash(old)===c.sha256&&blob(old)===c.gitBlobSha,"Source drift "+s.assetId);
  const expected="game-assets/candidates/characters/A01-v2/normalized-motion/"+s.action+"/"+s.direction+"/frame-"+String(s.frameIndex).padStart(2,"0")+".png";
  check(m.normalizedPath===expected,"Unexpected normalized path");
  const raw=readFileSync(expected);check(raw.length===m.bytes&&blob(raw)===m.normalizedGitBlobSha,"Normalized drift "+s.assetId);
  const png=decodeMotionPng(raw,s),measured=inspectMotionPixels(s,png.width,png.height,png.rgba),k=key(measured);
  check(same(measured.bbox,m.visibleAlphaBounds)&&measured.visibleHeight===m.visibleHeight&&k,"Bounds drift "+s.assetId);
  if(s.assetId===id)current={sha256:c.sha256,visibleHeight:measured.visibleHeight,errors:measured.errors,visibleKey:k};else peers.push({assetId:s.assetId,visibleKey:k});
 }
 const exp=toolkit().exportMotion(bytes,slot),png=decodeMotionPng(Buffer.from(exp.png),slot),m=inspectMotionPixels(slot,png.width,png.height,png.rgba),k=key(m);
 const result=assess({hash:hash(bytes),knownHashes:intake.candidates.map(c=>c.sha256),errors:m.errors,visibleKey:k,otherKeys:peers.map(p=>p.visibleKey),currentKey:current.visibleKey});
 console.log(JSON.stringify({...result,assetId:id,current,proposed:{sha256:hash(bytes),visibleHeight:m.visibleHeight,visibleAlphaBounds:m.bbox,visibleKey:k,duplicateSlots:peers.filter(p=>p.visibleKey===k).map(p=>p.assetId)},scale:29/1407,canvasSize:slot.canvasSize,footAnchor:slot.footAnchor,peerSlotsChecked:peers.length,visualApproval:"NOT RUN",writes:0},null,2));
 if(result.blockers.length)process.exitCode=1;
}
if(process.argv[2]==="--self-test"){
 const sample={hash:"new",knownHashes:["old"],errors:[],visibleKey:"a",otherKeys:["b"],currentKey:"c"};
 const cases=[[sample,false],[{...sample,hash:"old"},true],[{...sample,errors:["height"]},true],[{...sample,otherKeys:["a"]},true],[{...sample,visibleKey:null},true],[{...sample,currentKey:"a"},true]];
 for(const [v,b] of cases){const a=assess(v);check((a.status==="BLOCKED")===b&&a.runtimeApproved===false,"Self-test fail");}
 console.log("PASS 6 synthetic decision cases; no PNG test");
}else{try{main()}catch(e){console.error("BLOCKED: "+e.message);process.exitCode=1;}}
