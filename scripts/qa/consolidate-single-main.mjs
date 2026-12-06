#!/usr/bin/env node
// Retire only verified, redundant source branches. Never merge, deploy, or delete unique work.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join,resolve,relative,isAbsolute,sep,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const owner='dianyanzen',repo='YZ-Farm-Life',canonical=owner+'/'+repo;
const keep=new Set(['main','qa-evidence']);
const expectedOrigin=/^(https:\/\/github\.com\/dianyanzen\/YZ-Farm-Life(?:\.git)?|git@github\.com:dianyanzen\/YZ-Farm-Life(?:\.git)?|ssh:\/\/git@github\.com\/dianyanzen\/YZ-Farm-Life(?:\.git)?)$/i;
function run(args,allowed=[0],cwd=root,timeout=900000){
 const r=spawnSync('git',args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024,windowsHide:true,timeout});
 if(r.error||!allowed.includes(r.status)){
  // Raw diagnostics stay in the runner's LOCAL_ONLY stderr log.
  if(r.stdout)console.error(r.stdout.trimEnd());
  if(r.stderr)console.error(r.stderr.trimEnd());
  if(r.error)console.error(String(r.error.message));
  throw Error('Git command failed: '+args[0]+' (exit '+r.status+')');
 }
 return r;
}
const git=(...args)=>run(args).stdout.trim();
function parseHeads(text){
 const m=new Map();
 for(const line of text.trim().split(/\r?\n/).filter(Boolean)){
  const match=/^([a-f0-9]{40})\trefs\/heads\/([^\s]+)$/.exec(line);
  assert.ok(match,'Unexpected remote head record');assert.ok(!m.has(match[2]));m.set(match[2],match[1]);
 }
 assert.ok(m.has('main')&&m.has('qa-evidence'),'Required refs absent');return m;
}
const sorted=m=>JSON.stringify([...m].sort(([a],[b])=>a.localeCompare(b,'en')));
function classify(name,mainAncestor,candidateAncestor,protectedNames,openNames,referenced){
 if(keep.has(name))return 'PERMANENT';
 if(protectedNames.has(name)||openNames.has(name)||referenced)return 'DEPENDENCY_RETAINED';
 if(mainAncestor)return 'REDUNDANT_MAIN';
 if(candidateAncestor)return 'PENDING_MAIN_MERGE';
 return 'UNIQUE_REVIEW_REQUIRED';
}
if(process.argv[2]==='--self-test'){
 const x=new Set(['protected']),y=new Set(['open']);
 assert.equal(classify('main',true,true,x,y,false),'PERMANENT');
 assert.equal(classify('qa-evidence',false,false,x,y,false),'PERMANENT');
 assert.equal(classify('protected',true,true,x,y,false),'DEPENDENCY_RETAINED');
 assert.equal(classify('open',true,true,x,y,false),'DEPENDENCY_RETAINED');
 assert.equal(classify('old',true,true,x,y,true),'DEPENDENCY_RETAINED');
 assert.equal(classify('old',true,true,x,y,false),'REDUNDANT_MAIN');
 assert.equal(classify('candidate',false,true,x,y,false),'PENDING_MAIN_MERGE');
 assert.equal(classify('unique',false,false,x,y,false),'UNIQUE_REVIEW_REQUIRED');
 console.log('CONSOLIDATION_SELF_TEST=PASS');process.exit(0);
}
assert.equal(process.argv.length,4,'Usage: node scripts/qa/consolidate-single-main.mjs <external-report-dir> <--retire-merged|--archive-only|--retire-merged-fresh-archive>');
const mode=process.argv[3];
assert.ok(['--retire-merged','--archive-only','--retire-merged-fresh-archive'].includes(mode),'Unknown consolidation mode');
const freshArchive=mode!=='--retire-merged',archiveOnly=mode==='--archive-only';
for(const name of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_INDEX_FILE'])assert.ok(!process.env[name],'External Git environment not allowed: '+name);
assert.ok(expectedOrigin.test(git('remote','get-url','origin'))&&expectedOrigin.test(git('remote','get-url','--push','origin')),'Wrong origin');
assert.equal(realpathSync(git('rev-parse','--show-toplevel')),root);
assert.equal(git('status','--porcelain'),'','Clean checkout required');
assert.equal(git('rev-parse','--is-shallow-repository'),'false','Full Git history required');
assert.ok(git('ls-remote','--symref','origin','HEAD').split(/\r?\n/).includes('ref: refs/heads/main\tHEAD'),'Default branch is not main');
const revision=git('rev-parse','HEAD'),active=git('branch','--show-current');
assert.ok(active==='codex/issue10-remediation-20261202'||active==='main'||(freshArchive&&active==='feat/hd-intake-preflight-20261206'),'Unexpected work branch');
const requested=resolve(process.argv[2]),out=join(realpathSync(dirname(requested)),requested.split(sep).at(-1)),rel=relative(root,out);
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output must be external');
assert.ok(!existsSync(out),'New external output directory required');mkdirSync(out);
const report={revision,mode,status:'FAIL',stage:'snapshot',clean:true,initialBranches:0,finalBranches:0,retired:0,mainRedundant:0,pendingMain:0,unique:0,retained:0,archiveVerified:false,archiveMethod:null,archiveStep:null,defaultMain:true};
async function apiPages(path){
 const all=[];
 for(let page=1;page<=20;page++){
  const url='https://api.github.com/repos/'+canonical+'/'+path+(path.includes('?')?'&':'?')+'per_page=100&page='+page;
  let response,lastError;
  for(let attempt=0;attempt<4;attempt++){
   try{
    response=await fetch(url,{headers:{'User-Agent':'YZ-Farm-Life-Consolidation','Accept':'application/vnd.github+json'},redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(30000)});
   }catch(error){lastError=error;response=undefined;}
   if(response?.status===200)break;
   if(response&&response.status<500&&response.status!==429)throw Error('GitHub public metadata unavailable (HTTP '+response.status+')');
   if(response)lastError=Error('GitHub metadata HTTP '+response.status);
   if(attempt<3)await new Promise(resolve=>setTimeout(resolve,500*(2**attempt)));
  }
  if(!response)throw Error('GitHub metadata request failed after 4 attempts: '+url+' ('+(lastError?.name||'network')+')');
  assert.equal(response.status,200,'GitHub public metadata unavailable (HTTP '+response.status+')');
  const rows=await response.json();assert.ok(Array.isArray(rows));all.push(...rows);if(rows.length<100)return all;
 }
 throw Error('Metadata pagination limit reached');
}
try{
 const initial=parseHeads(git('ls-remote','--heads','origin'));report.initialBranches=initial.size;report.finalBranches=initial.size;
 assert.equal(initial.get(active),revision,'Active source differs from remote');
 // Fetch remote-tracking refs only. No local source branch is reset or overwritten.
 run(['fetch','--prune','--no-tags','origin','+refs/heads/*:refs/remotes/origin/*']);
 assert.equal(sorted(parseHeads(git('ls-remote','--heads','origin'))),sorted(initial),'Remote branch inventory changed');
 const meta=await apiPages('branches'),prs=await apiPages('pulls?state=open');
 const apiHeads=new Map(meta.map(b=>[b.name,b.commit.sha]));
 assert.equal(sorted(apiHeads),sorted(initial),'REST/remote inventory mismatch');
 // Active delivery/art/motion refs remain protected independently of ancestry.
 const protectedNames=new Set([...meta.filter(b=>b.protected).map(b=>b.name),'candidate/a01-v3-native-animation-20261204','candidate/psl02-hd-environment-tester-20261206','codex/psl02-full-asset-integration-20261206','tools/yfl-remote-agent-20261205']);
 const openNames=new Set([active,...prs.flatMap(p=>[p.head?.repo?.full_name===canonical?p.head.ref:null,p.base?.repo?.full_name===canonical?p.base.ref:null]).filter(Boolean)]);
 const main=initial.get('main'),candidate=(freshArchive?initial.get('feat/hd-intake-preflight-20261206'):initial.get('codex/issue10-remediation-20261202'))||main;
 // Current Official is main; Tester is CLI static. Both canonical deployments are protected from changes.
 for(const sha of [main,candidate]){
  const cfg=JSON.parse(git('show',sha+':vercel.json'));assert.equal(cfg.git?.deploymentEnabled,false,'Auto deploy not disabled');
 }
 function ancestor(sha,target){return run(['merge-base','--is-ancestor',sha,target],[0,1]).status===0}
 const rows=[];
 for(const [name,sha] of initial){
  assert.equal(git('rev-parse','refs/remotes/origin/'+name),sha,'Fetched ref mismatch');
  const mainAncestor=ancestor(sha,main),candidateAncestor=ancestor(sha,candidate);
  let referenced=false;
  if(!keep.has(name)&&mainAncestor){
   for(const revision of new Set([main,candidate])){
    const r=run(['grep','-l','-F','-e',name,revision,'--','.github','scripts/deploy','vercel.json','.vercel'],[0,1]);if(r.status===0)referenced=true;
   }
  }
  rows.push({name,sha,classification:classify(name,mainAncestor,candidateAncestor,protectedNames,openNames,referenced),mainAncestor,candidateAncestor,referenced});
 }
 let retirement=rows.filter(r=>r.classification==='REDUNDANT_MAIN');
 report.mainRedundant=retirement.length;report.pendingMain=rows.filter(r=>r.classification==='PENDING_MAIN_MERGE').length;
 report.unique=rows.filter(r=>r.classification==='UNIQUE_REVIEW_REQUIRED').length;report.retained=rows.length-retirement.length;
 // Persist inventory even on an archive failure. No names, refs or private backup
 // bytes are published to the public evidence branch.
 writeFileSync(join(out,'BRANCH-INVENTORY.local.json'),JSON.stringify({main,candidate,rows},null,2)+'\n',{flag:'wx'});
 report.stage='archive';report.archiveMethod='REMOTE_HEADS_BARE';
 if(freshArchive){
  // Independently fetch the exact current remote heads, without alternates or remote configuration.
  const archive=join(out,'remote-heads.git');
  report.archiveStep='initialize';
  run(['init','--bare','--initial-branch=main',archive],[0],root,1800000);
  const backup=(...args)=>run(args,[0],archive,1800000).stdout.trim();
  report.archiveStep='fetch';
  backup('fetch','--no-tags','--no-write-fetch-head',git('remote','get-url','origin'),'+refs/heads/*:refs/heads/*');
  report.archiveStep='isolation';
  assert.equal(backup('rev-parse','--is-bare-repository'),'true');
  assert.equal(backup('rev-parse','--is-shallow-repository'),'false');
  assert.equal(backup('remote'),'');
  assert.ok(!existsSync(join(archive,'objects','info','alternates')));
  assert.ok(!existsSync(join(archive,'objects','info','http-alternates')));
  assert.equal(run(['config','--local','--get-regexp','^(extensions\\.partialclone|remote\\..*\\.(promisor|partialclonefilter))$'],[0,1],archive).status,1,'Partial archive configuration');
  report.archiveStep='verify-refs';
  const archived=new Map(backup('for-each-ref','--format=%(objectname) %(refname)','refs/heads/').split(/\r?\n/).filter(Boolean).map(line=>{const [sha,ref]=line.split(' ');return [ref.slice('refs/heads/'.length),sha]}));
  assert.equal(sorted(archived),sorted(initial),'Archive differs from remote snapshot');
  assert.equal(sorted(parseHeads(git('ls-remote','--heads','origin'))),sorted(initial),'Remote changed during archive');
  report.archiveStep='fsck';
  backup('fsck','--full','--no-reflogs','--no-dangling');
  report.archiveVerified=true;report.archiveStep='complete';
  console.log('ARCHIVE_FRESH=PASS | ELIGIBLE='+retirement.length);
 }else{
 // Resume from the exact prior archive whose full fsck already passed.
 // The old report and inventory are local-only. Never fetch the history again.
 const previous=join(dirname(dirname(out)),'YZ-QA-repo-consolidation-2026-12-03T08-14-46-862Z-c0a0b0ee3888-43c1bf16','detail');
 const prior=JSON.parse(readFileSync(join(previous,'REPOSITORY-CONSOLIDATION.json'),'utf8'));
 const priorInventory=JSON.parse(readFileSync(join(previous,'BRANCH-INVENTORY.local.json'),'utf8'));
 assert.equal(prior.revision,'c0a0b0ee38882c96e9381da0713894be134b8147');
 assert.equal(prior.archiveVerified,true);assert.equal(prior.archiveMethod,'REMOTE_HEADS_BARE');assert.equal(prior.archiveStep,'complete');
 assert.equal(prior.initialBranches,100);
 assert.ok(Array.isArray(priorInventory.rows)&&priorInventory.rows.length===100);
 const oldHeads=new Map(priorInventory.rows.map(r=>[r.name,r.sha]));
 assert.equal(oldHeads.size,100);
 const archive=realpathSync(join(previous,'remote-heads.git'));
 const backup=(...args)=>run(args,[0],archive,1800000).stdout.trim();
 report.archiveStep='isolation';
 assert.equal(backup('rev-parse','--is-bare-repository'),'true');
 assert.equal(backup('rev-parse','--is-shallow-repository'),'false');
 assert.ok(!existsSync(join(archive,'objects','info','alternates')));
 assert.ok(!existsSync(join(archive,'objects','info','http-alternates')));
 assert.equal(backup('remote'),'');
 for(const name of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_INDEX_FILE'])assert.ok(!process.env[name],'External Git environment not allowed: '+name);
 report.archiveStep='verify-refs';
 const archived=new Map(backup('for-each-ref','--format=%(objectname) %(refname)','refs/heads/').split(/\r?\n/).filter(Boolean).map(line=>{const [sha,ref]=line.split(' ');return [ref.slice('refs/heads/'.length),sha]}));
 assert.equal(sorted(archived),sorted(oldHeads),'Previously verified archive refs changed');
 // Reuse prior full fsck, never approve an unarchived or changed deletion target.
 const eligible=new Map(priorInventory.rows.filter(r=>r.classification==='REDUNDANT_MAIN').map(r=>[r.name,r.sha]));
 retirement=retirement.filter(r=>eligible.get(r.name)===r.sha&&archived.get(r.name)===r.sha);
 report.mainRedundant=retirement.length;report.retained=rows.length-retirement.length;
 report.archiveVerified=true;report.archiveStep='complete';
 console.log('ARCHIVE_REUSED=PASS | ELIGIBLE='+retirement.length);
 }
 if(archiveOnly){
  report.eligibleForRetirement=retirement.length;
  retirement=[];
  report.retained=rows.length;
 }
 report.stage=archiveOnly?'archive-only-verify':'retire';
 // Revalidate the current remote inventory and PRs; never delete a changed,
 // unarchived or protected branch. Use explicit per-ref leases, without
 // requiring server-side atomic-push support. Stop on unexpected changes.
 if(retirement.length){
  assert.equal(sorted(parseHeads(git('ls-remote','--heads','origin'))),sorted(initial),'Remote changed before retirement');
  const currentMeta=await apiPages('branches');
  assert.equal(sorted(new Map(currentMeta.map(b=>[b.name,b.commit.sha]))),sorted(initial),'REST inventory changed before retirement');
  assert.ok(retirement.every(r=>!currentMeta.some(b=>b.name===r.name&&b.protected)),'Branch became protected');
  const currentPRs=await apiPages('pulls?state=open');
  const currentNames=new Set(currentPRs.flatMap(p=>[p.head?.repo?.full_name===canonical?p.head.ref:null,p.base?.repo?.full_name===canonical?p.base.ref:null]).filter(Boolean));
  assert.ok(retirement.every(r=>!currentNames.has(r.name)&&r.name!==active&&!keep.has(r.name)&&ancestor(r.sha,main)),'Branch became active');
  const leases=retirement.map(r=>'--force-with-lease=refs/heads/'+r.name+':'+r.sha);
  const deletes=retirement.map(r=>':refs/heads/'+r.name);
  // Each ref's lease protects against concurrent updates. Non-atomic push
  // can retire a subset; always measure actual results, not process exit.
  const dry=run(['push','--porcelain','--dry-run',...leases,'origin',...deletes],[0,1,128]);
  if(dry.stdout)console.log(dry.stdout.trimEnd());
  if(dry.stderr)console.error(dry.stderr.trimEnd());
  if(dry.status!==0)throw Error('Retirement dry-run rejected; inspect local log');
  assert.equal(sorted(parseHeads(git('ls-remote','--heads','origin'))),sorted(initial),'Remote changed after dry-run');
  const pushed=run(['push','--porcelain',...leases,'origin',...deletes],[0,1,128]);
  if(pushed.stdout)console.log(pushed.stdout.trimEnd());
  if(pushed.stderr)console.error(pushed.stderr.trimEnd());
 }
 report.stage='verify';
 const final=parseHeads(git('ls-remote','--heads','origin'));
 if(archiveOnly)assert.equal(sorted(final),sorted(initial),'Remote changed during archive-only run');
 assert.equal(final.get('main'),main,'Main changed');
 assert.equal(final.get('qa-evidence'),initial.get('qa-evidence'),'Evidence branch changed concurrently');
 report.retired=retirement.filter(r=>!final.has(r.name)).length;report.finalBranches=final.size;
 assert.ok(retirement.every(r=>!final.has(r.name)),'Retirement incomplete; actual deleted count recorded');
 assert.ok(rows.filter(r=>r.classification!=='REDUNDANT_MAIN').every(r=>final.get(r.name)===r.sha),'Retained branch changed');
 report.retired=retirement.length;report.finalBranches=final.size;
 assert.equal(report.finalBranches,report.initialBranches-report.retired);
 report.stage='complete';report.status='PASS';
}catch(e){console.error('CONSOLIDATION: '+e.message);process.exitCode=1}
finally{
 report.clean=git('status','--porcelain')===''&&git('rev-parse','HEAD')===revision;
 if(!report.clean){report.status='FAIL';process.exitCode=1}
 writeFileSync(join(out,'REPOSITORY-CONSOLIDATION.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('CONSOLIDATION='+report.status+' | RETIRED='+report.retired+' | REMAINING='+report.finalBranches+' | UNIQUE='+report.unique+' | PENDING_MAIN='+report.pendingMain);
}
