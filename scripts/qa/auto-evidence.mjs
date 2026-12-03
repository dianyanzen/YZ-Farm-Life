#!/usr/bin/env node
// Publish allowlisted evidence, never raw logs or credentials, to an isolated Git branch.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,openSync,closeSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {expectedMotionSlots} from '../game-assets/motion-frame-contract.mjs';

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const ref='refs/heads/qa-evidence';
const profiles={
 'repo-consolidation':{script:'scripts/qa/consolidate-single-main.mjs',report:'REPOSITORY-CONSOLIDATION.json',timeout:3600000},
 'tester-remote':{script:'scripts/deploy/smoke-psl02-tester-remote.mjs',report:'TESTER-REMOTE.json',timeout:900000},
 'tester-package':{script:'scripts/deploy/package-psl02-tester.mjs',report:'TESTER-PACKAGE.json',timeout:900000},
 'psl02-contact':{script:'experiments/pasirluyu-hd-vertical-slice/smoke-real-assets.mjs',report:'REAL-ASSET-SMOKE.json',timeout:900000},
 'psl02':{script:'experiments/pasirluyu-hd-vertical-slice/smoke-real-assets.mjs',report:'REAL-ASSET-SMOKE.json',timeout:900000},
 'a01-contact-recovery':{python:'tools/a01-glb-renderer/recover_contact_pilot.py',report:'CONTACT-CALIBRATION.json',timeout:300000},
 'a01-contact-pilot':{python:'tools/a01-glb-renderer/render_v02.py',report:'CONTACT-CALIBRATION.json',timeout:900000},
 'a01-contact':{python:'tools/a01-glb-renderer/analyze_contact.py',report:'A01-CONTACT.json',timeout:300000},
 'a01-gait-pilot':{script:'scripts/game-assets/export-a01-gait-pilot.mjs',report:'A01-GAIT-PILOT.json',timeout:900000},
 'a01-integration':{script:'scripts/game-assets/qa-a01-integration.mjs',report:'A01-INTEGRATION-QA.json',timeout:3600000},
 'qa-check':{npm:'qa:check',timeout:3600000},
 'release-check':{npm:'qa:release',timeout:3600000}
};
const stages=new Set(['browser-launch','navigate','layout','animation-import','environment-import','gait-import','gait-preview','draw-observation','blueprint-toggle','motion','touch','screenshot','invalid-environment','invalid-animation','browser-invariants']);
const gates=new Set(['asset-index','category-index','reconcile','pipeline','stored-motion','runtime-motion','fidelity','atomic','studio-logic','pasirluyu-core-syntax']);
const n=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:null;
const b=v=>typeof v==='boolean'?v:null;
const status=v=>['PASS','FAIL','NOT_RUN'].includes(v)?v:'NOT_RUN';
function safeReport(profile,raw,sha){
 if(!raw||typeof raw!=='object')return null;
 if(profile==='repo-consolidation'){
  if(raw.revision!==sha)return null;
  return {status:status(raw.status),clean:b(raw.clean),stage:['snapshot','archive','retire','verify','complete'].includes(raw.stage)?raw.stage:null,initialBranches:n(raw.initialBranches),finalBranches:n(raw.finalBranches),retired:n(raw.retired),mainRedundant:n(raw.mainRedundant),pendingMain:n(raw.pendingMain),unique:n(raw.unique),retained:n(raw.retained),archiveVerified:b(raw.archiveVerified),archiveMethod:['LOCAL_BARE_MIRROR','REMOTE_HEADS_BARE'].includes(raw.archiveMethod)?raw.archiveMethod:null,archiveStep:['clone','init','fetch','isolation','verify-refs','fsck','complete'].includes(raw.archiveStep)?raw.archiveStep:null,defaultMain:b(raw.defaultMain),scope:'REDUNDANT_MAIN_ANCESTORS_ONLY',releaseApproval:'NOT_GRANTED'};
 }
 if(profile==='tester-remote'){
  if(raw.revision!==sha||raw.deploymentId!=='dpl_FvBrXYNf9UmnqcMyUKD3RakG2EUY')return null;
  const results=['desktop','mobile'].map(device=>{
   const r=Array.isArray(raw.results)?raw.results.find(x=>x?.device===device):null;
   return {device,status:status(r?.status),frames:n(r?.frames),environment:n(r?.environment),externalRequests:n(r?.externalRequests),gameplay:b(r?.gameplay)};
  });
  return {status:status(raw.status),clean:b(raw.clean),deploymentId:raw.deploymentId,files:n(raw.files),remoteVerified:n(raw.remoteVerified),stage:['inventory','remote-hash','browser-launch','browser-autoload','browser-gameplay','complete'].includes(raw.stage)?raw.stage:null,results,releaseApproval:'NOT_GRANTED'};
 }
 if(profile==='tester-package'){
  if(raw.revision!==sha||raw.sourceRevision!=='2466c56d91898845b91e9d84b43b6a08619dda12'||raw.manifestSha256!=='d3d778c69576420ac35be57d1a896faacd89b725915a56815b064be1ae053953')return null;
  const results=['desktop','mobile'].map(device=>{
   const r=Array.isArray(raw.results)?raw.results.find(x=>x?.device===device):null;
   return {device,status:status(r?.status),autoload:b(r?.autoload),files:n(r?.files),externalRequests:n(r?.externalRequests),gameplay:b(r?.gameplay)};
  });
  return {status:status(raw.status),clean:b(raw.clean),sourceRevision:raw.sourceRevision,manifestSha256:raw.manifestSha256,frames:n(raw.frames),environment:n(raw.environment),files:n(raw.files),packageSha256:typeof raw.packageSha256==='string'&&/^[a-f0-9]{64}$/.test(raw.packageSha256)?raw.packageSha256:null,stage:['package','browser-launch','autoload','gameplay','complete'].includes(raw.stage)?raw.stage:null,results,releaseApproval:'NOT_GRANTED'};
 }
 if(profile==='psl02'||profile==='psl02-contact'){
  if(raw.revision!==sha)return null;
  if(profile==='psl02-contact'&&raw.frameSet!=='contact-calibrated (camera 25)')return null;
  const results=['desktop','mobile'].map(device=>{
   const r=Array.isArray(raw.results)?raw.results.find(x=>x?.device===device):null;
   if(!r)return {device,status:'NOT_RUN'};
   const a=r.audit||{},l=r.loaded||{};
   const label=['legacy v0.1','v0.9 / kamera 25°','contact-calibrated / kamera 25°'].includes(l.label)?l.label:null;
   return {device,status:status(r.status),failureStage:stages.has(r.stage)?r.stage:null,
    loaded:{size:n(l.size),label,anchor:n(l.anchor),body:[375,386,424.5].includes(l.body)?l.body:null},
    audit:Object.fromEntries(['footprints','clear','overlaps','plots','reachablePlots','targets','reachable'].map(k=>[k,n(a[k])])),
    walkRunDirections:n(r.walkRunDirections),environmentDrawn:n(r.environmentDrawn),environmentObjects:n(r.environmentObjects),gaitPilotLoaded:n(r.gaitPilotLoaded),gaitPreviewDirections:n(r.gaitPreviewDirections),gaitPreviewStatus:['PASS','NOT_APPLICABLE'].includes(r.gaitPreviewStatus)?r.gaitPreviewStatus:null,invalidGaitRetainsSet:b(r.invalidGaitRetainsSet),
    invalidEnvironmentRetainsSet:b(r.invalidEnvironmentRetainsSet),canonicalHeight:n(r.canonicalHeight),invalidFolderRetainsFrames:b(r.invalidFolderRetainsFrames),outboundRequests:n(r.outboundRequests)};
  });
  return {status:status(raw.status),clean:b(raw.clean),environmentSources:n(raw.environmentSources),framesPerCamera:n(raw.framesPerCamera),
    frameSet:['legacy v0.1','v0.9 (camera 25)','contact-calibrated (camera 25)'].includes(raw.frameSet)?raw.frameSet:null,browserSource:['EXPLICIT','SYSTEM_CHROMIUM','PLAYWRIGHT_MANAGED'].includes(raw.browserSource)?raw.browserSource:null,browserDiagnostic:['BROWSER_OVERRIDE_INVALID','BROWSER_EXECUTABLE_MISSING','BROWSER_LAUNCH_FAILED'].includes(raw.browserDiagnostic)?raw.browserDiagnostic:null,visualApproval:'PENDING',results};
 }
 if(profile==='a01-contact-pilot'||profile==='a01-contact-recovery'){
  if(raw.revision!==sha)return null;
  const projected=projectContactPilot(raw);if(!projected)return null;
  if(profile==='a01-contact-recovery'){
   if(raw.sourceRenderRevision!=='637d4c9996fdd4af0c84b79774e8cb14b8f99074'||raw.originalEvidenceCommit!=='4bd79fd91ff0a57551889abc3239e66dcb488590'||raw.recoveryMode!=='VALIDATE_EXISTING_OUTPUT_NO_RERENDER'||typeof raw.originalManifestSha256!=='string'||!/^[a-f0-9]{64}$/.test(raw.originalManifestSha256))return null;
   return {...projected,sourceRenderRevision:raw.sourceRenderRevision,originalEvidenceCommit:raw.originalEvidenceCommit,recoveryMode:raw.recoveryMode,originalManifestSha256:raw.originalManifestSha256};
  }
  return projected;
 }
 if(profile==='a01-contact'){
  if(raw.revision!==sha)return null;
  return projectContact(raw);
 }
 if(profile==='a01-gait-pilot'){
  if(raw.revision!==sha)return null;
  return projectGait(raw);
 }
 if(profile==='a01-integration'){
  if(raw.sha!==sha)return null;
  return {status:['BLOCKED','SCOPED_TECHNICAL_QA_PASS'].includes(raw.status)?raw.status:'BLOCKED',clean:b(raw.clean),
   results:[...gates].map(name=>{const r=Array.isArray(raw.results)?raw.results.find(x=>x?.name===name):null;return {name,status:status(r?.status),exitCode:n(r?.exitCode)}}),
   visual_qa:'NOT_RUN',release_approval:'NOT_GRANTED'};
 }
 return null;
}
// Detailed diagnostics expose only registered public identifiers, known rules and numeric fields.
const reasonCodes=new Map([
 ['visible body height outside pilot bounds','HEIGHT_OUTSIDE_BOUNDS'],
 ['body touches canvas edge','CANVAS_EDGE'],
 ['body bounds do not align to fixed foot anchor','ANCHOR_MISMATCH'],
 ['canvas dimensions or RGBA length mismatch','DIMENSION_MISMATCH'],
 ['empty visible body','EMPTY_BODY'],
 ['master/runtime RGBA mismatch','MASTER_RUNTIME_MISMATCH'],
 ['Stored measurement drift','MEASUREMENT_DRIFT'],
 ['Source bytes mismatch','SOURCE_BYTES_MISMATCH'],
 ['Normalized bytes mismatch','NORMALIZED_BYTES_MISMATCH'],
 ['Missing or ambiguous candidate record','CANDIDATE_RECORD_MISSING'],
 ['Source metadata mismatch','SOURCE_METADATA_MISMATCH']
]);
const atomicRules=new Set(['source-rectangle-crop','packed-texture-loader','frame-selection-review','explicit-crop-review','css-position-review','css-sheet-scaling-review']);
const list=v=>Array.isArray(v)?v:[];
const count=v=>Array.isArray(v)?v.length:null;
function projectDiagnostics(raw,slots,registered,tracked,placementKeys){
 const result={};
 const reason=v=>reasonCodes.get(v)??'OTHER_LOCAL_DETAIL';
 const motionId=v=>typeof v==='string'&&slots.has(v);
 const publicPath=v=>typeof v==='string'&&tracked.has(v)&&/^(src\/(?:app\/game|lib\/game)\/|public\/game\/)/.test(v);
 const location=r=>publicPath(r?.path)&&Number.isSafeInteger(r.line)&&r.line>0&&r.line<=1000000?{path:r.path,line:r.line}:null;
 const a=raw.stored;
 if(a&&Array.isArray(a.results)){
  result.storedMotion={expected:n(a.expected),technicalPass:n(a.technicalPass),blocked:n(a.blocked),productionApproved:n(a.productionApproved),blockedFrames:a.results.filter(r=>motionId(r?.assetId)&&r.status==='BLOCKED').map(r=>({assetId:r.assetId,visibleHeight:n(r.visibleHeight),reasons:[...new Set(list(r.errors).map(reason))]}))};
 }
 const m=raw.runtime;
 if(m&&Array.isArray(m.missing)&&Array.isArray(m.invalid)&&Array.isArray(m.valid)&&Array.isArray(m.pixelDuplicates)){
  result.runtimeMotion={expected:n(m.expected),valid:m.valid.length,missing:m.missing.length,invalid:m.invalid.length,pixelDuplicates:m.pixelDuplicates.length,
   missingSlots:m.missing.filter(r=>motionId(r?.assetId)).map(r=>({assetId:r.assetId,runtimeMissing:b(r.runtimeMissing),sourceMissing:b(r.sourceMissing)})),
   invalidSlots:m.invalid.filter(r=>motionId(r?.assetId)).map(r=>({assetId:r.assetId,reason:reason(r.error)})),
   duplicateSlots:m.pixelDuplicates.filter(r=>motionId(r?.assetId)&&motionId(r.duplicateOf)).map(r=>({assetId:r.assetId,duplicateOf:r.duplicateOf}))};
 }
 const f=raw.fidelity;
 if(f&&Array.isArray(f.results)){
  result.fidelity={registered:n(f.registered),pending:n(f.pending),pendingAssets:f.results.filter(r=>registered.has(r?.assetId)&&r.status!=='FIDELITY_RECORDED').map(r=>({assetId:r.assetId,status:r.status==='FIDELITY_UNVERIFIED'?'FIDELITY_UNVERIFIED':'OTHER_NOT_RECORDED'}))};
 }
 const t=raw.atomic;
 if(t&&Array.isArray(t.findings)){
  result.atomic={scanned:n(t.scannedGameSourceFiles),legacyFindings:n(t.detectedLegacyUsage),packedMedia:count(t.knownPackedMediaPresent),repeatedGroups:count(t.repeatedLiteralPlacementKeys),manifestErrors:count(t.manifestErrors),parseErrors:count(t.parseErrors),registered:n(t.registeredAtomicAssets),
   findings:t.findings.flatMap(r=>{const loc=location(r);return loc&&atomicRules.has(r.rule)?[{...loc,rule:r.rule}]:[]}),
   packedPaths:list(t.knownPackedMediaPresent).filter(publicPath),
   repeatedPlacements:list(t.repeatedLiteralPlacementKeys).filter(r=>placementKeys.has(r?.asset)).map(r=>({asset:r.asset,count:n(r.count),hits:list(r.hits).map(location).filter(Boolean)}))};
 }
 return result;
}
function projectGait(raw){
 const slots=expectedMotionSlots().filter(s=>s.ownerId==='legacy:A01'&&['walk','run'].includes(s.action));
 const results=slots.map(s=>{
  const row=list(raw.results).find(r=>r?.assetId===s.assetId);
  const reasons=list(row?.errors).map(e=>typeof e==='string'&&e.startsWith('Duplicate visible pixels with ')?'DUPLICATE_VISIBLE_PIXELS':reasonCodes.get(e)??'OTHER_LOCAL_DETAIL');
  return {assetId:s.assetId,status:row?.status==='TECHNICAL_CANDIDATE_PASS_VISUAL_PENDING'?'TECHNICAL_CANDIDATE_PASS_VISUAL_PENDING':row?.status==='BLOCKED'?'BLOCKED':'NOT_RUN',
   visibleHeight:n(row?.visibleHeight),reasons:[...new Set(reasons)],
   sha256:typeof row?.sha256==='string'&&/^[a-f0-9]{64}$/.test(row.sha256)?row.sha256:null};
 });
 return {status:status(raw.status),clean:b(raw.clean),sourceSet:['legacy-v0.1','v0.9-camera-25'].includes(raw.sourceSet)?raw.sourceSet:null,
  expected:slots.length,technicalPass:results.filter(r=>r.status==='TECHNICAL_CANDIDATE_PASS_VISUAL_PENDING').length,blocked:results.filter(r=>r.status==='BLOCKED').length,
  notRun:results.filter(r=>r.status==='NOT_RUN').length,results,visualApproval:'PENDING'};
}
function readDiagnostics(detail,sha){
 // The checkout has already been checked clean and unchanged. Exact public allowlists
 // are derived from the committed contract and catalog, not arbitrary stdout text.
 const slots=new Set(expectedMotionSlots().map(r=>r.assetId));
 const registered=new Set();
 const readCatalog=name=>JSON.parse(readFileSync(join(root,'game-assets/catalog',name),'utf8'));
 const registry=readCatalog('atomic-assets.json');
 for(const row of list(registry.assets))if(typeof row.assetId==='string')registered.add(row.assetId);
 for(const name of list(registry.imports)){
  if(typeof name!=='string'||!/^[a-z0-9-]+\.json$/.test(name)||name==='atomic-assets.json')continue;
  for(const row of list(readCatalog(name).assets))if(typeof row.assetId==='string')registered.add(row.assetId);
 }
 const tracked=new Set(git(['ls-tree','-r','--name-only',sha,'src/lib/game','src/app/game','public/game']).split(/\r?\n/));
 const placementKeys=new Set();
 for(const path of tracked)if(/^src\/(?:lib|app)\/game\/.*\.[jt]sx?$/.test(path)){
  const source=readFileSync(join(root,path),'utf8');
  for(const m of source.matchAll(/\basset\s*:\s*["']([a-zA-Z0-9_-]+)["']/g))placementKeys.add(m[1]);
 }
 const raw={};
 for(const [key,name] of [['stored','stored-motion'],['runtime','runtime-motion'],['fidelity','fidelity'],['atomic','atomic']]){
  try{const buffer=readFileSync(join(detail,name+'.stdout.txt'));if(buffer.length<=8*1024*1024)raw[key]=JSON.parse(buffer.toString('utf8'))}catch{/* Missing/non-JSON detail stays local. */}
 }
 return projectDiagnostics(raw,slots,registered,tracked,placementKeys);
}
function projectContact(raw){
 const source='f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53';
 if(raw.sourceSha256!==source||!Array.isArray(raw.rows)||raw.rows.length!==32||raw.sampleCount!==32)return null;
 const metric=v=>Number.isSafeInteger(v)&&Math.abs(v)<=10000?v:null;
 const rows=[];
 for(const [clip,size] of [['Idle_9',8],['Walking',12],['Running',12]]){
  for(let phase=0;phase<size;phase++){
   const matched=raw.rows.filter(r=>r?.clip===clip&&r.phase===phase);
   if(matched.length!==1)return null;
   const r=matched[0],mesh=metric(r.meshClearanceMilli),hip=metric(r.hipLiftMilli),left=metric(r.leftClearanceMilli),right=metric(r.rightClearanceMilli);
   if(mesh===null||hip===null||(r.leftClearanceMilli!==null&&left===null)||(r.rightClearanceMilli!==null&&right===null))return null;
   const classification=mesh>5?'ABOVE_IDLE_PLANE':mesh< -5?'BELOW_IDLE_PLANE':'NEAR_IDLE_PLANE';
   if(r.classification!==classification)return null;
   rows.push({clip,phase,meshClearanceMilli:mesh,leftClearanceMilli:left,rightClearanceMilli:right,hipLiftMilli:hip,classification});
  }
 }
 return {status:status(raw.status),clean:b(raw.clean),sourceSha256:source,sampleCount:rows.length,leftFootVertices:n(raw.leftFootVertices),rightFootVertices:n(raw.rightFootVertices),rows,interpretation:'IDLE_PLANE_DIAGNOSTIC_ONLY',visualApproval:'NOT_GRANTED'};
}
function contactReviewFiles(){
 return ['front','back','left','right'].flatMap(dir=>['walking-00','running-02','running-08'].map(item=>{
  const [clip,phase]=item.split('-');return 'camera-25/A01-'+clip+'-'+dir+'-'+phase+'.png';
 }));
}
function projectContactPilot(raw){
 const source='f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53';
 if(raw.sourceSha256!==source||raw.frameCount!==128||raw.camera!==25||raw.denseSamplesPerGait!==121||JSON.stringify(raw.size)!=='[512,512]'||JSON.stringify(raw.anchor)!=='[256,448]')return null;
 const metric=v=>Number.isSafeInteger(v)&&Math.abs(v)<=1000?v:null;
 const calibration={};
 for(const clip of ['Walking','Running']){
  const r=raw.calibration?.[clip];if(!r||r.relativeMotionPreserved!==true||!Array.isArray(r.sampledAfterMilli)||r.sampledAfterMilli.length!==12)return null;
  const keys=['offsetMilli','denseBeforeMinMilli','denseBeforeMaxMilli','denseAfterMinMilli','denseAfterMaxMilli'];
  const row=Object.fromEntries(keys.map(k=>[k,metric(r[k])]));
  const sampled=r.sampledAfterMilli.map(metric);
  if(Object.values(row).some(v=>v===null)||sampled.some(v=>v===null||v<0)||row.offsetMilli!==row.denseBeforeMinMilli||row.denseAfterMinMilli!==0||Math.abs(row.denseBeforeMaxMilli-row.denseBeforeMinMilli-row.denseAfterMaxMilli)>1||Math.abs(row.offsetMilli)>100)return null;
  calibration[clip]={...row,sampledAfterMilli:sampled,relativeMotionPreserved:true};
 }
 const expected=['idle_9','walking','running'].flatMap(clip=>['front','back','left','right'].flatMap(dir=>Array.from({length:clip==='idle_9'?8:12},(_,i)=>'camera-25/A01-'+clip+'-'+dir+'-'+String(i).padStart(2,'0')+'.png')));
 if(!Array.isArray(raw.frames)||raw.frames.length!==expected.length)return null;
 const frames=[];
 for(const file of expected){
  const rows=raw.frames.filter(r=>r?.file===file);if(rows.length!==1)return null;
  const r=rows[0],a=r.alpha_bounds;
  if(typeof r.sha256!=='string'||!/^[a-f0-9]{64}$/.test(r.sha256)||!Array.isArray(a)||a.length!==4||!a.every(v=>Number.isInteger(v)&&v>0&&v<512)||a[0]>=a[2]||a[1]>=a[3])return null;
  frames.push({file,sha256:r.sha256,alphaBounds:a});
 }
 if(new Set(frames.map(r=>r.sha256)).size!==128)return null;
 return {status:status(raw.status),clean:b(raw.clean),sourceSha256:source,frameCount:128,camera:25,denseSamplesPerGait:121,calibration,frames,visualApproval:'NOT_GRANTED'};
}
function selfTest(){
 const sha='a'.repeat(40),secret='DO_NOT_PUBLISH_SECRET';
 const r=safeReport('psl02',{revision:sha,clean:true,status:'FAIL',secret,results:[{device:'desktop',status:'FAIL',stage:'motion',error:secret,loaded:{label:secret},audit:{plots:48,private:secret}},{device:'mobile',status:'PASS',outboundRequests:0}]},sha);
 assert.equal(r.results[0].failureStage,'motion');assert.equal(r.results[0].audit.plots,48);assert.equal(r.results[0].loaded.label,null);
 assert.ok(!JSON.stringify(r).includes(secret));assert.equal(safeReport('psl02',{revision:secret},sha),null);
 const a=safeReport('a01-integration',{sha,status:'BLOCKED',results:[{name:'atomic',status:'FAIL',exitCode:1,error:secret},{name:secret,status:'PASS'}]},sha);
 assert.equal(a.results.length,10);assert.equal(a.results.find(x=>x.name==='atomic').exitCode,1);assert.ok(!JSON.stringify(a).includes(secret));
 assert.equal(safeReport('a01-integration',{sha:secret},sha),null);
 const id='motion:A01/basic/down/frame-00',path='src/lib/game/draw-world.ts';
 const d=projectDiagnostics({stored:{expected:84,blocked:1,results:[{assetId:id,status:'BLOCKED',visibleHeight:27,errors:['visible body height outside pilot bounds',secret]},{assetId:secret,status:'BLOCKED'}]},runtime:{expected:144,missing:[{assetId:id,runtimeMissing:true,sourceMissing:true}],invalid:[],valid:[],pixelDuplicates:[]},fidelity:{registered:1,pending:1,results:[{assetId:'public-id',status:'FIDELITY_UNVERIFIED'}]},atomic:{findings:[{path,line:89,rule:'source-rectangle-crop',excerpt:secret},{path:secret,line:1,rule:'source-rectangle-crop'}],knownPackedMediaPresent:[secret],repeatedLiteralPlacementKeys:[{asset:'tree',count:2,hits:[{path,line:10}]}]}},new Set([id]),new Set(['public-id']),new Set([path]),new Set(['tree']));
 assert.equal(d.storedMotion.blockedFrames.length,1);assert.equal(d.storedMotion.blockedFrames[0].reasons[0],'HEIGHT_OUTSIDE_BOUNDS');assert.equal(d.runtimeMotion.missingSlots.length,1);assert.equal(d.atomic.findings.length,1);assert.equal(d.atomic.packedPaths.length,0);assert.equal(d.fidelity.pendingAssets.length,1);assert.ok(!JSON.stringify(d).includes(secret));
 const gait=projectGait({status:'FAIL',clean:true,sourceSet:'legacy-v0.1',results:[{assetId:'motion:A01/run/right/frame-00',status:'BLOCKED',visibleHeight:27,errors:[secret,'visible body height outside pilot bounds'],sha256:secret}]});
 assert.equal(gait.expected,48);assert.equal(gait.blocked,1);assert.equal(gait.notRun,47);assert.ok(!JSON.stringify(gait).includes(secret));
 const source='f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53';
 const contactRows=[['Idle_9',8],['Walking',12],['Running',12]].flatMap(([clip,size])=>Array.from({length:size},(_,phase)=>({clip,phase,meshClearanceMilli:6,leftClearanceMilli:7,rightClearanceMilli:null,hipLiftMilli:-2,classification:'ABOVE_IDLE_PLANE',private:secret})));
 const contact=projectContact({sourceSha256:source,rows:contactRows,sampleCount:32,status:'PASS',clean:true,leftFootVertices:10,rightFootVertices:0,private:secret});
 assert.equal(contact.rows.length,32);assert.equal(contact.rows[0].hipLiftMilli,-2);assert.ok(!JSON.stringify(contact).includes(secret));assert.equal(projectContact({sourceSha256:source,rows:contactRows.slice(1),sampleCount:32}),null);
 assert.equal(contactReviewFiles().length,12);assert.equal(projectContactPilot({sourceSha256:secret}),null);
 const pilotFrames=['idle_9','walking','running'].flatMap(clip=>['front','back','left','right'].flatMap(dir=>Array.from({length:clip==='idle_9'?8:12},(_,i)=>({file:'camera-25/A01-'+clip+'-'+dir+'-'+String(i).padStart(2,'0')+'.png',alpha_bounds:[1,2,500,501]})))).map((r,i)=>({...r,sha256:i.toString(16).padStart(64,'0'),private:secret}));
 const cal={offsetMilli:5,denseBeforeMinMilli:5,denseBeforeMaxMilli:25,denseAfterMinMilli:0,denseAfterMaxMilli:20,sampledAfterMilli:Array(12).fill(8),relativeMotionPreserved:true};
 const pilotRaw={sourceSha256:source,frameCount:128,camera:25,denseSamplesPerGait:121,size:[512,512],anchor:[256,448],status:'PASS',clean:true,calibration:{Walking:cal,Running:cal},frames:pilotFrames,private:secret};
 const pilot=projectContactPilot(pilotRaw);assert.equal(pilot.frames.length,128);assert.ok(!JSON.stringify(pilot).includes(secret));assert.equal(projectContactPilot({...pilotRaw,frames:pilotFrames.slice(1)}),null);
 const recoveryRaw={...pilotRaw,revision:sha,sourceRenderRevision:'637d4c9996fdd4af0c84b79774e8cb14b8f99074',originalEvidenceCommit:'4bd79fd91ff0a57551889abc3239e66dcb488590',recoveryMode:'VALIDATE_EXISTING_OUTPUT_NO_RERENDER',originalManifestSha256:'b'.repeat(64)};
 const recovered=safeReport('a01-contact-recovery',recoveryRaw,sha);assert.equal(recovered.sourceRenderRevision,recoveryRaw.sourceRenderRevision);assert.ok(!JSON.stringify(recovered).includes(secret));assert.equal(safeReport('a01-contact-recovery',{...recoveryRaw,sourceRenderRevision:secret},sha),null);
 assert.equal(safeReport('psl02-contact',{revision:sha,frameSet:'legacy v0.1'},sha),null);
 const labContact=safeReport('psl02-contact',{revision:sha,status:'PASS',clean:true,frameSet:'contact-calibrated (camera 25)',results:[{device:'desktop',status:'PASS',loaded:{label:'contact-calibrated / kamera 25°',size:128,body:375,anchor:448}}]},sha);
 assert.equal(labContact.results[0].loaded.body,375);assert.equal(labContact.frameSet,'contact-calibrated (camera 25)');
 const browserFailure=safeReport('psl02-contact',{revision:sha,status:'FAIL',frameSet:'contact-calibrated (camera 25)',browserSource:'PLAYWRIGHT_MANAGED',browserDiagnostic:'BROWSER_EXECUTABLE_MISSING',results:[{device:'desktop',status:'FAIL',stage:'browser-launch',error:secret}]},sha);
 assert.equal(browserFailure.browserDiagnostic,'BROWSER_EXECUTABLE_MISSING');assert.equal(browserFailure.results[0].failureStage,'browser-launch');assert.ok(!JSON.stringify(browserFailure).includes(secret));
 const invalidBrowser=safeReport('psl02',{revision:sha,browserSource:secret,browserDiagnostic:secret},sha);assert.equal(invalidBrowser.browserSource,null);assert.equal(invalidBrowser.browserDiagnostic,null);
 const packageFailure=safeReport('tester-package',{revision:sha,sourceRevision:'2466c56d91898845b91e9d84b43b6a08619dda12',manifestSha256:'d3d778c69576420ac35be57d1a896faacd89b725915a56815b064be1ae053953',status:'FAIL',stage:'autoload',frames:128,environment:22,files:152,packageSha256:secret,results:[{device:'desktop',status:'FAIL',error:secret}]},sha);
 assert.equal(packageFailure.stage,'autoload');assert.equal(packageFailure.packageSha256,null);assert.ok(!JSON.stringify(packageFailure).includes(secret));
 const remote=safeReport('tester-remote',{revision:sha,deploymentId:'dpl_FvBrXYNf9UmnqcMyUKD3RakG2EUY',status:'PASS',files:157,remoteVerified:156,stage:'complete',results:[{device:'desktop',status:'PASS',frames:128,environment:22,externalRequests:0,gameplay:true,error:secret}]},sha);assert.equal(remote.remoteVerified,156);assert.equal(remote.results[0].frames,128);assert.ok(!JSON.stringify(remote).includes(secret));assert.equal(safeReport('tester-remote',{revision:sha,deploymentId:secret},sha),null);
 const consolidation=safeReport('repo-consolidation',{revision:sha,status:'PASS',clean:true,stage:'complete',initialBranches:100,finalBranches:40,retired:60,mainRedundant:60,pendingMain:25,unique:5,retained:40,archiveVerified:true,archiveMethod:'REMOTE_HEADS_BARE',archiveStep:'complete',defaultMain:true,privateBundlePath:secret},sha);assert.equal(consolidation.retired,60);assert.equal(consolidation.archiveMethod,'REMOTE_HEADS_BARE');assert.equal(consolidation.archiveStep,'complete');assert.equal(consolidation.scope,'REDUNDANT_MAIN_ANCESTORS_ONLY');assert.ok(!JSON.stringify(consolidation).includes(secret));assert.equal(safeReport('repo-consolidation',{revision:secret},sha),null);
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
 assert.ok(config&&Object.hasOwn(profiles,profile),'Usage: node scripts/qa/auto-evidence.mjs <repo-consolidation|tester-remote|tester-package|psl02|psl02-contact|a01-integration|a01-gait-pilot|a01-contact|a01-contact-pilot|a01-contact-recovery|qa-check|release-check> <external-output-parent>');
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
 const python=config.python?join(parent,'YZ-Asset-Worker-Venv','Scripts','python.exe'):null;
 if(python&&!existsSync(python))throw Error('Existing isolated Python worker not found');
 const fd1=openSync(stdout,'wx'),fd2=openSync(stderr,'wx');
 let child;
 try{
  const command=config.python?python:config.script?process.execPath:process.platform==='win32'?'cmd.exe':'npm';
  const args=profile==='repo-consolidation'?[config.script,detail,'--retire-merged']:profile==='psl02-contact'?[config.script,detail,join(parent,'YZ-QA-a01-contact-pilot-2026-12-03T04-35-01-623Z-637d4c9996fd-ce4c5db2','detail')]:profile==='a01-contact-pilot'?['-I',config.python,'game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.glb',detail,'--contact-pilot']:config.python?['-I',config.python,detail]:config.script?[config.script,detail]:process.platform==='win32'?['/d','/s','/c','npm run '+config.npm]:['run',config.npm];
  child=spawnSync(command,args,{cwd:root,stdio:['ignore',fd1,fd2],timeout:config.timeout,windowsHide:true});
 }finally{closeSync(fd1);closeSync(fd2)}
 const finalSha=git(['rev-parse','HEAD']),cleanAfter=git(['status','--porcelain'])==='',sameRevision=sha===finalSha;
 let raw=null;
 if(config.report){try{raw=JSON.parse(readFileSync(join(detail,config.report),'utf8'))}catch{}}
 const details=safeReport(profile,raw,sha);
 if(profile==='a01-integration'&&details&&sameRevision&&cleanAfter&&details.clean===true){try{details.diagnostics=readDiagnostics(detail,sha)}catch{details.diagnosticsUnavailable=true}}
 const reportPass=profile==='repo-consolidation'?details?.status==='PASS'&&details.clean===true&&details.archiveVerified===true&&details.archiveMethod==='REMOTE_HEADS_BARE'&&details.archiveStep==='complete'&&details.defaultMain===true&&details.stage==='complete'&&details.initialBranches!==null&&details.finalBranches!==null&&details.retired!==null&&details.finalBranches===details.initialBranches-details.retired&&details.retired===details.mainRedundant&&details.retained===details.finalBranches:
  profile==='tester-remote'?details?.status==='PASS'&&details.clean===true&&details.files===157&&details.remoteVerified===156&&details.stage==='complete'&&details.results.every(r=>r.status==='PASS'&&r.frames===128&&r.environment===22&&r.externalRequests===0&&r.gameplay===true):
  profile==='tester-package'?details?.status==='PASS'&&details.clean===true&&details.frames===128&&details.environment===22&&details.files===152&&!!details.packageSha256&&details.stage==='complete'&&details.results.every(r=>r.status==='PASS'&&r.autoload===true&&r.files===152&&r.externalRequests===0&&r.gameplay===true):
  ['a01-contact-pilot','a01-contact-recovery'].includes(profile)?details?.status==='PASS'&&details.clean===true&&details.frameCount===128:
  profile==='a01-contact'?details?.status==='PASS'&&details.clean===true&&details.sampleCount===32:
  profile==='a01-gait-pilot'?details?.status==='PASS'&&details.clean===true&&details.technicalPass===48&&details.blocked===0&&details.notRun===0:
  ['psl02','psl02-contact'].includes(profile)?details?.status==='PASS'&&details.clean===true&&details.results.every(r=>r.status==='PASS'&&r.gaitPilotLoaded===48&&r.invalidGaitRetainsSet===true&&(details.frameSet==='legacy v0.1'?r.gaitPreviewDirections===4&&r.gaitPreviewStatus==='PASS':r.gaitPreviewStatus==='NOT_APPLICABLE')):
  profile==='a01-integration'?details?.status==='SCOPED_TECHNICAL_QA_PASS'&&details.clean===true&&details.results.every(r=>r.status==='PASS'):true;
 const passed=child?.status===0&&!child.error&&sameRevision&&cleanAfter&&reportPass;
 const runPath='qa-evidence/'+profile+'/'+startedAt.slice(0,10)+'/'+runId;
 const files=[],screenshots=[];
 // Only the fixed dummy canvas of a device completing all checks is eligible.
 if(['psl02','psl02-contact'].includes(profile)&&sameRevision&&cleanAfter&&details?.clean===true){
  for(const r of details.results){
   const file=join(detail,'public-'+r.device+'.png');
   if(r.status==='PASS'&&r.outboundRequests===0&&r.environmentDrawn===22&&validPng(file)){
    const name=r.device+'-canvas.png';files.push([name,file]);
    screenshots.push({file:name,sha256:createHash('sha256').update(readFileSync(file)).digest('hex')});
   }
  }
 }
 // Publish individually exported, hash-verified tiny motion candidates, not source copies or sheets.
 if(profile==='a01-gait-pilot'&&sameRevision&&cleanAfter&&details?.clean===true&&details.sourceSet){
  for(const r of details.results){
   if(r.status==='NOT_RUN'||!r.sha256)continue;
   const name=r.assetId.replace('motion:','').replaceAll('/','-')+'.png';
   const file=join(detail,'individual',name);
   if(validPng(file)){const bytes=readFileSync(file);if(bytes.readUInt32BE(16)===32&&bytes.readUInt32BE(20)===40&&createHash('sha256').update(bytes).digest('hex')===r.sha256){files.push([name,file]);screenshots.push({file:name,sha256:r.sha256})}}
  }
 }
 // Only the 12 predefined individual newly rendered calibration review frames are public.
 if(['a01-contact-pilot','a01-contact-recovery'].includes(profile)&&sameRevision&&cleanAfter&&details?.clean===true&&details.status==='PASS'){
  for(const name of contactReviewFiles()){
   const row=details.frames.find(r=>r.file===name),file=join(detail,name);
   if(!row||!validPng(file))continue;
   const bytes=readFileSync(file);
   if(bytes.readUInt32BE(16)!==512||bytes.readUInt32BE(20)!==512||createHash('sha256').update(bytes).digest('hex')!==row.sha256)continue;
   const dest=name.split('/').at(-1);files.push([dest,file]);screenshots.push({file:dest,sha256:row.sha256});
  }
 }
 const contactProfile=['a01-contact-pilot','a01-contact-recovery'].includes(profile);
 // Only fixed failure codes derived from local logs; never publish exception text.
 let diagnosticCode=['psl02','psl02-contact'].includes(profile)?details?.browserDiagnostic??null:null;
 if(['psl02','psl02-contact'].includes(profile)&&!passed&&!diagnosticCode){
  try{const log=readFileSync(stderr,'utf8');diagnosticCode=log.includes("Executable doesn't exist")?'BROWSER_EXECUTABLE_MISSING':log.includes('browserType.launch')?'BROWSER_LAUNCH_FAILED':!details?'LAB_PREFLIGHT_OR_REPORT_FAILED':null}catch{diagnosticCode='LAB_PREFLIGHT_OR_REPORT_FAILED'}
 }
 if(contactProfile&&!passed){
  try{const log=readFileSync(stderr,'utf8');
   if(log.includes('TypeError: expected str, bytes or os.PathLike object, not ndarray'))diagnosticCode='GIT_CWD_TYPE_ERROR';
   else if(log.includes('FRAME_HASH_MISMATCH'))diagnosticCode='FRAME_HASH_MISMATCH';
   else if(log.includes('FRAME_ALPHA_INVALID'))diagnosticCode='FRAME_ALPHA_INVALID';
   else if(log.includes('Empty, clipped or opaque frame'))diagnosticCode='FRAME_ALPHA_INVALID';
   else if(log.includes('FRAME_SET_MISMATCH')||log.includes('PNG_INVENTORY_MISMATCH'))diagnosticCode='FRAME_SET_MISMATCH';
   else if(log.includes('CALIBRATION_INVARIANT_FAILED')||log.includes('Vertical motion changed'))diagnosticCode='CALIBRATION_INVARIANT_FAILED';
   else if(log.includes('ORIGINAL_RUN_MISMATCH')||log.includes('ORIGINAL_FAILURE_NOT_MATCHED'))diagnosticCode='ORIGINAL_RUN_MISMATCH';
   else if(log.includes('FileNotFoundError'))diagnosticCode='INPUT_MISSING';
   else diagnosticCode='UNCLASSIFIED_LOCAL_ERROR';
  }catch{diagnosticCode='UNCLASSIFIED_LOCAL_ERROR'}
 }
 const evidenceComplete=!contactProfile||screenshots.length===12;
 const finalPassed=passed&&evidenceComplete;
 const summary={schemaVersion:1,profile,testedSha:sha,startedAt,finishedAt:new Date().toISOString(),runPath,
  status:finalPassed?'PASS':'FAIL',exitCode:n(child?.status),diagnosticCode,runnerFailure:child?.error?'PROCESS_ERROR':!sameRevision?'REVISION_CHANGED':!cleanAfter?'WORKTREE_CHANGED':config.report&&!details?'REPORT_MISSING_OR_MISMATCH':!evidenceComplete&&passed?'REVIEW_SAMPLE_INCOMPLETE':null,
  cleanBefore:true,cleanAfter,sameRevision,visualApproval:'NOT_GRANTED',releaseApproval:'NOT_GRANTED',details,screenshots,rawLogs:'LOCAL_ONLY'};
 const summaryFile=join(out,'summary.json');writeFileSync(summaryFile,JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
 files.unshift(['summary.json',summaryFile]);
 console.log('QA '+summary.status+' | '+sha+' | '+profile);
 console.log('Local evidence: '+out);
 const published=publish(files,summaryFile,runPath,profile,out);
 console.log('EVIDENCE_PUSH=PASS '+published);
 console.log('https://github.com/dianyanzen/YZ-Farm-Life/blob/qa-evidence/'+runPath+'/summary.json');
 process.exitCode=finalPassed?0:1;
}
try{main()}catch(e){console.error('AUTO QA EVIDENCE: '+e.message);process.exitCode=2}
