#!/usr/bin/env node
/** Read-only admission audit: missing or invalid frame files never pass strict mode. */
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { expectedMotionSlots, inspectMotionPixels } from "./motion-frame-contract.mjs";

const sha=b=>createHash("sha256").update(b).digest("hex");
const signature="89504e470d0a1a0a";
// Runtime production contract accepts only noninterlaced, 8-bit RGBA PNG.
// Check CRCs; reconstruct all five PNG row filters, reject animation chunks.
function crc32(bytes){
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return (crc^0xffffffff)>>>0;
}
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
function decode(bytes,slot){
 if(bytes.length>256*1024||bytes.subarray(0,8).toString("hex")!==signature)throw Error("invalid PNG or excessive file size");
 let width,height,ended=false,seenHeader=false;
 const data=[];
 for(let i=8;i+12<=bytes.length;){
  const n=bytes.readUInt32BE(i),end=i+12+n;
  if(end>bytes.length)throw Error("truncated chunk");
  const kind=bytes.toString("ascii",i+4,i+8),chunk=bytes.subarray(i+8,i+8+n);
  if(crc32(bytes.subarray(i+4,i+8+n))!==bytes.readUInt32BE(i+8+n))throw Error("PNG CRC mismatch");
  if(!seenHeader&&kind!=="IHDR")throw Error("missing initial IHDR");
  if(kind==="IHDR"){
   if(seenHeader||n!==13)throw Error("invalid IHDR");
   seenHeader=true;width=chunk.readUInt32BE(0);height=chunk.readUInt32BE(4);
   if(width!==slot.canvasSize[0]||height!==slot.canvasSize[1]||chunk[8]!==8||chunk[9]!==6||chunk[10]||chunk[11]||chunk[12])throw Error("expected exact noninterlaced RGBA8 canvas");
  }else if(["acTL","fcTL","fdAT"].includes(kind))throw Error("animated PNG prohibited");
  else if(kind==="IDAT")data.push(chunk);
  else if(kind==="IEND"){if(n||end!==bytes.length)throw Error("invalid IEND/trailing bytes");ended=true;break;}
  i=end;
 }
 if(!ended||!data.length)throw Error("incomplete PNG");
 const stride=width*4,expected=(stride+1)*height;
 const raw=inflateSync(Buffer.concat(data),{maxOutputLength:expected});
 if(raw.length!==expected)throw Error("invalid scanline size");
 const rgba=Buffer.alloc(stride*height);
 for(let y=0;y<height;y++){
  const filter=raw[y*(stride+1)];
  if(filter>4)throw Error("unsupported PNG filter");
  for(let x=0;x<stride;x++){
   const p=y*stride+x,a=x>=4?rgba[p-4]:0,b=y?rgba[p-stride]:0,c=y&&x>=4?rgba[p-stride-4]:0;
   const predictor=[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter];
   rgba[p]=(raw[y*(stride+1)+1+x]+predictor)&255;
  }
 }
 return {width,height,rgba};
}
const slots=expectedMotionSlots(),report={expected:slots.length,missing:[],invalid:[],pixelDuplicates:[],valid:[],visualQA:"NOT VERIFIED"};
const hashes=new Map();
for(const slot of slots){
 const path=slot.runtimeFile;
 if(!existsSync(path)||!existsSync(slot.sourceFile)){report.missing.push({assetId:slot.assetId,runtimeMissing:!existsSync(path),sourceMissing:!existsSync(slot.sourceFile)});continue;}
 try{
  const bytes=readFileSync(path),master=readFileSync(slot.sourceFile);
  const image=decode(bytes,slot),inspection=inspectMotionPixels(slot,image.width,image.height,image.rgba);
  if(inspection.errors.length)throw Error(inspection.errors.join("; "));
  // Master is an independent, directly authored PNG. Runtime may be a same-owner
  // exact export. In this pilot contract master and runtime are pixel-identical.
  const original=decode(master,slot),originalInspection=inspectMotionPixels(slot,original.width,original.height,original.rgba);
  if(originalInspection.errors.length)throw Error("master: "+originalInspection.errors.join("; "));
  if(!Buffer.from(original.rgba).equals(image.rgba))throw Error("master/runtime RGBA mismatch");
  const fingerprint=sha(Buffer.concat([Buffer.from(inspection.visibleSize.join("x")+":"),Buffer.from(inspection.visible)]));
  if(hashes.has(fingerprint))report.pixelDuplicates.push({assetId:slot.assetId,duplicateOf:hashes.get(fingerprint)});
  else hashes.set(fingerprint,slot.assetId);
  report.valid.push({assetId:slot.assetId,sourceSHA256:sha(master),runtimeSHA256:sha(bytes),
   visibleAlphaBounds:inspection.bbox,footAnchor:slot.footAnchor,visibleHeight:inspection.visibleHeight});
 }catch(error){report.invalid.push({assetId:slot.assetId,error:String(error.message??error)});}
}
report.staticPass=report.valid.length===slots.length&&!report.invalid.length&&!report.missing.length&&!report.pixelDuplicates.length;
console.log(JSON.stringify(report,null,2));
if(process.argv.includes("--strict")&&!report.staticPass)process.exitCode=1;
