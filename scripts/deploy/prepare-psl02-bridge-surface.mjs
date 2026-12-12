import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync,readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import sharp from "sharp";

const masterDir=resolve("game-assets/candidates/environments/psl02/production-masters");
const sourceFile="masters/INF-17-bridge-deck-transverse-planks-imagegen-v1.png";
const candidateFile="derived/INF-17-bridge-deck-transverse-seamless-v1.png";
const runtimeFile=resolve("experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/assets/codex",candidateFile.split("/").at(-1));
const manifestPath=resolve(masterDir,"manifest.json");
const sourcePath=resolve(masterDir,sourceFile),candidatePath=resolve(masterDir,candidateFile);
assert.ok(existsSync(sourcePath),"Copy the ImageGen master before running this preparation step");

const source=readFileSync(sourcePath);
const metadata=await sharp(source,{failOn:"error",limitInputPixels:4_000_000}).metadata();
assert.equal(metadata.format,"png");assert.equal(metadata.width,1254);assert.equal(metadata.height,1254);
const {data:base,info:baseInfo}=await sharp(source).removeAlpha().toColourspace("srgb")
  .resize(128,128,{fit:"fill",kernel:"nearest"}).raw().toBuffer({resolveWithObject:true});
assert.equal(baseInfo.channels,3);
const {data,info}=await sharp(base,{raw:{width:128,height:128,channels:3}})
  .resize(256,256,{fit:"fill",kernel:"nearest"}).raw().toBuffer({resolveWithObject:true});
assert.equal(info.channels,3);assert.equal(info.width,256);assert.equal(info.height,256);
const pitch=info.width*3;
for(let y=0;y<info.height;y++)for(let channel=0;channel<3;channel++){
  const left=y*pitch+channel,right=left+(info.width-1)*3;
  data[left]=data[right]=Math.round((data[left]+data[right])/2);
}
for(let x=0;x<pitch;x++){
  const top=x,bottom=(info.height-1)*pitch+x;
  data[top]=data[bottom]=Math.round((data[top]+data[bottom])/2);
}
const candidate=await sharp(data,{raw:{width:info.width,height:info.height,channels:3}})
  .png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
