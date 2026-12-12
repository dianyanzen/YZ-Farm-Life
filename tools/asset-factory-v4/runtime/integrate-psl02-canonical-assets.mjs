import {createHash} from 'node:crypto';
import {copyFile,readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const lab=resolve(root,'experiments/pasirluyu-hd-vertical-slice/tester-lab/lab');
const scene=resolve(lab,'psl02');
const sourceV31=resolve(lab,'asset-worker-v2/banana-tree-v3-1');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const equal=async(file,expected)=>{try{return hash(await readFile(file))===expected}catch(e){if(e.code==='ENOENT')return false;throw e}};
const outputs=[
  {source:'master/banana-tree-v3-1-master.blend',target:'assets/banana-tree-v3-1/master/banana-tree-v3-1-master.blend',sha256:'6cea86da1c70e7e36133e31d70a3c71918497c9a44964e974e88db65b0257989'},
  {source:'master/banana-tree-v3-1-master.glb',target:'assets/banana-tree-v3-1/master/banana-tree-v3-1-master.glb',sha256:'dd0d85e7ea170586b8265449152fd685b37c7cb34c83210bbeef4b1ceccedf6d'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-000.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-000.png',sha256:'6255fe6945011f2401bb5daab982380e710a544d1d4c23fc79ec2e253cabe13a',bounds:[142,138,901,897]},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-045.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-045.png',sha256:'d9db8b9ef42c3826bea67e727ce344673da5eb39604834878d9acf254d697b4a'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-090.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-090.png',sha256:'04d12556b771cd6b499228fd761d19243a471e9149f5ae85481d8088f00fc92d'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-135.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-135.png',sha256:'1a5938355d95816efc25776949f3f9fdde0e58e7162199089c10b63246d2b463'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-180.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-180.png',sha256:'0ded0f74fa588dc0172b31588bc05f3569e51b43ac3c50068966fd107b031582'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-225.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-225.png',sha256:'2da0ab15a553b60fcebdad86cf1023a7aeb3107a324a4bb1b752fbd337ea017d'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-270.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-270.png',sha256:'be3270260a165bd5e7c9c22afa6aafdee0309678c82874cda6faf8772fbb6ada'},
  {source:'renders/runtime-hd-final/banana-tree-v3-1-final-angle-315.png',target:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-315.png',sha256:'9c820337f478bccfa831d773fe986c4fa79d82254c65f6d406f59d2856201721'}
];
for(const item of outputs){
  const dest=resolve(scene,item.target);
  if(!(await equal(dest,item.sha256))){
    const src=resolve(sourceV31,item.source);
    if(!(await equal(src,item.sha256)))throw Error('Missing or altered existing V3.1 source artifact: '+src);
    await mkdir(dirname(dest),{recursive:true});await copyFile(src,dest);
  }
  if(!(await equal(dest,item.sha256)))throw Error('V3.1 copied asset SHA mismatch: '+dest);
}
const files={
  'assets/codex/WAT-14-faucet-closed-imagegen.png':'d7ada2c910abf885cd95e9cd78555a7f0324156334d78eddae5cc585f53d613d',
  'assets/codex/WAT-14-faucet-open-imagegen.png':'e1de36e029bb2898787360deb07178c3f11fa9b94f12974b3131872a7c3e7194',
  'assets/codex/FRM-09-seedling-nursery.png':'1ddf6e97a69026fbe4954dbe441ff444354608233349b8b92b51e30b2d37faf1'
};
for(const [rel,want] of Object.entries(files))if(!(await equal(resolve(scene,rel),want)))throw Error('Required PSL-02 candidate asset missing or changed: '+rel);
const mapFile=resolve(scene,'index.html');
let html=await readFile(mapFile,'utf8');
const oldBanana='{"id":"VEG-01-v2","owner":"banana","file":"VEG-01-mature-banana-plant-imagegen-v2.png","sha256":"1e846ec9f95efccb5c1bd02905c4c3812b11753fa4ddc06a83160ea67db6fd1c","canvas":[1199,1312],"bounds":[9,8,1171,1300],"maxW":44,"maxH":60,"alphaThreshold":32}';
const previousBanana='{"id":"banana-tree-v3.1","owner":"banana","file":"banana-tree-v3-1-final-angle-000.png","sha256":"6255fe6945011f2401bb5daab982380e710a544d1d4c23fc79ec2e253cabe13a","canvas":[1024,1024],"bounds":[142,138,901,897],"maxW":60,"maxH":60,"alphaThreshold":32}';
const newBanana='{"id":"banana-tree-v3.1","owner":"banana","file":"banana-tree-v3-1-final-angle-000.png","url":"/lab/psl02/assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-000.png","sha256":"6255fe6945011f2401bb5daab982380e710a544d1d4c23fc79ec2e253cabe13a","canvas":[1024,1024],"bounds":[142,138,901,897],"maxW":60,"maxH":60,"alphaThreshold":32}';
if(html.includes(oldBanana)){
  if(html.split(oldBanana).length!==2)throw Error('Expected one active VEG-01-v2 banana row.');
  html=html.replace(oldBanana,newBanana);
}else if(html.includes(previousBanana))html=html.replace(previousBanana,newBanana);
else if(!html.includes(newBanana))throw Error('Map has neither the reviewed V2 banana row nor the expected V3.1 runtime row.');
const empty='const irrigationAssetRows=[];';
const wired='const irrigationAssetRows=[{"id":"closed","file":"WAT-14-faucet-closed-imagegen.png","sha256":"d7ada2c910abf885cd95e9cd78555a7f0324156334d78eddae5cc585f53d613d","canvas":[1312,1199]},{"id":"open","file":"WAT-14-faucet-open-imagegen.png","sha256":"e1de36e029bb2898787360deb07178c3f11fa9b94f12974b3131872a7c3e7194","canvas":[1312,1199]}];';
if(html.includes(empty)){
  if(html.split(empty).length!==2)throw Error('Expected one irrigation asset list.');
  html=html.replace(empty,wired);
}else if(!html.includes(wired))throw Error('Map irrigation source list is not in expected empty or integrated state.');
const oldFetch='fetch("/lab/psl02/assets/irrigation/"+row.file';
const newFetch='fetch("/lab/psl02/assets/codex/"+row.file';
if(html.includes(oldFetch)){if(html.split(oldFetch).length!==2)throw Error('Unexpected irrigation fetch occurrence count.');html=html.replace(oldFetch,newFetch);}
else if(!html.includes(newFetch))throw Error('Irrigation asset loader URL has drifted.');
const candidateLoaderStart=html.indexOf('async function decodeCodexBatch');
if(candidateLoaderStart<0)throw Error('Codex candidate decoder is missing.');
const candidateLoader=html.slice(candidateLoaderStart);
const oldCandidateFetch='fetch("/lab/psl02/assets/codex/"+row.file';
const newCandidateFetch='fetch(row.url||"/lab/psl02/assets/codex/"+row.file';
if(candidateLoader.includes(oldCandidateFetch)){if(candidateLoader.split(oldCandidateFetch).length!==2)throw Error('Expected one generic candidate fetch path.');html=html.slice(0,candidateLoaderStart)+candidateLoader.replace(oldCandidateFetch,newCandidateFetch);}
else if(!candidateLoader.includes(newCandidateFetch))throw Error('Codex candidate fetch path has drifted.');
if(html!==await readFile(mapFile,'utf8').then(x=>x.toString()))await writeFile(mapFile,html);
const manifest={
  schemaVersion:1,
  source:{canonicalBaseBranch:'codex/psl02-living-map-20261208',canonicalBaseCommit:'f59f46d557fb27d506d301502e93532d0efcfe52',sceneId:'psl02-hd-living-map'},
  productionReplacement:false,
  ownerVisualApproval:false,
  assets:[
    {id:'banana-tree-v3.1',function:'mature banana tree',mapObject:'banana',grid:{tile:[43,4],footprint:[1,1]},runtime:{file:'assets/banana-tree-v3-1/runtime-hd/banana-tree-v3-1-final-angle-000.png',cameraAngleDegrees:0,canvasPixels:[1024,1024],alphaBoundsPixels:[142,138,901,897],maxVisibleSizeWorldPixels:[60,60],sha256:'6255fe6945011f2401bb5daab982380e710a544d1d4c23fc79ec2e253cabe13a'},master:{blend:'assets/banana-tree-v3-1/master/banana-tree-v3-1-master.blend',blendSha256:'6cea86da1c70e7e36133e31d70a3c71918497c9a44964e974e88db65b0257989',glb:'assets/banana-tree-v3-1/master/banana-tree-v3-1-master.glb',glbSha256:'dd0d85e7ea170586b8265449152fd685b37c7cb34c83210bbeef4b1ceccedf6d'},directionalRenderCount:8,visualApproval:'pending owner review'},
    {id:'FRM-09',function:'seedling nursery',mapObject:'nursery',grid:{tile:[7,6],footprint:[1,1]},runtime:{file:'assets/codex/FRM-09-seedling-nursery.png',sha256:files['assets/codex/FRM-09-seedling-nursery.png'],canvasPixels:[1254,1254],maxVisibleSizeWorldPixels:[18,16]},status:'existing canonical f59 row retained and SHA-verified'},
    {id:'WAT-14-closed',function:'irrigation faucet closed visual state',mapObject:'faucet',grid:{tile:[11,12],footprint:[1,1]},runtime:{file:'assets/codex/WAT-14-faucet-closed-imagegen.png',sha256:files['assets/codex/WAT-14-faucet-closed-imagegen.png'],canvasPixels:[1312,1199],socketPixels:[854,1030],scale:.019}},
    {id:'WAT-14-open',function:'irrigation faucet open visual state with water stream',mapObject:'faucet',grid:{tile:[11,12],footprint:[1,1]},runtime:{file:'assets/codex/WAT-14-faucet-open-imagegen.png',sha256:files['assets/codex/WAT-14-faucet-open-imagegen.png'],canvasPixels:[1312,1199],socketPixels:[854,1041],scale:.019},stateDrivenBy:'shared irrigation toggle'}
  ],
  sceneGeometryPolicy:'HD PSL-02 map grid, object placement, pivots and collision remain authoritative; Legacy coordinates are not imported.',
  assessment:'Runtime integration candidate; visual review required. Canvas 2D uses fixed-angle render from the existing 3D master because the game camera does not rotate. The GLB and BLEND masters are preserved alongside eight directional renders.'
};
await writeFile(resolve(scene,'runtime-asset-integration.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({scene:scene,assetCount:manifest.assets.length,masterArtifacts:outputs.length,bananaRowIntegrated:html.includes(newBanana),irrigationStates:2}));
