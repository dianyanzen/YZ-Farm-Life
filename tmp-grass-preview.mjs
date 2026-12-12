import sharp from "sharp";
const path="game-assets/candidates/environments/psl02/production-masters/derived/TER-01-imagegen-v2-seamless.png";
const tile=await sharp(path).resize(512,512).png().toBuffer();
const comps=[0,1,2,3].map(i=>({input:tile,left:(i%2)*512,top:Math.floor(i/2)*512}));
await sharp({create:{width:1024,height:1024,channels:3,background:{r:0,g:0,b:0}}}).composite(comps).png().toFile("tmp-grass-2x2-preview.png");