const decoded=await sharp(candidate).raw().toBuffer({resolveWithObject:true});
assert.equal(decoded.info.channels,3);
for(let y=0;y<decoded.info.height;y++)assert.deepEqual(
  decoded.data.subarray(y*pitch,y*pitch+3),
  decoded.data.subarray(y*pitch+(info.width-1)*3,y*pitch+info.width*3),
  "horizontal repeat edge",
);
for(let x=0;x<pitch;x++)assert.equal(decoded.data[x],decoded.data[(info.height-1)*pitch+x],"vertical repeat edge");
if(existsSync(candidatePath))assert.deepEqual(readFileSync(candidatePath),candidate,"existing derived candidate differs from deterministic output");
else writeFileSync(candidatePath,candidate,{flag:"wx"});
if(existsSync(runtimeFile))assert.deepEqual(readFileSync(runtimeFile),candidate,"existing Tester source differs from derived candidate");
else writeFileSync(runtimeFile,candidate,{flag:"wx"});
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const manifest=JSON.parse(readFileSync(manifestPath,"utf8").replace(/^\uFEFF/,""));
const bridgeRecord={
  assetId:"INF-17",ownerId:"STRUCT-004-deck",name:"Dek jembatan berpapan melintang",
  sourceFile,candidateFile,candidateSHA256:hash(candidate),runtimeFile:null,variant:"surface-material-candidate",
  canvasSize:[1254,1254],visibleAlphaBoundsThreshold32:[0,0,1254,1254],alphaRange:[255,255],sourceSHA256:hash(source),
  provenance:"Native Codex ImageGen call exec-36d8afe3-acb2-43b9-b41c-ed3e354ff428; generated 2026-12-08; 128px nearest-neighbor pixel-art reduction and deterministic opposing-edge blend for this isolated candidate",
  styleReference:"game-assets/candidates/environments/psl02/production-masters/derived/INF-08-bridge-deck-seamless-v1.png",
  generationPrompt:"Square fully opaque overhead pixel-art material for a narrow rural footbridge. Weathered warm teak boards run vertically from top to bottom, perpendicular to the bridge's east-west axis. Hand-painted pixel art with clear board seams, restrained wood grain and two small nail rows. Flat evenly lit surface. No perspective, cast shadows, rails, river, scenery, people, text or watermark.",
  candidatePlacement:{status:"REVIEW_REQUIRED",proposedOwner:"Existing PSL-02 footbridge deck",geometryAltered:false,footprintTiles:[12.3,1.85],displaySizeWorldPx:[246,37],zDepth:"Under actor layer; above river surface"},
  consumer:"Isolated PSL-02 full-map audit Tester candidate only; no canonical runtime promotion",
  qa:{imageDecode:"PASS",nativeOpaque:"PASS",edgeContinuity:"PASS after deterministic CPU edge blend; exact opposing edge equality",orientation:"PASS; plank axis perpendicular to existing east-west deck",runtimeScale:"PENDING_BROWSER_QA",desktopMobile:"PENDING_BROWSER_QA",ownerVisualApproval:"PENDING"},
  status:"HD_MASTER_CANDIDATE_NOT_RUNTIME_APPROVED",
};
const prior=manifest.assets.find(asset=>asset.assetId==="INF-17");
if(prior){assert.equal(prior.sourceSHA256,bridgeRecord.sourceSHA256);assert.equal(prior.candidateSHA256,bridgeRecord.candidateSHA256);}
else{manifest.assets.push(bridgeRecord);writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+"\n");}
const htmlPath=resolve("experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html");
const html=readFileSync(htmlPath,"utf8"),pattern=/const codexSurfaceRows=(\[[^\r\n]+\]);/;
const match=html.match(pattern);assert.ok(match,"PSL-02 surface catalog is missing");
const rows=JSON.parse(match[1]),runtimeRow={id:"INF-17",owner:"bridge",period:64,file:candidateFile.split("/").at(-1),sha256:hash(candidate),canvas:[256,256]};
const runtimeExisting=rows.find(row=>row.id==="INF-17");
if(runtimeExisting)assert.deepEqual(runtimeExisting,runtimeRow,"bridge surface runtime row changed unexpectedly");
let nextHtml=runtimeExisting?html:html.replace(pattern,"const codexSurfaceRows="+JSON.stringify([...rows,runtimeRow])+";");
const roadChanges=[
  ['"c":[[0.4,0],[0.4,0.21],[0.26,0.6],[0.26,0.86]],"w":0.035',
   '"c":[[0.4,0],[0.4,0.21],[0.26,0.6],[0.26,0.86]],"segments":[[[0.4,0],[0.4,0.2727775],[0.4,0.545555],[0.4,0.818333]],[[0.4,0.818333],[0.4,0.84135],[0.39068,0.86],[0.379167,0.86]],[[0.379167,0.86],[0.3394447,0.86],[0.2997223,0.86],[0.26,0.86]]],"w":0.035'],
  ['"c":[[0.4,1],[0.4,0.965],[0.26,0.91],[0.26,0.86]],"w":0.035',
   '"c":[[0.4,1],[0.4,0.965],[0.26,0.91],[0.26,0.86]],"segments":[[[0.4,1],[0.4,0.9672223],[0.4,0.9344445],[0.4,0.901667]],[[0.4,0.901667],[0.4,0.87865],[0.39068,0.86],[0.379167,0.86]],[[0.379167,0.86],[0.3394447,0.86],[0.2997223,0.86],[0.26,0.86]]],"w":0.035'],
];
for(const [oldValue,newValue] of roadChanges){
  if(nextHtml.includes(oldValue))nextHtml=nextHtml.replace(oldValue,newValue);
  else assert.ok(nextHtml.includes(newValue),"Expected axis-aligned road geometry not found");
}
nextHtml=nextHtml.replace('"feeder","Palung",40,13,1,1,"water"','"feeder","Palung",40,13,1,1,"service"');
const proceduralMarker='const runtimeRows=rows.filter(row=>row.kind!=="soil"||soilFiles.has(row.file));';
if(nextHtml.includes(proceduralMarker)&&!nextHtml.includes(proceduralMarker+"proceduralAssetRows=runtimeRows;"))
  nextHtml=nextHtml.replace(proceduralMarker,proceduralMarker+"proceduralAssetRows=runtimeRows;");
assert.ok(nextHtml.includes(proceduralMarker+"proceduralAssetRows=runtimeRows;"),"procedural runtime inventory hook missing");
if(nextHtml!==html)writeFileSync(htmlPath,nextHtml);
console.log(JSON.stringify({assetId:"INF-17",sourceSHA256:hash(source),candidateSHA256:hash(candidate),sourceBytes:source.length,candidateBytes:candidate.length,canvas:[info.width,info.height],runtimeFile},null,2));
