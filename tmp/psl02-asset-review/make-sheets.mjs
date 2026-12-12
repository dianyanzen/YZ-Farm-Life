import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
const m=JSON.parse(readFileSync('game-assets/candidates/environments/psl02/production-masters/manifest.json','utf8').replaceAll(String.fromCharCode(65279),''));
const groups=[
 ['FRM','HOM','SHD','LST'],['WAT','INF','TER','TLS'],['VEG','ANI','FX'],['WRG','DEC','INT'],['PSL02']
];
const root='game-assets/candidates/environments/psl02/production-masters';
const out='tmp/psl02-asset-review'; mkdirSync(out,{recursive:true});
const W=176,H=176,C=7;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
for(let gi=0;gi<groups.length;gi++){
 const rows=m.assets.filter(a=>groups[gi].includes(a.assetId.split('-')[0]));
 const R=Math.ceil(rows.length/C), composites=[];
 const bg=Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#304833"/><rect x="3" y="3" width="170" height="170" rx="5" fill="#405b43" stroke="#8aa57f" stroke-width="1"/></svg>`);
 for(let i=0;i<rows.length;i++){
  const a=rows[i], f=join(root,a.sourceFile);
  const im=await sharp(f,{failOn:'error'}).resize(140,122,{fit:'inside',withoutEnlargement:true}).png().toBuffer();
  const x=(i%C)*W,y=Math.floor(i/C)*H;
  const label=Buffer.from(`<svg width="${W}" height="36"><rect width="100%" height="100%" fill="#26342a"/><text x="6" y="14" font-size="11" font-family="Arial" font-weight="bold" fill="#fff">${esc(a.assetId)}</text><text x="6" y="29" font-size="10" font-family="Arial" fill="#dce8d9">${esc(a.name.slice(0,25))}</text></svg>`);
  composites.push({input:bg,left:x,top:y},{input:im,left:x+18,top:y+8},{input:label,left:x,top:y+H-36});
 }
 const file=join(out,`${String(gi+1).padStart(2,'0')}-${groups[gi].join('_')}.png`);
 await sharp({create:{width:C*W,height:R*H,channels:4,background:'#28352c'}}).composite(composites).png({compressionLevel:9}).toFile(file);
 console.log(`${file} ${rows.length}`);
}
console.log(`TOTAL=${m.assets.length}`);



