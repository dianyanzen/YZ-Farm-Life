#!/usr/bin/env node
// Publish allowlisted evidence, never raw logs or credentials, to an isolated Git branch.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,openSync,closeSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const ref='refs/heads/qa-evidence';
const profiles={
 'psl02':{script:'experiments/pasirluyu-hd-vertical-slice/smoke-real-assets.mjs',report:'REAL-ASSET-SMOKE.json',timeout:900000},
 'a01-integration':{script:'scripts/game-assets/qa-a01-integration.mjs',report:'A01-INTEGRATION-QA.json',timeout:3600000},
 'qa-check':{npm:'qa:check',timeout:3600000},
 'release-check':{npm:'qa:release',timeout:3600000}
};
const stages=new Set(['navigate','layout','animation-import','environment-import','draw-observation','blueprint-toggle','motion','touch','screenshot','invalid-environment','invalid-animation','browser-invariants']);
const gates=new Set(['asset-index','category-index','reconcile','pipeline','stored-motion','runtime-motion','fidelity','atomic','studio-logic','pasirluyu-core-syntax']);
const n=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:null;
const b=v=>typeof v==='boolean'?v:null;
const status=v=>['PASS','FAIL','NOT_RUN'].includes(v)?v:'NOT_RUN';
function safeReport(profile,raw,sha){
 if(!raw||typeof raw!=='object')return null;
 if(profile==='psl02'){
  if(raw.revision!==sha)return null;
  const results=['desktop','mobile'].map(device=>{
   const r=Array.isArray(raw.results)?raw.results.find(x=>x?.device===device):null;
   if(!r)return {device,status:'NOT_RUN'};
   const a=r.audit||{},l=r.loaded||{};
   const label=['legacy v0.1','v0.9 / kamera 25°'].includes(l.label)?l.label:null;
   return {device,status:status(r.status),failureStage:stages.has(r.stage)?r.stage:null,
    loaded:{size:n(l.size),label,anchor:n(l.anchor),body:[386,424.5].includes(l.body)?l.body:null},
    audit:Object.fromEntries(['footprints','clear','overlaps','plots','reachablePlots','targets','reachable'].map(k=>[k,n(a[k])])),
    walkRunDirections:n(r.walkRunDirections),environmentDrawn:n(r.environmentDrawn),environmentObjects:n(r.environmentObjects),
    invalidEnvironmentRetainsSet:b(r.invalidEnvironmentRetainsSet),canonicalHeight:n(r.canonicalHeight),invalidFolderRetainsFrames:b(r.invalidFolderRetainsFrames),outboundRequests:n(r.outboundRequests)};
  });
  return {status:status(raw.status),clean:b(raw.clean),environmentSources:n(raw.environmentSources),framesPerCamera:n(raw.framesPerCamera),
    frameSet:['legacy v0.1','v0.9 (camera 25)'].includes(raw.frameSet)?raw.frameSet:null,visualApproval:'PENDING',results};
 }
 if(profile==='a01-integration'){
  if(raw.sha!==sha)return null;
  return {status:['BLOCKED','SCOPED_TECHNICAL_QA_PASS'].includes(raw.status)?raw.status:'BLOCKED',clean:b(raw.clean),
   results:[...gates].map(name=>{const r=Array.isArray(raw.results)?raw.results.find(x=>x?.name===name):null;return {name,status:status(r?.status),exitCode:n(r?.exitCode)}}),
   visual_qa:'NOT_RUN',release_approval:'NOT_GRANTED'};
 }
 return null;
}
function selfTest(){
 const sha='a'.repeat(40),secret='DO_NOT_PUBLISH_SECRET';
 const r=safeReport('psl02',{revision:sha,clean:true,status:'FAIL',secret,results:[{device:'desktop',status:'FAIL',stage:'motion',error:secret,loaded:{label:secret},audit:{plots:48,private:secret}},{device:'mobile',status:'PASS',outboundRequests:0}]},sha);
 assert.equal(r.results[0].failureStage,'motion');assert.equal(r.results[0].audit.plots,48);assert.equal(r.results[0].loaded.label,null);
 assert.ok(!JSON.stringify(r).includes(secret));assert.equal(safeReport('psl02',{revision:secret},sha),null);
 const a=safeReport('a01-integration',{sha,status:'BLOCKED',results:[{name:'atomic',status:'FAIL',exitCode:1,error:secret},{name:secret,status:'PASS'}]},sha);
 assert.equal(a.results.length,10);assert.equal(a.results.find(x=>x.name==='atomic').exitCode,1);assert.ok(!JSON.stringify(a).includes(secret));
 assert.equal(safeReport('a01-integration',{sha:secret},sha),null);
 console.log('Evidence projection self-test PASS');
}
function git(args,{index,input,allowFail=false}={}){
 const env={...process.env};delete env.GIT_INDEX_FILE;if(index)env.GIT_INDEX_FILE=index;
 const r=spawnSync('git',args,{cwd:root,env,input,encoding:'utf8',maxBuffer:8*1024*1024,timeout:180000});
 if(!allowFail&&(r.status!==0||r.error))throw Error('Git operation failed: '+args[0]);
 return allowFail?r:(r.stdout||'').trim();
}
function remoteSha(){
 const out=git(['ls-remote','--heads','origin',ref]);
 if(!out)return null;
 const m=out.match(/^([0-9a-f]{40})\s+refs\/heads\/qa-evidence$/);
 if(!m)throw Error('Unexpected evidence branch response');
 return m[1];
}
function validPng(file){
 if(!existsSync(file))return false;
 const p=readFileSync(file);
 return p.length>=33&&p.length<=4*1024*1024&&p.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&p.toString('ascii',12,16)==='IHDR'&&p.readUInt32BE(16)>0&&p.readUInt32BE(16)<=2000&&p.readUInt32BE(20)>0&&p.readUInt32BE(20)<=1200;
}
function publish(files,summaryFile,runPath,profile,out){
 for(let attempt=1;attempt<=3;attempt++){
  const parent=remoteSha();
  if(parent){
   git(['fetch','--no-tags','--refmap=','origin',ref]);
   if(git(['rev-parse','FETCH_HEAD'])!==parent)continue;
  }
  const tmp=mkdtempSync(join(out,'publish-index-')),index=join(tmp,'index');
  try{
   if(parent)git(['read-tree',parent],{index});else git(['read-tree','--empty'],{index});
   function add(file,dest){
    const blob=git(['hash-object','-w','--no-filters',file]);
    if(!/^[a-f0-9]{40}$/.test(blob))throw Error('Unexpected evidence blob');
    git(['update-index','--add','--cacheinfo','100644,'+blob+','+dest],{index});
   }
   for(const [name,file] of files)add(file,runPath+'/'+name);
   const latest='qa-evidence/latest/'+profile+'.json';
   let updateLatest=true;
   if(parent){
    const prior=git(['show',parent+':'+latest],{allowFail:true});
    if(prior.status===0){
     try{updateLatest=JSON.parse(prior.stdout).startedAt<=JSON.parse(readFileSync(summaryFile,'utf8')).startedAt}
     catch{throw Error('Invalid latest evidence pointer; preserve existing branch')}
    }
   }
   if(updateLatest)add(summaryFile,latest);
   const tree=git(['write-tree'],{index});
   const commit=git(['commit-tree',tree,...(parent?['-p',parent]:[]),'-m','qa: publish '+profile+' evidence [skip vercel]'],{index});
   const pushed=git(['push','origin',commit+':'+ref],{allowFail:true});
   if(pushed.status===0){
    const observed=remoteSha();
    if(observed===commit)return commit;
    git(['fetch','--no-tags','--refmap=','origin',ref]);
    const found=git(['show','FETCH_HEAD:'+runPath+'/summary.json'],{allowFail:true});
    if(found.status===0&&found.stdout.trim()===readFileSync(summaryFile,'utf8').trim())return commit;
    throw Error('Evidence push returned success but run could not be verified');
   }
   if(remoteSha()===parent)throw Error('Evidence push rejected; check Git permissions. Local evidence retained.');
  }finally{rmSync(tmp,{recursive:true,force:true})}
 }
 throw Error('Concurrent evidence updates; no force push. Local evidence retained.');
}
function main(){
 if(process.argv[2]==='--self-test'){selfTest();return}
 const profile=process.argv[2],config=profiles[profile];
 assert.ok(config&&Object.hasOwn(profiles,profile),'Usage: node scripts/qa/auto-evidence.mjs <psl02|a01-integration|qa-check|release-check> <external-output-parent>');
 assert.equal(process.argv.length,4);
 const origin=git(['remote','get-url','origin']);
 const pushOrigin=git(['remote','get-url','--push','origin']);
 const allowed=/^(https:\/\/github\.com\/dianyanzen\/YZ-Farm-Life(?:\.git)?|git@github\.com:dianyanzen\/YZ-Farm-Life(?:\.git)?|ssh:\/\/git@github\.com\/dianyanzen\/YZ-Farm-Life(?:\.git)?)$/i;
 assert.ok(allowed.test(origin)&&allowed.test(pushOrigin),'Unexpected origin; no publication');
 assert.equal(realpathSync(git(['rev-parse','--show-toplevel'])),root,'Wrong checkout');
 assert.equal(git(['status','--porcelain']),'','Use a clean checkout');
 const sha=git(['rev-parse','HEAD']);assert.match(sha,/^[a-f0-9]{40}$/);
 const parent=realpathSync(resolve(process.argv[3])),rel=relative(root,parent);
 assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output parent must be outside source checkout');
 const startedAt=new Date().toISOString(),runId=startedAt.replace(/[:.]/g,'-')+'-'+sha.slice(0,12)+'-'+randomUUID().slice(0,8);
 const out=join(parent,'YZ-QA-'+profile+'-'+runId);
 mkdirSync(out);
 const detail=join(out,'detail'),stdout=join(out,'stdout.local.log'),stderr=join(out,'stderr.local.log');
 const fd1=openSync(stdout,'wx'),fd2=openSync(stderr,'wx');
 let child;
 try{
  const command=config.script?process.execPath:process.platform==='win32'?'cmd.exe':'npm';
  const args=config.script?[config.script,detail]:process.platform==='win32'?['/d','/s','/c','npm run '+config.npm]:['run',config.npm];
  child=spawnSync(command,args,{cwd:root,stdio:['ignore',fd1,fd2],timeout:config.timeout,windowsHide:true});
 }finally{closeSync(fd1);closeSync(fd2)}
 const finalSha=git(['rev-parse','HEAD']),cleanAfter=git(['status','--porcelain'])==='',sameRevision=sha===finalSha;
 let raw=null;
 if(config.report){try{raw=JSON.parse(readFileSync(join(detail,config.report),'utf8'))}catch{}}
 const details=safeReport(profile,raw,sha);
 const reportPass=profile==='psl02'?details?.status==='PASS'&&details.clean===true&&details.results.every(r=>r.status==='PASS'):
  profile==='a01-integration'?details?.status==='SCOPED_TECHNICAL_QA_PASS'&&details.clean===true&&details.results.every(r=>r.status==='PASS'):true;
 const passed=child?.status===0&&!child.error&&sameRevision&&cleanAfter&&reportPass;
 const runPath='qa-evidence/'+profile+'/'+startedAt.slice(0,10)+'/'+runId;
 const files=[],screenshots=[];
 // Only the fixed dummy canvas of a device completing all checks is eligible.
 if(profile==='psl02'&&sameRevision&&cleanAfter&&details?.clean===true){
  for(const r of details.results){
   const file=join(detail,'public-'+r.device+'.png');
   if(r.status==='PASS'&&r.outboundRequests===0&&r.environmentDrawn===22&&validPng(file)){
    const name=r.device+'-canvas.png';files.push([name,file]);
    screenshots.push({file:name,sha256:createHash('sha256').update(readFileSync(file)).digest('hex')});
   }
  }
 }
 const summary={schemaVersion:1,profile,testedSha:sha,startedAt,finishedAt:new Date().toISOString(),runPath,
  status:passed?'PASS':'FAIL',exitCode:n(child?.status),runnerFailure:child?.error?'PROCESS_ERROR':!sameRevision?'REVISION_CHANGED':!cleanAfter?'WORKTREE_CHANGED':config.report&&!details?'REPORT_MISSING_OR_MISMATCH':null,
  cleanBefore:true,cleanAfter,sameRevision,visualApproval:'NOT_GRANTED',releaseApproval:'NOT_GRANTED',details,screenshots,rawLogs:'LOCAL_ONLY'};
 const summaryFile=join(out,'summary.json');writeFileSync(summaryFile,JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
 files.unshift(['summary.json',summaryFile]);
 console.log('QA '+summary.status+' | '+sha+' | '+profile);
 console.log('Local evidence: '+out);
 const published=publish(files,summaryFile,runPath,profile,out);
 console.log('EVIDENCE_PUSH=PASS '+published);
 console.log('https://github.com/dianyanzen/YZ-Farm-Life/blob/qa-evidence/'+runPath+'/summary.json');
 process.exitCode=passed?0:1;
}
try{main()}catch(e){console.error('AUTO QA EVIDENCE: '+e.message);process.exitCode=2}
