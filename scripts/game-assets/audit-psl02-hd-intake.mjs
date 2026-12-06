import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export function auditHdIntake(plan,html) {
 const errors=[], rows=[], owners=new Set(), ids=new Set(), paths=new Set(), hashes=new Set();
 const readLiteral=name=>{const matches=html.split(/\r?\n/).map(s=>s.trim()).filter(s=>s.startsWith("const "+name+"="));if(matches.length!==1)throw Error("Expected exactly one "+name+" literal");return JSON.parse(matches[0].slice(("const "+name+"=").length).replace(/;$/,""));};
 const d=readLiteral("D"), scenery=readLiteral("reviewScenery");
 const w=48,h=24,tile=40;
 if(plan.schemaVersion!==1||JSON.stringify(plan.world?.tiles)!=="[48,24]"||plan.world?.worldTile!==40||plan.world?.internalTile!==20||plan.world?.bodyWorld!==58||!Array.isArray(plan.rows))throw Error("Unsupported HD pilot contract");
 const objectMap=new Map(d.objects.map(o=>[o[0],o.slice(2,6)])),sceneryMap=new Map(scenery.map(([id,x,y])=>[id,[x,y]]));
 if(objectMap.size!==d.objects.length||sceneryMap.size!==scenery.length)throw Error("Duplicate scene owner");
 const inside=(b,x,y)=>x>=b[0]&&x<b[0]+b[2]&&y>=b[1]&&y<b[1]+b[3];
 const protectedTiles=new Set([d.spawn,...Object.values(d.targets)].map(p=>p.join(",")));
 const farmCount=d.farms.reduce((n,b)=>n+b[2]*b[3],0),boxes=[...objectMap.values(),...d.farms];
 let overlaps=0;for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const [x,y,a,b]=boxes[i],[u,v,c,e]=boxes[j];if(x<u+c&&x+a>u&&y<v+e&&y+b>v)overlaps++;}
 if(farmCount!==48||Object.keys(d.targets).length!==13||overlaps)errors.push("Scene invariant changed");
 for(const b of boxes)if(!b.every(Number.isInteger)||b[0]<1||b[1]<1||b[2]<1||b[3]<1||b[0]+b[2]>w-1||b[1]+b[3]>h-1)errors.push("Invalid footprint "+b.join(","));
 for(const r of plan.rows){
  const problems=[],flags=[];const issue=x=>problems.push(x);
  for(const [set,key,label] of [[owners,r.owner,"owner"],[ids,r.id,"id"],[paths,r.path,"path"],[hashes,r.sha256,"hash"]]){if(typeof key!=="string"||!key||set.has(key))issue("Missing or duplicate "+label);set.add(key);}
  if(!/^[a-f0-9]{40}$/.test(r.sourceRef??"")||!/^[a-f0-9]{64}$/.test(r.sha256??"")||!/^game-assets\/(?:masters|candidates)\/[A-Za-z0-9_./-]+\.png$/.test(r.path??"")||r.path.split("/").some(x=>x===".."||x==="."||x===""))issue("Invalid source identity");
  const [cw,ch]=Array.isArray(r.canvas)?r.canvas:[],[l,t,rr,b]=Array.isArray(r.bounds)?r.bounds:[];
  const valid=[cw,ch,l,t,rr,b].every(Number.isInteger)&&cw>0&&ch>0&&l>=0&&t>=0&&rr>l&&b>t&&rr<=cw&&b<=ch&&Number.isFinite(r.maxW)&&r.maxW>0&&Number.isFinite(r.maxH)&&r.maxH>0;
  if(!valid)issue("Invalid dimensions or alpha bounds");
  let placement="UNBOUND",anchor=null;
  if(objectMap.has(r.owner)){placement="SCENE_OBJECT";const [x,y,a,b]=objectMap.get(r.owner);anchor=[x+a/2,y+b];if(r.at!=null)issue("Object has conflicting explicit anchor");}
  else if(r.at!=null){placement="EXPLICIT_SCENERY";anchor=r.at;}
  else if(sceneryMap.has(r.owner)){placement="BASELINE_SCENERY";anchor=sceneryMap.get(r.owner);}
  else flags.push("ATTACHMENT_OR_UNBOUND_REVIEW");
  if(anchor!=null){if(!Array.isArray(anchor)||anchor.length!==2||!anchor.every(Number.isFinite)||anchor[0]<0||anchor[0]>=w||anchor[1]<0||anchor[1]>=h)issue("Anchor outside world");
   else if(placement!=="SCENE_OBJECT"){const [x,y]=anchor.map(Math.floor);if(x<1||x>=w-1||y<1||y>=h-1)flags.push("LOCKED_EDGE_REVIEW");if(d.farms.some(b=>inside(b,x,y)))flags.push("FARM_TILE_REVIEW");if([...objectMap.values()].some(b=>inside(b,x,y)))flags.push("FOOTPRINT_REVIEW");if(protectedTiles.has([x,y].join(",")))flags.push("APPROACH_OR_SPAWN_REVIEW");}}
  let displayWorld=null;if(valid){const k=Math.min(r.maxW/(rr-l),r.maxH/(b-t));displayWorld=[(rr-l)*k*2,(b-t)*k*2].map(n=>Math.round(n*100)/100);}
  rows.push({id:r.id,owner:r.owner,placement,anchorWorld:Array.isArray(anchor)&&anchor.length===2?anchor.map(x=>x*tile):null,displayWorld,flags,problems});
  errors.push(...problems.map(p=>r.id+": "+p));
 }
 return {status:errors.length?"FAIL":"METADATA_PASS_REVIEW_REQUIRED",scene:{objects:objectMap.size,farmCount,targets:Object.keys(d.targets).length,overlaps},rows,uncoveredSceneOwners:[...objectMap.keys()].filter(k=>!owners.has(k)),errors};
}

