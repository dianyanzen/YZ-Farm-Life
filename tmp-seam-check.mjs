import sharp from "sharp";
const files=[
  "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/assets/codex/TER-01-short-tropical-grass-seamless-v1.png",
  "C:/Users/dian/.codex/generated_images/01a24417-d93b-7c20-9c70-406cd59bc566/exec-17f359ab-488a-4e40-87d6-e842ba37d885.png",
];
for(const file of files){
 const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const w=info.width,h=info.height,c=4; let sumH=0,sumV=0,maxH=0,maxV=0;
 for(let y=0;y<h;y++)for(let k=0;k<c;k++){const d=Math.abs(data[(y*w)*c+k]-data[(y*w+w-1)*c+k]);sumH+=d;maxH=Math.max(maxH,d)}
 for(let x=0;x<w;x++)for(let k=0;k<c;k++){const d=Math.abs(data[x*c+k]-data[((h-1)*w+x)*c+k]);sumV+=d;maxV=Math.max(maxV,d)}
 console.log(JSON.stringify({file,width:w,height:h,channels:info.channels,bytes:(await sharp(file).toBuffer()).length,meanEdgeDeltaH:sumH/(h*c),meanEdgeDeltaV:sumV/(w*c),maxEdgeDeltaH:maxH,maxEdgeDeltaV:maxV}));
}

