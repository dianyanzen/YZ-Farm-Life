import {readFileSync,writeFileSync} from 'node:fs';
const parse=(p)=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const manifest=parse('game-assets/candidates/environments/psl02/production-masters/manifest.json');
const html=readFileSync('experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html','utf8');
const props=JSON.parse(html.match(/const codexCandidateRows=(\[[^\r\n]+\]);/)[1]);
const surfaces=JSON.parse(html.match(/const codexSurfaceRows=(\[[^\r\n]+\]);/)[1]);
const selected=new Set([...props,...surfaces].map(x=>x.id));
const scale=parse('dist-psl02-tester/lab/psl02-scale-assets/catalog.json');
const scaleById=new Map(scale.assets.map(x=>[x.id,x]));
const groupPrefix={FRM:'01-FRM_HOM_SHD_LST',HOM:'01-FRM_HOM_SHD_LST',SHD:'01-FRM_HOM_SHD_LST',LST:'01-FRM_HOM_SHD_LST',WAT:'02-WAT_INF_TER_TLS',INF:'02-WAT_INF_TER_TLS',TER:'02-WAT_INF_TER_TLS',TLS:'02-WAT_INF_TER_TLS',VEG:'03-VEG_ANI_FX',ANI:'03-VEG_ANI_FX',FX:'03-VEG_ANI_FX',WRG:'04-WRG_DEC_INT',DEC:'04-WRG_DEC_INT',INT:'04-WRG_DEC_INT',PSL02:'05-PSL02'};
const rows=manifest.assets.map(a=>{
 const id=a.assetId, group=groupPrefix[id.split('-')[0]], sc=scaleById.get(id);
 return {assetId:id,ownerId:a.ownerId,name:a.name,sourceFile:a.sourceFile,sourceSHA256:a.sourceSHA256,provisionalScale:sc?{recommendedWorldPx:sc.recommended,basis:sc.basis,previewFile:sc.file,previewBounds:sc.bounds}:null,qa:{imageDecode:a.qa?.imageDecode,nativeRGBA:a.qa?.nativeRGBA,boundaryCheck:a.qa?.boundaryCheck,masterVisualReview:a.qa?.visualReview,runtimeScale:a.qa?.runtimeScale,desktopMobile:a.qa?.desktopMobile,ownerVisualApproval:a.qa?.ownerVisualApproval},testerPackage:selected.has(id),contactSheet:`evidence/psl02-audit-20261208/asset-sheets/${group}.png`,placementStatus:a.candidatePlacement?.status??'UNSPECIFIED',proposedTile:a.candidatePlacement?.proposedTile??null,footprintTiles:a.candidatePlacement?.footprintTiles??null,finalDisplaySizeWorldPx:a.candidatePlacement?.displaySizeWorldPx??null,finalFootAnchor:a.candidatePlacement?.footAnchor??null,finalZDepth:a.candidatePlacement?.zDepth??null,runtimeFile:a.runtimeFile??null,reviewDisposition:selected.has(id)?'TESTER_CANDIDATE; TECHNICAL QA AVAILABLE; FINAL SCALE/ART APPROVAL PENDING':'VISUALLY TRIAGED; OUTDOOR PLACEMENT/SCALE/OWNER UNASSIGNED'};
});
const result={schemaVersion:1,scope:'251 isolated PSL-02 production-master candidates; initial visual triage and provisional scale comparison; not production approval',sourceManifest:'game-assets/candidates/environments/psl02/production-masters/manifest.json',sourceCommit:'feb25a54a6d09799c961bd4154053940a9728e1e',testedCandidateAssetIds:[...selected],counts:{total:rows.length,selectedInStaticTester:selected.size,finalRuntimeFileAssigned:rows.filter(x=>x.runtimeFile).length,placementReviewRequired:rows.filter(x=>x.placementStatus==='REVIEW_REQUIRED').length,unresolvedNoRuntimeSlot:rows.filter(x=>x.placementStatus==='UNRESOLVED_NO_RUNTIME_SLOT').length,provisionalScaleEntries:rows.filter(x=>x.provisionalScale!==null).length,finalScaleAssigned:rows.filter(x=>x.finalDisplaySizeWorldPx!==null).length,ownerApprovalPending:rows.filter(x=>x.qa.ownerVisualApproval==='PENDING').length},assets:rows};
writeFileSync('docs/game-dev/PSL02_ASSET_DISPOSITION_20261208.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result.counts));
