// Static release candidate only. Preserve master bytes and require scoped browser QA.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join, relative, sep } from "node:path";
import sharp from "sharp";
import {packageIrrigationArt} from "./psl02-irrigation-art.mjs";
import {buildAssetScaleLab} from "./build-psl02-asset-scale-lab.mjs";

const root = resolve("experiments/pasirluyu-hd-vertical-slice/tester-lab");
const output = resolve(process.env.YZ_PSL02_OUTPUT || "dist-psl02-tester");
const requestedEvidence=process.env.YZ_PSL02_EVIDENCE_DIR;
const evidence=requestedEvidence?resolve(requestedEvidence):mkdtempSync(join(tmpdir(), "yz-psl02-optimized-"));
if(requestedEvidence){assert.ok(!existsSync(evidence),"Do not overwrite existing evidence directory");mkdirSync(evidence,{recursive:true});}
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const run = (file, args=[], env=process.env) => execFileSync(process.execPath,[file,...args],{stdio:"inherit",env,timeout:600000});
const manifestPath = resolve("game-assets/candidates/environments/psl02/production-masters/manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath,"utf8").replace(/^\uFEFF/,""));
const catalog = new Map(manifest.assets.map(a=>[a.assetId,a]));
const labPath = "lab/psl02/index.html";
const assetPath = "lab/psl02/assets/codex";
const propPattern = /const codexCandidateRows=(\[[^\r\n]+\]);/;
const materialPattern = /const codexSurfaceRows=(\[[^\r\n]+\]);/;
const originalHtml = readFileSync(join(root,labPath),"utf8");
const rows = JSON.parse(originalHtml.match(propPattern)[1]);
const surfaces = JSON.parse(originalHtml.match(materialPattern)[1]);
assert.equal(rows.length,54);
assert.equal(surfaces.length,10);
const allRows=[...rows,...surfaces];
for(const key of ["id","owner","file","sha256"])assert.equal(new Set(allRows.map(a=>a[key])).size,64);
let sha;
try{sha=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();}catch{
 sha=process.env.VERCEL_GIT_COMMIT_SHA;
}
assert.match(sha??"",/^[0-9a-f]{40}$/);
if(process.env.VERCEL_GIT_COMMIT_SHA)assert.equal(sha,process.env.VERCEL_GIT_COMMIT_SHA);
assert.ok(!existsSync(output),"Do not overwrite an existing candidate output");
function inventory(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  const p=join(dir,e.name);assert.ok(!e.isSymbolicLink(),"No symlinks");
  if(e.isDirectory())return inventory(p);
  assert.ok(e.isFile(),"Not a regular file");
  const rel=relative(root,p).split(sep).join("/");
  assert.match(rel,/^(?:index\.html|README\.md|\.gitattributes|lab\/[a-zA-Z0-9_./-]+\.(?:html|png|json))$/);
  assert.ok(!rel.split("/").includes(".."));
  return [p];
 });
}
const inputFiles=inventory(root);
assert.ok(inputFiles.length>60);
assert.deepEqual(readdirSync(join(root,assetPath)).sort(),allRows.map(a=>a.file).sort());
run("tests/game-hd-farm-assets.mjs");
run("tests/game-hd-farm-shared.mjs");
cpSync(root,output,{recursive:true,errorOnExist:true,force:false});
function alphaBounds(raw,w,h,threshold){
 let l=w,t=h,r=0,b=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(raw[(y*w+x)*4+3]>=threshold){
  l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
 }
 assert.ok(l<r&&t<b,"Empty alpha silhouette");
 return [l,t,r,b];
}
function visibleGeometry(row){
 const [l,t,r,b]=row.bounds,k=Math.min(row.maxW/(r-l),row.maxH/(b-t));
 return {w:(r-l)*k,h:(b-t)*k,k};
}
const records=[];
const optimized=[];
for(const row of rows){
 const source=readFileSync(join(root,assetPath,row.file));
 const asset=catalog.get(row.id);assert.ok(asset);
 assert.equal(hash(source),row.sha256);assert.equal(asset.sourceSHA256,row.sha256);
 const before=visibleGeometry(row);
 const long=Math.max(...row.canvas);
 const cap=Math.min(long,Math.max(128,Math.ceil(long*before.k*4)));
 const density=row.maxH/row.maxW>=4?3.5:2.5;
 const rasterCap=Math.min(cap,Math.max(64,Math.ceil(long*before.k*density)));
 const pixelBase=await sharp(source,{failOn:"error",limitInputPixels:4_000_000}).ensureAlpha().resize(rasterCap,rasterCap,{fit:"inside",withoutEnlargement:true,kernel:"nearest"}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
 const bytes=await sharp(pixelBase,{failOn:"error",limitInputPixels:4_000_000}).resize(cap,cap,{fit:"inside",withoutEnlargement:true,kernel:"nearest"}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
 const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(info.channels,4);
 const bounds=alphaBounds(data,info.width,info.height,row.alphaThreshold);
 const updated={...row,canvas:[info.width,info.height],bounds,sha256:hash(bytes)};
 const after=visibleGeometry(updated);
 assert.ok(Math.abs(before.w-after.w)<=1.5&&Math.abs(before.h-after.h)<=1.5,"Visible geometry changed: "+row.id);
 assert.ok(bytes.length<=source.length,"Runtime export larger than master: "+row.id);
 writeFileSync(join(output,assetPath,row.file),bytes);
 optimized.push(updated);
 records.push({id:row.id,owner:row.owner,file:row.file,sourceSHA256:row.sha256,runtimeSHA256:updated.sha256,sourceCanvas:row.canvas,runtimeCanvas:updated.canvas,runtimeBounds:bounds,sourceBytes:source.length,runtimeBytes:bytes.length});
}
const optimizedSurfaces=[];
for(const row of surfaces){
 const source=readFileSync(join(root,assetPath,row.file)),asset=catalog.get(row.id);assert.ok(asset);
 assert.equal(hash(source),row.sha256);assert.equal(asset.candidateSHA256,row.sha256);
 const materialBase=await sharp(source,{failOn:"error",limitInputPixels:4_000_000}).removeAlpha().toColourspace("srgb").resize(128,128,{fit:"inside",withoutEnlargement:true,kernel:"nearest"}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
 const {data,info}=await sharp(materialBase,{failOn:"error",limitInputPixels:4_000_000}).resize(256,256,{fit:"inside",kernel:"nearest"}).raw().toBuffer({resolveWithObject:true});
 assert.equal(info.channels,3);assert.equal(info.width,256);assert.equal(info.height,256);
 // Preserve opposite-edge equality after downsampling; average only the seam pixels.
 const w=info.width,h=info.height,pitch=w*3;
 for(let y=0;y<h;y++)for(let c=0;c<3;c++){const a=y*pitch+c,b=y*pitch+(w-1)*3+c;data[a]=data[b]=Math.round((data[a]+data[b])/2);}
 for(let x=0;x<pitch;x++){const a=x,b=(h-1)*pitch+x;data[a]=data[b]=Math.round((data[a]+data[b])/2);}
 const bytes=await sharp(data,{raw:{width:w,height:h,channels:3}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
 assert.ok(bytes.length<=source.length,"Runtime material larger than master: "+row.id);
 const updated={...row,canvas:[w,h],sha256:hash(bytes)};
 writeFileSync(join(output,assetPath,row.file),bytes);optimizedSurfaces.push(updated);
 records.push({id:row.id,owner:row.owner,file:row.file,sourceSHA256:row.sha256,runtimeSHA256:updated.sha256,sourceCanvas:row.canvas,runtimeCanvas:updated.canvas,sourceBytes:source.length,runtimeBytes:bytes.length});
}
assert.equal(new Set(records.map(a=>a.runtimeSHA256)).size,64,"Runtime files must remain independently owned");
const sourceBytes=records.reduce((n,r)=>n+r.sourceBytes,0);
const runtimeBytes=records.reduce((n,r)=>n+r.runtimeBytes,0);
assert.ok(runtimeBytes<=15*1024*1024,"64-asset transfer budget exceeded");
const fixtureRows=await packageIrrigationArt(output,catalog,resolve(manifestPath,".."));
const irrigationPattern=/const irrigationAssetRows=\[\];/;
assert.match(originalHtml,irrigationPattern);
const html=originalHtml.replace(irrigationPattern,"const irrigationAssetRows="+JSON.stringify(fixtureRows)+";").replace(propPattern,"const codexCandidateRows="+JSON.stringify(optimized)+";").replace(materialPattern,"const codexSurfaceRows="+JSON.stringify(optimizedSurfaces)+";");
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(m[1]);
writeFileSync(join(output,labPath),html);
await buildAssetScaleLab(output, resolve(manifestPath,".."), manifest.assets, rows, sha);
const report={schemaVersion:1,sourceSha:sha,scope:"anonymous static PSL-02 Tester, 64 Codex assets only; nearest-neighbor HD pixel-art candidate derivatives",sourceBytes,runtimeBytes,records,irrigationArt:fixtureRows};
writeFileSync(join(output,"lab/psl02/runtime-asset-manifest.json"),JSON.stringify(report,null,2)+"\n");
console.log("PSL02_RUNTIME_OPTIMIZATION="+JSON.stringify({sourceSha:sha,sourceBytes,runtimeBytes,files:records.length}));
run("scripts/deploy/smoke-psl02-evaluation.mjs",[evidence],{...process.env,YZ_PSL02_TESTER_ROOT:output,YZ_PSL02_PORTABLE_CHROMIUM:"1",PSL02_EVALUATION_BASE_URL:""});
const browserReport=JSON.parse(readFileSync(join(evidence,"psl02-evaluation.json"),"utf8"));
assert.equal(browserReport.status,"PASS");assert.equal(browserReport.externalRequests,0);assert.equal(browserReport.consoleErrors,0);assert.ok(browserReport.collision,"collision report must be included in Tester evidence");
for(const device of ["desktop","mobile","landscape"])assert.equal(browserReport[device]?.status,"PASS");
const inventoryPath=join(evidence,"psl02-map-asset-placement-inventory.json");
const mapInventory=JSON.parse(readFileSync(inventoryPath,"utf8"));
const repoPath=file=>relative(resolve("."),file).split(sep).join("/");
const runtimeById=new Map(records.map(record=>[record.id,record]));
const fileEvidence=(sourceFile,runtimeFile,expectedSourceHash)=>{
 const sourceAbs=resolve(sourceFile),runtimeAbs=resolve(runtimeFile),sourceBytes=readFileSync(sourceAbs),runtimeBytes=readFileSync(runtimeAbs);
 const sourceSHA256=hash(sourceBytes),runtimeSHA256=hash(runtimeBytes);
 if(expectedSourceHash)assert.equal(sourceSHA256,expectedSourceHash,"inventory source SHA256");
 return {sourceFile:repoPath(sourceAbs),sourceSHA256,runtimeFile:repoPath(runtimeAbs),runtimeSHA256,sourceBytes:sourceBytes.length,runtimeBytes:runtimeBytes.length};
};
const byOwner=new Map(mapInventory.codexCandidates.map(row=>[row.owner,row]));
const solidOwners=new Set(["yard-banana","river-rock","jasmine-yard","hibiscus-yard","bougainvillea-yard","low-shrub-west","flower-shrub-warung","fern-river","taro-river","reed-river","river-pebble","small-stone-west"]);
for(const row of mapInventory.codexCandidates){
 const asset=catalog.get(row.id),record=runtimeById.get(row.id);assert.ok(asset&&record,"candidate catalog/runtime record: "+row.id);
  const masterAbs=resolve(manifestPath,"..",asset.sourceFile),candidateAbs=resolve(root,assetPath,row.file);
 const masterHash=hash(readFileSync(masterAbs)),candidateHash=hash(readFileSync(candidateAbs));
  assert.equal(masterHash,asset.sourceSHA256);assert.equal(candidateHash,record.sourceSHA256,"Tester candidate input SHA256");
  assert.equal(row.sha256,record.runtimeSHA256,"Optimized candidate runtime SHA256");
 const runtimeAbs=join(output,assetPath,row.file),runtimeHash=hash(readFileSync(runtimeAbs));assert.equal(runtimeHash,record.runtimeSHA256);
 const [left,top,right,bottom]=row.alphaBounds,[width,height]=row.visibleWorldPx;
  row.paths={master:repoPath(masterAbs),candidate:repoPath(candidateAbs),testerInput:repoPath(candidateAbs),testerRuntime:repoPath(runtimeAbs)};
 row.hashes={master:masterHash,candidate:candidateHash,testerRuntime:runtimeHash};
 row.sourceCanvasPx=row.canvas;row.visibleBoundsPx=row.alphaBounds;row.visibleWorldPx=[width,height];
 row.scale={uniform:true,worldPxPerSourcePixel:width/Math.max(1,right-left),relativeWidthInTiles:width/20,relativeHeightInTiles:height/20,relativeHeightToA01:height/29,designWorldPx:[width*2,height*2],pivotRendererPx:[(left+right)/2,bottom]};
 row.pivot="bottom-center, world y foot anchor";row.rotationDegrees=0;row.zOrder="depth by foot anchor y; scenery sorted with player";
 row.collision=solidOwners.has(row.owner)?"alpha-mask foot collision near sprite base":"visual only; underlying authored tile rule unchanged";
 row.interactionTarget=mapInventory.interactionTargets.find(target=>target.id===row.owner)?.tile??null;
 row.renderCallsite=row.owner==="farm-bed"?"paintGardenBed()":"paintReviewProp() / drawReviewProp()";
 row.candidateDisposition=asset.status;
}
for(const row of mapInventory.surfaceMaterials){
 const asset=catalog.get(row.id),record=runtimeById.get(row.id);assert.ok(asset&&record,"surface catalog/runtime record: "+row.id);
 const masterAbs=resolve(manifestPath,"..",asset.sourceFile),candidateAbs=resolve(manifestPath,"..",asset.candidateFile);
 const masterHash=hash(readFileSync(masterAbs)),candidateHash=hash(readFileSync(candidateAbs));
  assert.equal(masterHash,asset.sourceSHA256);assert.equal(candidateHash,asset.candidateSHA256);assert.equal(candidateHash,record.sourceSHA256,"Tester material input SHA256");
  assert.equal(row.sha256,record.runtimeSHA256,"Optimized material runtime SHA256");
 const runtimeAbs=join(output,assetPath,row.file),runtimeHash=hash(readFileSync(runtimeAbs));assert.equal(runtimeHash,record.runtimeSHA256);
 row.paths={master:repoPath(masterAbs),candidate:repoPath(candidateAbs),testerInput:repoPath(join(root,assetPath,row.file)),testerRuntime:repoPath(runtimeAbs)};
 row.hashes={master:masterHash,candidate:candidateHash,testerRuntime:runtimeHash};
 row.periodTiles=row.period/20;row.periodDesignPx=row.period*2;
 row.renderCallsite=row.owner==="bridge"?"curve(D.deck) -> artMaterial('bridge')":row.owner==="footpath"?"paintConnectedFootpath() -> artMaterial('footpath')":"artMaterial('"+row.owner+"') in world surface renderer";
 row.zOrder="scene surface before depth-sorted objects and actor";row.collision="visual material; geometry/collision remains owned by scene data";
 row.ownerDisposition=asset.status;
}
for(const family of ["proceduralAssets","environmentAssets","characterFrames"]){
 for(const row of mapInventory.runtimeImages[family]){
  const evidence=fileEvidence(resolve(root,row.sourcePath),resolve(output,row.sourcePath),row.sha256);
  row.paths=evidence;row.sourceSHA256=evidence.sourceSHA256;row.runtimeSHA256=evidence.runtimeSHA256;
  const runtimeMeta=await sharp(resolve(output,row.sourcePath)).metadata();row.runtimeCanvasPx=[runtimeMeta.width,runtimeMeta.height];
 }
}
for(const row of mapInventory.runtimeImages.irrigationAssets){
 const fixture=fixtureRows.find(item=>item.id===row.id);assert.ok(fixture,"irrigation source record: "+row.id);
 const runtimeAbs=join(output,"lab/psl02/assets/irrigation",fixture.file);
 row.paths=fileEvidence(resolve(fixture.sourcePath),runtimeAbs,fixture.sourceSHA256);row.sourceSHA256=fixture.sourceSHA256;row.runtimeSHA256=fixture.sha256;
 const runtimeMeta=await sharp(runtimeAbs).metadata();row.runtimeCanvasPx=[runtimeMeta.width,runtimeMeta.height];
}
for(const object of mapInventory.authoredObjects){
 const x=object.tile[0],y=object.tile[1],[w,h]=object.footprintTiles;
 object.anchorRendererPx=[(x+w/2)*mapInventory.world.tilePx,(y+h)*mapInventory.world.tilePx-2];
 object.displayFootprintRendererPx=[w*mapInventory.world.tilePx,h*mapInventory.world.tilePx];
 object.displayFootprintDesignPx=object.displayFootprintRendererPx.map(value=>value*2);
 object.zDepthRendererPx=(y+h)*mapInventory.world.tilePx;
 object.rotationDegrees=0;
 object.interactionTarget=mapInventory.interactionTargets.find(target=>target.id===object.id)?.tile??null;
 object.collision=object.type==="building"?"authored rectangular blocking footprint":object.type==="water"?"authored service footprint plus sprite tap target":"authored object footprint; alpha-based sprite foot test where enabled";
 object.renderCallsite=mapInventory.runtimeImages.environmentAssets.some(row=>row.owner===object.id)?"paintEnvironmentObject() -> drawObject()":object.id==="faucet"||object.id==="tank"?"paintIrrigationFixture()/drawReviewProp()":"drawObject() -> drawReviewProp()/paintUtility()";
 object.visualAssets=[...mapInventory.codexCandidates.filter(row=>row.owner===object.id).map(row=>row.id),...mapInventory.runtimeImages.environmentAssets.filter(row=>row.owner===object.id).map(row=>row.file),...mapInventory.runtimeImages.proceduralAssets.filter(row=>row.owner===object.id).map(row=>row.file),...mapInventory.runtimeImages.irrigationAssets.filter(row=>row.id===object.id).map(row=>row.id)];
}
for(const zone of mapInventory.sceneryZones)for(const placement of zone.placements){
 const candidate=byOwner.get(placement.owner);placement.zDepthRendererPx=placement.worldPx[1];placement.rotationDegrees=0;
 placement.callsite=candidate?.renderCallsite??"renderer scenery/vegetation placement";
 placement.displayWorldPx=candidate?.visibleWorldPx??null;placement.collision=candidate?.collision??"none declared";
 placement.hotspot=null;
}
mapInventory.auditMetadata={candidateBranch:"codex/psl02-full-map-audit-20261208",baseHead:sha,sourceState:"working-tree candidate; not promoted",tileMapping:{rendererPx:20,designPx:40,scale:2},a01Mapping:{rendererVisiblePx:29,designVisiblePx:58,scale:2},candidateImageFamilies:{codex:mapInventory.codexCandidates.length,surfaces:mapInventory.surfaceMaterials.length,proceduralLoaded:mapInventory.runtimeImages.proceduralAssets.length,environment:mapInventory.runtimeImages.environmentAssets.length,characterFrames:mapInventory.runtimeImages.characterFrames.length,irrigation:mapInventory.runtimeImages.irrigationAssets.length},visualApproval:"PENDING_OWNER"};
browserReport.mapAssetInventory.inventoryFile=repoPath(inventoryPath);
browserReport.mapAssetInventory.auditFamilies=mapInventory.auditMetadata.candidateImageFamilies;
writeFileSync(inventoryPath,JSON.stringify(mapInventory,null,2)+"\n");
writeFileSync(join(output,"lab/psl02/build-evidence.json"),JSON.stringify({sourceSha:sha,status:"PASS",scope:"anonymous static candidate only; visual approval pending",game:browserReport.game,soil:browserReport.soil,placement:browserReport.placement,mapTraversal:browserReport.mapTraversal,mapAssetInventory:browserReport.mapAssetInventory,collision:browserReport.collision,desktop:browserReport.desktop,mobile:browserReport.mobile,landscape:browserReport.landscape,irrigation:browserReport.irrigation,irrigationNetwork:browserReport.irrigationNetwork,dynamicRiver:browserReport.dynamicRiver,westBoundary:browserReport.westBoundary,assetScaleLab:browserReport.assetScaleLab,externalRequests:0,consoleErrors:0,sourceBytes,runtimeBytes},null,2)+"\n");
console.log("PSL02_OPTIMIZED_TESTER=PASS; source="+sha);
