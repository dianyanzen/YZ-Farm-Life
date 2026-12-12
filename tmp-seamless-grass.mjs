import sharp from "sharp";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
const input="game-assets/candidates/environments/psl02/production-masters/masters/TER-01-imagegen-v2.png";
const output="game-assets/candidates/environments/psl02/production-masters/derived/TER-01-imagegen-v2-seamless.png";
const src=readFileSync(input),{data,info}=await sharp(src).removeAlpha().toColourspace("srgb").raw().toBuffer({resolveWithObject:true});
if(info.width!==1254||info.height!==1254||info.channels!==3)throw Error(JSON.stringify(info));
const w=info.width,h=info.height,c=3,b=64;const pixels=Buffer.from(data);
function blendPair(a,bx,t){for(let k=0;k<c;k++){const mean=(data[a+k]+data[bx+k])/2;pixels[a+k]=Math.round(mean*(1-t)+data[a+k]*t);pixels[bx+k]=Math.round(mean*(1-t)+data[bx+k]*t)}}
for(let y=0;y<h;y++)for(let k=0;k<b;k++)blendPair((y*w+k)*c,(y*w+w-1-k)*c,k/(b-1));data.set(pixels);
for(let x=0;x<w;x++)for(let k=0;k<b;k++)blendPair((k*w+x)*c,((h-1-k)*w+x)*c,k/(b-1));
const png=await sharp(pixels,{raw:{width:w,height:h,channels:c}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
writeFileSync(output,png);
const {data:check}=await sharp(png).raw().toBuffer({resolveWithObject:true});let sums=[0,0],max=[0,0];
for(let y=0;y<h;y++)for(let k=0;k<c;k++){const d=Math.abs(check[(y*w)*c+k]-check[(y*w+w-1)*c+k]);sums[0]+=d;max[0]=Math.max(max[0],d)}
for(let x=0;x<w;x++)for(let k=0;k<c;k++){const d=Math.abs(check[x*c+k]-check[((h-1)*w+x)*c+k]);sums[1]+=d;max[1]=Math.max(max[1],d)}
console.log(JSON.stringify({sourceSHA256:createHash("sha256").update(src).digest("hex"),candidateSHA256:createHash("sha256").update(png).digest("hex"),width:w,height:h,channels:c,bytes:png.length,edgeMeanAbsDifference:sums.map((n,i)=>n/(i===0?h*c:w*c)),edgeMaxDifference:max,blendPixels:b}));

