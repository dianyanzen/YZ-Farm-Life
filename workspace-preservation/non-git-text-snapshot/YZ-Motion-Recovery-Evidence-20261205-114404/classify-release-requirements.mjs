import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {expectedMotionSlots,inspectMotionPixels} from './scripts/game-assets/motion-frame-contract.mjs';
import {decodeMotionPng} from './scripts/game-assets/motion-png.mjs';
import {fidelityState} from './scripts/game-assets/asset-preservation.mjs';
const cat=name=>JSON.parse(readFileSync(join('game-assets/catalog',name+'.json'),'utf8'));
const hash=(bytes,alg='sha256')=>createHash(alg).update(bytes).digest('hex');
const fileHash=path=>path&&existsSync(path)?hash(readFileSync(path)):null;
const blob=bytes=>hash(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1');
const slotMap=expectedMotionSlots();
const plan=cat('motion-frame-plan').slots;
assert.deepEqual(plan,slotMap);
const a01=new Map(cat('yanzen-a01-normalized-motion-qa').entries.map(row=>[row.assetId,row]));
const npc=new Map(cat('npc-motion-candidates').candidates.map(row=>[row.assetId,row]));
const motion=[];
for(const slot of slotMap){
 const sourceExists=existsSync(slot.sourceFile), runtimeExists=existsSync(slot.runtimeFile);
 if(sourceExists&&runtimeExists)continue;
 const isA01=slot.ownerId==='legacy:A01';
 const candidate=(isA01?a01:npc).get(slot.assetId);
 if(!candidate||!existsSync(candidate.sourcePath)){
  motion.push({assetId:slot.assetId,sourceExists,runtimeExists,primary:'Missing source'});
  continue;
 }
 const sourceVerified=fileHash(candidate.sourcePath)===(isA01?candidate.sourceSHA256:candidate.sha256);
 const exportPath=isA01?candidate.normalizedPath:join(process.env.YZ_NPC_QA,'npc-'+slot.ownerId.slice(7).toLowerCase()+'-basic-'+slot.direction+'-'+slot.frameIndex+'.png');
 const row={assetId:slot.assetId,sourceExists,runtimeExists,candidateSource:candidate.sourcePath,candidateStatus:candidate.status,sourceVerified,candidateExport:exportPath};
 if(!existsSync(exportPath)){
  motion.push({...row,primary:'Missing generated output'});
  continue;
 }
 const bytes=readFileSync(exportPath);
 const exportVerified=isA01?blob(bytes)===candidate.normalizedGitBlobSha:hash(bytes)===candidate.qaExportSHA256;
 let errors=[];
 try{
  const decoded=decodeMotionPng(bytes,slot);
  errors=inspectMotionPixels(slot,decoded.width,decoded.height,decoded.rgba).errors;
 }catch(error){errors=[error.message];}
 const recordedErrors=isA01?candidate.technicalErrors:[];
 const primary=!sourceVerified||!exportVerified||errors.length||recordedErrors.length?
  'Incompatible candidate':'Existing but not integrated';
 motion.push({...row,exportVerified,errors,recordedErrors,primary,
  additional:['Missing validation evidence',...(isA01?['Historical contract requiring verified migration']:[])],
  runtimeApproved:candidate.runtimeApproved});
}
assert.equal(motion.length,132);
const registry=cat('atomic-assets');
const reviews=new Map(cat('visual-reviews').reviews.map(item=>[item.path,item]));
const fidelity=[...registry.assets,...registry.imports.flatMap(name=>cat(name.replace(/\.json$/,'')).assets)].map(asset=>{
 const review=reviews.get(asset.sourceFile);
 const f=review?.fidelity;
 const originalHash=fileHash(f?.originalPath);
 return {assetId:asset.assetId,path:asset.sourceFile,sourceExists:existsSync(asset.sourceFile),
  originalPath:f?.originalPath,originalExists:!!originalHash,originalSHA256Recorded:!!f?.originalSHA256,
  decision:f?.decision,status:fidelityState(asset,review,fileHash(asset.sourceFile),originalHash),
  primary:'Missing validation evidence'};
});
assert.equal(fidelity.length,21);
const summary={};
for(const row of motion){
 const family=row.assetId.startsWith('motion:A01/')?row.assetId.split('/')[1]:'NPC basic';
 const key=family+' / '+row.primary;
 summary[key]=(summary[key]||0)+1;
}
const result={motion, summary,fidelity};
writeFileSync(join(process.env.YZ_MOTION_EVIDENCE,'release-requirements.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({summary,sourceHashMatches:motion.filter(x=>x.sourceVerified).length,exportHashMatches:motion.filter(x=>x.exportVerified).length,
 bothCanonicalPathsMissing:motion.filter(x=>!x.sourceExists&&!x.runtimeExists).length,fidelityStatus:[...new Set(fidelity.map(x=>x.status))],
 decisions:[...new Set(fidelity.map(x=>x.decision))],originalsPresent:fidelity.filter(x=>x.originalExists).length,
 originalShaRecorded:fidelity.filter(x=>x.originalSHA256Recorded).length},null,2));
