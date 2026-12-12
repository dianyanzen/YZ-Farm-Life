import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {inflateSync} from "node:zlib";

const root=new URL("../",import.meta.url);
const lab="experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/";
const master="game-assets/candidates/environments/psl02/production-masters/";
const read=path=>readFileSync(new URL(path,root));
const html=read(lab+"index.html").toString("utf8");
const rows=JSON.parse(html.match(/const codexCandidateRows=(\[[^\r\n]+\]);/)[1]);
const manifest=JSON.parse(read(master+"manifest.json").toString("utf8").replace(/^\uFEFF/,""));
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
assert.equal(rows.length,54);
for(const key of ["id","owner","file","sha256"])assert.equal(new Set(rows.map(r=>r[key])).size,54,key+" must be unique");
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
function decodeAlpha(bytes,threshold){
 assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
 assert.equal(bytes.readUInt32BE(8),13);assert.equal(bytes.toString("ascii",12,16),"IHDR");
 const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
 assert.ok(w>0&&h>0&&w*h<=4_000_000);assert.deepEqual([...bytes.subarray(24,29)],[8,6,0,0,0]);
 const chunks=[];let ended=false;
 for(let p=8;p+12<=bytes.length;){
  const n=bytes.readUInt32BE(p),type=bytes.toString("ascii",p+4,p+8);
  assert.ok(p+12+n<=bytes.length);if(type==="IDAT")chunks.push(bytes.subarray(p+8,p+8+n));
  p+=12+n;if(type==="IEND"){assert.equal(p,bytes.length);ended=true;break;}
 }
 assert.ok(ended&&chunks.length>0);
 const pitch=w*4,raw=inflateSync(Buffer.concat(chunks),{maxOutputLength:(pitch+1)*h});
 assert.equal(raw.length,(pitch+1)*h);
 let prev=new Uint8Array(pitch),curr=new Uint8Array(pitch),bounds=[w,h,0,0],min=255,max=0;
 for(let y=0;y<h;y++){
  const off=y*(pitch+1),filter=raw[off];assert.ok(filter<=4);
  for(let x=0;x<pitch;x++){
   const l=x>=4?curr[x-4]:0,u=prev[x],ul=x>=4?prev[x-4]:0;
   curr[x]=(raw[off+1+x]+(filter===0?0:filter===1?l:filter===2?u:filter===3?(l+u)>>1:paeth(l,u,ul)))&255;
   if(x%4===3){const alpha=curr[x],px=x>>2;min=Math.min(min,alpha);max=Math.max(max,alpha);
    if(alpha>=threshold){bounds[0]=Math.min(bounds[0],px);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],px+1);bounds[3]=Math.max(bounds[3],y+1);}}
  }
  [prev,curr]=[curr,prev];
 }
 return {canvas:[w,h],bounds,min,max};
}
assert.equal(manifest.assets.length,258);
for(const row of rows){
 assert.ok([8,32].includes(row.alphaThreshold));
 const asset=manifest.assets.find(a=>a.assetId===row.id);assert.ok(asset);
 assert.equal(asset.sourceFile.split("/").at(-1),row.file);
 const bytes=read(lab+"assets/codex/"+row.file),source=read(master+asset.sourceFile);
 assert.equal(hash(bytes),row.sha256);assert.equal(hash(source),row.sha256);assert.equal(asset.sourceSHA256,row.sha256);
 const actual=decodeAlpha(bytes,row.alphaThreshold);
 assert.deepEqual(actual.canvas,row.canvas);assert.deepEqual(actual.bounds,row.bounds);assert.equal(actual.min,0);assert.ok(actual.max>=254);
 const [l,t,r,b]=actual.bounds,k=Math.min(row.maxW/(r-l),row.maxH/(b-t));
 assert.ok(Number.isFinite(k)&&k>0);
 assert.ok((r-l)*k<=row.maxW+1e-6&&(b-t)*k<=row.maxH+1e-6);
}
console.log("PASS: 54 individual Codex PNGs (including calibrated HOM-19/20), exact master SHA-256, native zlib RGBA decode, alpha bounds and uniform scale");

// Independently authored scene-surface derivatives, no entity/instance sharing.
const surfaceRows=JSON.parse(html.match(/const codexSurfaceRows=(\[[^\r\n]+\]);/)[1]);
assert.equal(surfaceRows.length,10);
for(const key of ["id","owner","file","sha256"])assert.equal(new Set(surfaceRows.map(r=>r[key])).size,10);
for(const row of surfaceRows){
 const a=manifest.assets.find(a=>a.assetId===row.id);assert.ok(a);assert.equal(a.candidateFile.split("/").at(-1),row.file);
 const bytes=read(lab+"assets/codex/"+row.file),source=read(master+a.candidateFile);
 assert.equal(hash(bytes),row.sha256);assert.equal(hash(source),row.sha256);assert.equal(a.candidateSHA256,row.sha256);
 assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));assert.equal(bytes.readUInt32BE(8),13);assert.equal(bytes.toString("ascii",12,16),"IHDR");
 const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);assert.deepEqual([w,h],row.canvas);assert.deepEqual([...bytes.subarray(24,29)],[8,2,0,0,0]);
 const chunks=[];let end=false;for(let p=8;p+12<=bytes.length;){const n=bytes.readUInt32BE(p),type=bytes.toString("ascii",p+4,p+8);assert.ok(p+12+n<=bytes.length);if(type==="IDAT")chunks.push(bytes.subarray(p+8,p+8+n));p+=12+n;if(type==="IEND"){assert.equal(p,bytes.length);end=true;break;}}
 assert.ok(end&&chunks.length);const pitch=w*3,raw=inflateSync(Buffer.concat(chunks),{maxOutputLength:(pitch+1)*h});assert.equal(raw.length,(pitch+1)*h);let prev=new Uint8Array(pitch),curr=new Uint8Array(pitch),top;
 for(let y=0;y<h;y++){const off=y*(pitch+1),filter=raw[off];assert.ok(filter<=4);for(let x=0;x<pitch;x++){const l=x>=3?curr[x-3]:0,u=prev[x],ul=x>=3?prev[x-3]:0;curr[x]=(raw[off+1+x]+(filter===0?0:filter===1?l:filter===2?u:filter===3?(l+u)>>1:paeth(l,u,ul)))&255;}assert.deepEqual(curr.slice(0,3),curr.slice(-3),"horizontal seam "+row.id);if(y===0)top=curr.slice();if(y===h-1)assert.deepEqual(curr,top,"vertical seam "+row.id);[prev,curr]=[curr,prev];}
 assert.ok(Number.isFinite(row.period)&&row.period>0);
}
console.log("PASS: ten exact scene-surface RGB derivatives and opposing edge equality");
