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
assert.equal(process.argv.length,4,'Usage: node scripts/qa/consolidate-single-main.mjs <external-report-dir> --retire-merged');
assert.equal(process.argv[3],'--retire-merged');
assert.ok(expectedOrigin.test(git('remote','get-url','origin'))&&expectedOrigin.test(git('remote','get-url','--push','origin')),'Wrong origin');
assert.equal(realpathSync(git('rev-parse','--show-toplevel')),root);
assert.equal(git('status','--porcelain'),'','Clean checkout required');
assert.equal(git('rev-parse','--is-shallow-repository'),'false','Full Git history required');
assert.ok(git('ls-remote','--symref','origin','HEAD').split(/\r?\n/).includes('ref: refs/heads/main\tHEAD'),'Default branch is not main');
const revision=git('rev-parse','HEAD'),active=git('branch','--show-current');
assert.ok(active==='codex/issue10-remediation-20261202'||active==='main','Unexpected work branch');
const requested=resolve(process.argv[2]),out=join(realpathSync(dirname(requested)),requested.split(sep).at(-1)),rel=relative(root,out);
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output must be external');
assert.ok(!existsSync(out),'New external output directory required');mkdirSync(out);
const report={revision,status:'FAIL',stage:'snapshot',clean:true,initialBranches:0,finalBranches:0,retired:0,mainRedundant:0,pendingMain:0,unique:0,retained:0,archiveVerified:false,archiveMethod:null,archiveStep:null,defaultMain:true};
async function apiPages(path){
 const all=[];
 for(let page=1;page<=20;page++){
  const url='https://api.github.com/repos/'+canonical+'/'+path+(path.includes('?')?'&':'?')+'per_page=100&page='+page;
  const response=await fetch(url,{headers:{'User-Agent':'YZ-Farm-Life-Consolidation','Accept':'application/vnd.github+json'},redirect:'error',credentials:'omit',signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,'GitHub public metadata unavailable');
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
 const protectedNames=new Set(meta.filter(b=>b.protected).map(b=>b.name));
 const openNames=new Set([active,...prs.flatMap(p=>[p.head?.repo?.full_name===canonical?p.head.ref:null,p.base?.repo?.full_name===canonical?p.base.ref:null]).filter(Boolean)]);
 const main=initial.get('main'),candidate=initial.get('codex/issue10-remediation-20261202')||main;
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
 const retirement=rows.filter(r=>r.classification==='REDUNDANT_MAIN');
 report.mainRedundant=retirement.length;report.pendingMain=rows.filter(r=>r.classification==='PENDING_MAIN_MERGE').length;
 report.unique=rows.filter(r=>r.classification==='UNIQUE_REVIEW_REQUIRED').length;report.retained=rows.length-retirement.length;
 // Persist inventory even on an archive failure. No names, refs or private backup
 // bytes are published to the public evidence branch.
 writeFileSync(join(out,'BRANCH-INVENTORY.local.json'),JSON.stringify({main,candidate,rows},null,2)+'\n',{flag:'wx'});
 report.stage='archive';report.archiveMethod='REMOTE_HEADS_BARE';
 // Fetch exactly the remote branch namespace into a fresh standalone bare
 // repository. Do not copy the local object store, which may contain unrelated
 // unreachable or malformed objects. No tags, PR refs, alternates or partial clone.
 for(const name of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE','GIT_INDEX_FILE']){
  assert.ok(!process.env[name],'External Git environment not allowed: '+name);
 }
 const archive=join(out,'remote-heads.git');
 report.archiveStep='init';
 run(['init','--bare','--initial-branch=main',archive],[0],root,1800000);
 const backup=(...args)=>run(args,[0],archive,1800000).stdout.trim();
 report.archiveStep='fetch';
 backup('fetch','--no-tags','--no-recurse-submodules','--no-auto-maintenance','https://github.com/dianyanzen/YZ-Farm-Life.git','refs/heads/*:refs/heads/*');
 report.archiveStep='isolation';
 assert.equal(backup('rev-parse','--is-bare-repository'),'true');
 assert.equal(backup('rev-parse','--is-shallow-repository'),'false');
 assert.ok(!existsSync(join(archive,'objects','info','alternates')),'Archive has external object dependency');
 assert.ok(!existsSync(join(archive,'objects','info','http-alternates')),'Archive has external HTTP object dependency');
 assert.equal(backup('remote'),'','Archive must have no configured remote');
 assert.equal(backup('symbolic-ref','HEAD'),'refs/heads/main');
 const promisor=run(['config','--local','--get-regexp','^(extensions\\.partialclone|remote\\..*\\.promisor)$'],[0,1],archive);
 assert.equal(promisor.status,1,'Archive must not use partial clone');
 report.archiveStep='verify-refs';
 const archived=new Map(backup('for-each-ref','--format=%(objectname) %(refname)','refs/heads/').split(/\r?\n/).filter(Boolean).map(line=>{const [sha,ref]=line.split(' ');return [ref.slice('refs/heads/'.length),sha]}));
 assert.equal(sorted(archived),sorted(initial),'Archive remote heads differ from pinned snapshot');
 report.archiveStep='fsck';
 backup('fsck','--full','--no-reflogs','--no-dangling');
 report.archiveVerified=true;report.archiveStep='complete';
 report.stage='retire';
 // Lease guards are used for deletions only, never for rewriting a branch. Atomic push prevents partial deletion.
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
  run(['push','--atomic','--dry-run',...leases,'origin',...deletes]);
  run(['push','--atomic',...leases,'origin',...deletes]);
 }
 report.stage='verify';
 const final=parseHeads(git('ls-remote','--heads','origin'));
 assert.equal(final.get('main'),main,'Main changed');
 assert.equal(final.get('qa-evidence'),initial.get('qa-evidence'),'Evidence branch changed concurrently');
 assert.ok(retirement.every(r=>!final.has(r.name)),'Retirement incomplete');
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
