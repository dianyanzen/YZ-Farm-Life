import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join,relative,resolve,sep} from "node:path";
import sharp from "sharp";

const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
export async function packageIrrigationArt(output,catalog,masterRoot){
  const rows=[
    ["closed","WAT-14-CLOSED","candidate"],
    ["open","WAT-14-OPEN","candidate"],
    ["ribbon","WAT-11","candidate"],
    ["ripple","WAT-08","candidate"],
    ["elbow","WAT-18","source"],
    ["tank","water-tank-01","direct","2eee590f89b57f3c2b9242382daa9ad6ea36284117587f2a61e8d560ab709335"],
    ["stand","tank-stand-01","direct","89a9d847a45feca5ef40f09a1f4c70ab9447e3705c15a8fad27a87d951044ff5"],
  ];
  const dir=join(output,"lab/psl02/assets/irrigation");
  mkdirSync(dir,{recursive:true});
  const files=[];
  for(const [id,assetId,mode,expected] of rows){
    const a=catalog.get(assetId);
    const source=mode==="direct"
      ?resolve("game-assets/masters/psl02/candidates",assetId+".png")
      :join(masterRoot,mode==="source"?a.sourceFile:a.candidateFile);
    const raw=readFileSync(source), sourceSHA256=hash(raw);
    assert.equal(sourceSHA256,expected??(mode==="source"?a.sourceSHA256:a.candidateSHA256));
    const meta=await sharp(raw).metadata();
    const png=await sharp(raw,{failOn:"error",limitInputPixels:4_000_000}).ensureAlpha()
      .resize(192,192,{fit:"inside",withoutEnlargement:true,kernel:"lanczos3"})
      .png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
    const decoded=await sharp(png).raw().toBuffer({resolveWithObject:true});
    assert.equal(decoded.info.channels,4);
    assert.ok(decoded.data.some((v,i)=>i%4===3&&v===0));
    assert.ok(decoded.data.some((v,i)=>i%4===3&&v>=225));
    assert.ok(Math.abs(decoded.info.width/decoded.info.height-meta.width/meta.height)<.012,"aspect ratio drift");
    const file=id+".png";
    writeFileSync(join(dir,file),png);
    files.push({id,assetId,file,sourcePath:relative(resolve("."),source).split(sep).join("/"),sourceSHA256,sha256:hash(png),canvas:[meta.width,meta.height],bytes:png.length});
  }
  assert.ok(files.reduce((n,r)=>n+r.bytes,0)<=225*1024,"single-area irrigation art budget exceeded");
  return files;
}
