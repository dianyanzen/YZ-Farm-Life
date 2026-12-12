import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {dirname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync, spawnSync} from 'node:child_process';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const canonicalBaseCommit='f59f46d557fb27d506d301502e93532d0efcfe52';
const ref='HEAD';
const sceneRoot='experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02';
const mapRel=sceneRoot+'/index.html';
const output=resolve(root,process.argv[2]||'../YZ-ProjectLab-PSL02-HD-Docker-Package-20261212');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const shaText=value=>sha(Buffer.from(value,'utf8'));
if(git('rev-parse',canonicalBaseCommit+':'+mapRel)!=='94428204300733fc27576741c6adfb34e7a363f4')throw Error('Reviewed f59f46d5 canonical base blob is unavailable or changed.');
const mapFile=resolve(root,mapRel);
const sourceCommit=git('rev-parse','HEAD');
const mapPageBlob=git('rev-parse',ref+':'+mapRel);
const canonicalMapBytes=execFileSync('git',['show',ref+':'+mapRel],{cwd:root});
if(!(await readFile(mapFile)).equals(canonicalMapBytes))throw Error('Local Project Lab PSL-02 page differs from committed source. Commit the reviewed integration before packaging.');
try { if((await readdir(output)).length)throw Error('Output folder already contains files: '+output); }
catch(e){if(e.code!=='ENOENT')throw e;}
const diff=spawnSync('git',['diff','--quiet','HEAD','--',sceneRoot],{cwd:root});
if(diff.status!==0)throw Error('Project Lab PSL-02 scene has uncommitted source changes. Commit and rebuild for reproducibility.');
await mkdir(output,{recursive:true});
const list=execFileSync('git',['ls-tree','-r','-z','--name-only',ref,'--',sceneRoot],{cwd:root,encoding:'buffer'}).toString('utf8').split('\0').filter(Boolean);
if(!list.includes(mapRel))throw Error('Canonical scene index is missing from Git tree.');
const sceneOut=resolve(output,'lab','psl02');
const manifestFiles=[];
for(const rel of list){
  if(!rel.startsWith(sceneRoot+'/'))throw Error('Unexpected Git tree path: '+rel);
  const sub=rel.slice(sceneRoot.length+1);
  const source=resolve(root,rel);
  const destination=resolve(sceneOut,sub);
  if(destination!==sceneOut&&!destination.startsWith(sceneOut+sep))throw Error('Unsafe output path: '+sub);
  const bytes=await readFile(source);
  await mkdir(dirname(destination),{recursive:true});
  await writeFile(destination,bytes);
  manifestFiles.push({path:'lab/psl02/'+sub,bytes:bytes.length,sha256:sha(bytes)});
}
const treeSha=git('rev-parse',ref+':'+sceneRoot);
const mapHtmlSha=sha(await readFile(mapFile));
const sourceDirtyPaths=git('status','--porcelain','--',sceneRoot).split(/\r?\n/).filter(Boolean);
const workspaceDirtyFileCount=git('status','--porcelain').split(/\r?\n/).filter(Boolean).length;
const runtimeAssetIntegration=JSON.parse(await readFile(resolve(root,sceneRoot,'runtime-asset-integration.json'),'utf8'));
if(!runtimeAssetIntegration.assets?.some(a=>a.id==='banana-tree-v3.1')||!runtimeAssetIntegration.assets?.some(a=>a.id==='WAT-14-open')||!runtimeAssetIntegration.assets?.some(a=>a.id==='WAT-14-closed'))throw Error('Canonical runtime asset integration manifest is incomplete.');
const mechanics={
  model:git('rev-parse','HEAD:src/lib/game/model.ts'),
  farmRules:git('rev-parse','HEAD:src/lib/game/farm-rules.cjs'),
  farmProjection:git('rev-parse','HEAD:src/lib/game/farm-projection.mjs')
};
const fileIndexSha=shaText(JSON.stringify(manifestFiles));
const identityBase={
  sourceCommit,
  sourceDirty:workspaceDirtyFileCount>0,
  projectLabSourceDirty:sourceDirtyPaths.length>0,
  workspaceDirtyFileCount,
  sourceDirtyPaths,
  labSha:treeSha,
  projectLabBranch:git('branch','--show-current'),
  projectLabCommit:sourceCommit,
  canonicalBaseCommit,
  mapRevision:'psl02-living-map-f59f46d5-integrated-'+sourceCommit.slice(0,8),
  mapSourceCommit:sourceCommit,
  mapTreeSha:treeSha,
  mapPageGitBlob:mapPageBlob,
  mapPageSha256:mapHtmlSha,
  sceneId:'psl02-hd-living-map',
  renderer:'Project Lab PSL-02 Canvas 2D',
  grid:{columns:48,rows:24,tilePixels:40,worldPixels:[1920,960]},
  farmPlotCount:48,
  gameSha:mechanics.model,
  sharedLegacyMechanicsSources:mechanics,
  sharedLegacyMechanicsScope:'Crop rules and farm projection are embedded from shared sources; this scene retains its own HD map layout, world scale and collision. Full Legacy engine, NPC, save and interaction parity is not claimed.',
  sceneFileCount:manifestFiles.length,
  sceneFileIndexSha256:fileIndexSha,
  runtimeAssetIntegrationSha256:sha(await readFile(resolve(root,sceneRoot,'runtime-asset-integration.json'))),
  buildScope:'LOCAL_DOCKER_TESTER_ONLY',
  productionReplacement:false,
  ownerVisualApproval:false,
  dockerImage:'node@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f'
};
const identity={buildId:shaText(JSON.stringify(identityBase)),...identityBase};
const sceneManifest={
  schemaVersion:1,sceneId:identity.sceneId,mapRevision:identity.mapRevision,labSha:identity.labSha,
  sourceCommit:identity.sourceCommit,mapSourceCommit:identity.mapSourceCommit,renderer:identity.renderer,
  world:identity.grid,farmPlotCount:48,mapPageGitBlob:identity.mapPageGitBlob,mapPageSha256:identity.mapPageSha256,
  treeSha256:identity.mapTreeSha,treeFileIndexSha256:fileIndexSha,treeFiles:manifestFiles,
  canonicalBaseCommit,runtimeAssetIntegration,
  mechanicsScope:identity.sharedLegacyMechanicsScope,
  validation:{requiredCoreChecks:true,expectedFarmPlots:48,legacyFingerprintRejected:true}
};
await writeFile(resolve(output,'build-identity.json'),JSON.stringify(identity,null,2)+'\n');
await writeFile(resolve(output,'runtime-scene-manifest.json'),JSON.stringify(sceneManifest,null,2)+'\n');
console.log(JSON.stringify({output,buildId:identity.buildId,sourceCommit,canonicalBaseCommit,labSha:treeSha,mapPageGitBlob:mapPageBlob,sceneFileCount:list.length,bytes:manifestFiles.reduce((n,f)=>n+f.bytes,0)}));