// Read exact Git objects without checkout, network, or changes to active branches.
export function run(revision) {
 if(!/^[a-f0-9]{40}$/.test(revision??""))throw Error("Supply a full local candidate commit SHA");
 const gitShow=(ref,path)=>execFileSync("git",["show",ref+":"+path],{maxBuffer:64*1024*1024});
 const plan=JSON.parse(gitShow(revision,"game-assets/candidates/environments/psl02/tester-integration-plan.json").toString("utf8"));
 const html=gitShow(revision,"experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html").toString("utf8");
 const report=auditHdIntake(plan,html);
 if(!report.errors.length)for(let i=0;i<plan.rows.length;i++){
   const r=plan.rows[i];
   try {
     const bytes=gitShow(r.sourceRef,r.path);
     const sig=Buffer.from([137,80,78,71,13,10,26,10]);
     if(bytes.length<33||!bytes.subarray(0,8).equals(sig)||bytes.readUInt32BE(8)!==13||bytes.toString("ascii",12,16)!=="IHDR")throw Error("Invalid PNG header");
     if(bytes.readUInt32BE(16)!==r.canvas[0]||bytes.readUInt32BE(20)!==r.canvas[1])throw Error("PNG dimensions mismatch");
     if(createHash("sha256").update(bytes).digest("hex")!==r.sha256)throw Error("Master SHA-256 mismatch");
     report.rows[i].sourceBytes="HASH_AND_HEADER_PASS";
   }catch(e){report.rows[i].sourceBytes="FAIL_OR_UNAVAILABLE";report.errors.push(r.id+": "+e.message);}
 }
 report.revision=revision;
 report.status=report.errors.length?"FAIL":"INTAKE_PREFLIGHT_PASS_REVIEW_REQUIRED";
 report.limitations=["Not a PNG decode/alpha, hydraulic, collision, visual or release approval","Does not register or deploy assets; uncovered owners are not proof of missing artwork","Scene anchors are candidate ground coordinates; attachment positions require renderer review"];
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{const report=run(process.argv[2]);console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}
}
