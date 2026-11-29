import { inflateSync } from "node:zlib";
const signature="89504e470d0a1a0a";
// Runtime production contract accepts only noninterlaced, 8-bit RGBA PNG.
// Check CRCs; reconstruct all five PNG row filters, reject animation chunks.
function crc32(bytes){
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return (crc^0xffffffff)>>>0;
}
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
export function decodeMotionPng(bytes,slot){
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
