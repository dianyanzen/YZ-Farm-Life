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
const evidence = mkdtempSync(join(tmpdir(), "yz-psl02-optimized-"));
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
assert.equal(rows.length,51);
assert.equal(surfaces.length,9);
const allRows=[...rows,...surfaces];
for(const key of ["id","owner","file","sha256"])assert.equal(new Set(allRows.map(a=>a[key])).size,60);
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
  assert.match(rel,/^(?:index\.html|README\.md|\.gitattributes|lab\/[a-zA-Z0-9_./-]+\.(?:html|png|webp|json))$/);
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
 const bytes=await sharp(source,{failOn:"error",limitInputPixels:4_000_000}).ensureAlpha().resize(cap,cap,{fit:"inside",withoutEnlargement:true,kernel:"lanczos3"}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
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
 const {data,info}=await sharp(source,{failOn:"error",limitInputPixels:4_000_000}).removeAlpha().toColourspace("srgb").resize(256,256,{fit:"inside",withoutEnlargement:true,kernel:"lanczos3"}).raw().toBuffer({resolveWithObject:true});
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
assert.equal(new Set(records.map(a=>a.runtimeSHA256)).size,60,"Runtime files must remain independently owned");
const sourceBytes=records.reduce((n,r)=>n+r.sourceBytes,0);
const runtimeBytes=records.reduce((n,r)=>n+r.runtimeBytes,0);
assert.ok(runtimeBytes<=15*1024*1024,"60-asset transfer budget exceeded");
const fixtureRows=await packageIrrigationArt(output,catalog,resolve(manifestPath,".."));
const irrigationPattern=/const irrigationAssetRows=(\[[^\r\n]+\]);/;
assert.match(originalHtml,irrigationPattern);
const html=originalHtml.replace(irrigationPattern,"const irrigationAssetRows="+JSON.stringify(fixtureRows)+";").replace(propPattern,"const codexCandidateRows="+JSON.stringify(optimized)+";").replace(materialPattern,"const codexSurfaceRows="+JSON.stringify(optimizedSurfaces)+";");
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(m[1]);
writeFileSync(join(output,labPath),html);
await buildAssetScaleLab(output, resolve(manifestPath,".."), manifest.assets, rows, sha);
const report={schemaVersion:1,sourceSha:sha,scope:"anonymous static PSL-02 Tester, 60 Codex assets only",sourceBytes,runtimeBytes,records,irrigationArt:fixtureRows};
writeFileSync(join(output,"lab/psl02/runtime-asset-manifest.json"),JSON.stringify(report,null,2)+"\n");
console.log("PSL02_RUNTIME_OPTIMIZATION="+JSON.stringify({sourceSha:sha,sourceBytes,runtimeBytes,files:records.length}));
run("scripts/deploy/smoke-psl02-evaluation.mjs",[evidence],{...process.env,YZ_PSL02_TESTER_ROOT:output,YZ_PSL02_PORTABLE_CHROMIUM:"1",PSL02_EVALUATION_BASE_URL:""});
const browserReport=JSON.parse(readFileSync(join(evidence,"psl02-evaluation.json"),"utf8"));
assert.equal(browserReport.status,"PASS");assert.equal(browserReport.externalRequests,0);assert.equal(browserReport.consoleErrors,0);assert.ok(browserReport.collision,"collision report must be included in Tester evidence");
for(const device of ["desktop","mobile","landscape"])assert.equal(browserReport[device]?.status,"PASS");
writeFileSync(join(output,"lab/psl02/build-evidence.json"),JSON.stringify({sourceSha:sha,status:"PASS",scope:"anonymous static candidate only; visual approval pending",game:browserReport.game,soil:browserReport.soil,placement:browserReport.placement,collision:browserReport.collision,desktop:browserReport.desktop,mobile:browserReport.mobile,landscape:browserReport.landscape,irrigation:browserReport.irrigation,irrigationNetwork:browserReport.irrigationNetwork,dynamicRiver:browserReport.dynamicRiver,westBoundary:browserReport.westBoundary,assetScaleLab:browserReport.assetScaleLab,externalRequests:0,consoleErrors:0,sourceBytes,runtimeBytes},null,2)+"\n");
console.log("PSL02_OPTIMIZED_TESTER=PASS; source="+sha);
