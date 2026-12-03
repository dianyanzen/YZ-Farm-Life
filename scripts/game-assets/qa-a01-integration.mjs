#!/usr/bin/env node
// Independent read-only QA gates for the combined A01 candidate. Not a release gate.
import {spawnSync} from "node:child_process";
import {existsSync,mkdirSync,readFileSync,realpathSync,writeFileSync} from "node:fs";
import {dirname,isAbsolute,relative,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const git=(...args)=>{const r=spawnSync("git",args,{cwd:root,encoding:"utf8"});if(r.status!==0)throw Error(r.stderr||"Git failed");return r.stdout.trim()};
if(process.argv.length!==3)throw Error("Usage: node scripts/game-assets/qa-a01-integration.mjs <new-external-report-directory>");
const out=resolve(process.argv[2]),parent=realpathSync(dirname(out)),realOut=resolve(parent,out.split(sep).at(-1)),rel=relative(realpathSync(root),realOut);
if(rel===""||(!rel.startsWith(".."+sep)&&rel!==".."&&!isAbsolute(rel)))throw Error("Reports must be outside checkout");
if(git("status","--porcelain")!=="")throw Error("Use a clean candidate checkout; preserve existing local edits");
const sha=git("rev-parse","HEAD");
mkdirSync(out,{recursive:false});
const steps=[
 ["asset-index","scripts/game-assets/build-asset-database.mjs","--check"],
 ["category-index","scripts/game-assets/build-asset-categories.mjs","--check"],
 ["reconcile","scripts/game-assets/reconcile-a01-queue.mjs"],
 ["pipeline","tests/game-a01-production-pipeline.mjs"],
 ["stored-motion","scripts/game-assets/audit-a01-stored-motion.mjs"],
 ["runtime-motion","scripts/game-assets/audit-motion-frames.mjs","--strict"],
 ["fidelity","scripts/game-assets/audit-asset-fidelity.mjs","--strict"],
 ["atomic","scripts/game-assets/audit-atomic-assets.mjs","--strict"],
 ["studio-logic","experiments/animation-studio/logic-test.mjs"]
];
const results=[];
for(const [name,path,...args] of steps){
 if(!existsSync(resolve(root,path))||(name==="atomic"&&!existsSync(resolve(root,"node_modules/typescript/package.json")))){
  results.push({name,status:"NOT_RUN",reason:"Missing script or installed TypeScript dependency"});continue;
 }
 const r=spawnSync(process.execPath,[path,...args],{cwd:root,encoding:"utf8",maxBuffer:64*1024*1024});
 writeFileSync(resolve(out,name+".stdout.txt"),r.stdout??"",{flag:"wx"});
 writeFileSync(resolve(out,name+".stderr.txt"),r.stderr??"",{flag:"wx"});
 results.push({name,status:r.status===0?"PASS":"FAIL",exitCode:r.status,signal:r.signal,error:r.error?.message});
 console.log(name+": "+results.at(-1).status);
}
try{
 const html=readFileSync(resolve(root,"experiments/pasirluyu-hd-vertical-slice/index.html"),"utf8");
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 if(scripts.length!==1)throw Error("Expected one inline Pasirluyu script");
 const js=scripts[0][1];
 new Function(js);
 const boundary=js.indexOf(";const manifest=");
 if(boundary<0)throw Error("Pasirluyu core boundary missing");
 const core=new Function(js.slice(0,boundary)+";return core")();
 if(core.selfTest()!==24)throw Error("V4 core check count mismatch");
 const spatial=core.audit();
 if(spatial.footprints!==19||spatial.clear!==19||spatial.overlaps!==0||spatial.plots!==48||spatial.reachablePlots!==48||spatial.targets!==13||spatial.reachable!==304)throw Error("V4 spatial invariant mismatch");
 results.push({name:"pasirluyu-core-syntax",status:"PASS"});
}catch(e){results.push({name:"pasirluyu-core-syntax",status:"FAIL",error:e.message})}
const clean=git("status","--porcelain")==="";
const report={status:results.every(r=>r.status==="PASS")&&clean?"SCOPED_TECHNICAL_QA_PASS":"BLOCKED",sha,clean,results,
 visual_qa:"NOT_RUN",browser_smoke:"NOT_RUN",runtime_gameplay:"NOT_RUN",release_approval:"NOT_GRANTED"};
writeFileSync(resolve(out,"A01-INTEGRATION-QA.json"),JSON.stringify(report,null,2)+"\n",{flag:"wx"});
console.log(JSON.stringify(report,null,2));
if(report.status==="BLOCKED")process.exitCode=1;
