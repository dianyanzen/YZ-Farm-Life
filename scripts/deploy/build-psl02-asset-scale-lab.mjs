// Isolated scale-review derivatives, never loaded by the playable PSL-02 map.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

const caps={
 INF:[55,45],WAT:[48,45],HOM:[96,80],SHD:[76,65],FRM:[24,26],WRG:[44,40],
 LST:[28,25],VEG:[56,85],DEC:[27,27],ANI:[18,16],TER:[40,40],TLS:[28,40],
 FX:[30,24],INT:[46,50],PSL02:[25,25]
};
function target(asset, runtime){
 const id=asset.assetId, name=asset.name.toLowerCase(), group=id.split("-")[0];
 const current=runtime ? [Math.round(runtime.maxW*2),Math.round(runtime.maxH*2)] : null;
 if(id==="FRM-21")return [[20,20],"Single 20×20 world-pixel overlay per existing crop tile; soil and crop state remain unchanged"];
 if(group==="TER"||/^INF-(01|03|04|05)$/.test(id)||/^WAT-(02|03)$/.test(id))
   return [[40,40],"Satu swatch tile; bukan skala fisik"];
 if(/pohon|rumpun bambu/.test(name)&&!/muda|bayangan|tajuk/.test(name)&&group!=="FX")
   return [[112,130],"Usulan pohon dewasa; ikuti spesies dan cek pangkal"];
 if(/pintu rumah|pintu kayu|pintu gudang/.test(name))
   return [[52,88],"Usulan ambang dan tinggi pintu; cek akses"];
 if(/atap utama|fasad rumah|fasad warung|fasad gudang|atap gudang|atap genteng/.test(name))
   return [[185,120],"Usulan modul bangunan; sinkronkan footprint dan sambungan"];
 if(/kasur/.test(name))return [[90,105],"Usulan footprint dan proyeksi tempat tidur"];
 if(/lampu|bantal|cangkir|gelas|telur/.test(name))
   return [[18,24],"Usulan benda kecil; cek saat dipakai dan konteks ruang"];
 if(id.startsWith("TLS-08-"))return [[22,22],"Tampilan ikon; tidak punya skala fisik"];
 if(current)return [current,"Batas saat ini di kandidat, belum persetujuan visual"];
 return [caps[group]||[30,30],"Usulan awal menurut fungsi; bisa disetel di lab"];
}

export async function buildAssetScaleLab(output, masters, assets, runtimeRows, sha){
 assert.ok(assets.length>=251,"Lab must cover the full HD master catalog");
 const out=join(output,"lab/psl02-scale-assets");
 mkdirSync(out,{recursive:true});
 const runtime=new Map(runtimeRows.map(r=>[r.id,r]));
 const seen=new Set();
 let total=0;
 const exported=[];
 for(let start=0;start<assets.length;start+=4){
  const batch=await Promise.all(assets.slice(start,start+4).map(async asset=>{
   const id=asset.assetId;
   assert.match(id,/^[A-Za-z0-9-]+$/);
   assert.match(asset.sourceFile,/^[A-Za-z0-9_.\/-]+\.png$/);
   assert.ok(!asset.sourceFile.split("/").some(p=>p===".."||p===""||p==="."),"Invalid source path");
   const master=readFileSync(resolve(masters,asset.sourceFile));
   assert.equal(createHash("sha256").update(master).digest("hex"),asset.sourceSHA256.toLowerCase(),id+" master hash");
   const [recommended,basis]=target(asset,runtime.get(id));
   const limit=Math.min(384,Math.max(192,Math.ceil(Math.max(...recommended)*2)));
   const png=await sharp(master,{failOn:"error",limitInputPixels:4_000_000}).ensureAlpha()
    .resize({width:limit,height:limit,fit:"inside",withoutEnlargement:true})
    .webp({quality:86,alphaQuality:100}).toBuffer();
   const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const [w,h]=[info.width,info.height];
   let l=w,t=h,r=0,b=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=16){
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
   }
   assert.ok(l<r&&t<b,id+" has a visible image");
   const file=id+".webp";
   writeFileSync(join(out,file),png);
   return {id,name:asset.name,group:id.split("-")[0],kind:asset.variant??id,
    file:"/lab/psl02-scale-assets/"+file,bounds:[l,t,r,b],recommended,basis,bytes:png.length};
  }));
  for(const row of batch){assert.ok(!seen.has(row.id),row.id);seen.add(row.id);total+=row.bytes;exported.push(row);}
 }
  assert.equal(seen.size,assets.length);
 assert.ok(total<=22*1024*1024,"Asset lab exceeded its isolated transfer budget");
 writeFileSync(join(out,"catalog.json"),JSON.stringify({sourceSha:sha,assets:exported,aggregateBytes:total},null,2)+"\n");
 console.log("PSL02_ASSET_SCALE_LAB=PASS "+JSON.stringify({sha,files:exported.length,aggregateBytes:total}));
}
