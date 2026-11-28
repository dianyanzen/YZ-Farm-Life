#!/usr/bin/env node
/** Read-only source and inventory audit. Requires the project's TypeScript dependency. */
import {existsSync,readdirSync,readFileSync} from "node:fs";
import {join,relative,resolve,sep} from "node:path";
import {createHash} from "node:crypto";
import ts from "typescript";

const root=resolve(process.cwd()),strict=process.argv.includes("--strict");
const rel=p=>relative(root,p).split(sep).join("/");
const walk=(dir,filter,all=[])=>{
  if(!existsSync(dir))return all;
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    if(entry.name.startsWith(".")||entry.name==="node_modules")continue;
    const p=join(dir,entry.name);
    if(entry.isDirectory())walk(p,filter,all);
    else if(entry.isFile()&&filter(p))all.push(p);
  }
  return all;
};
const files=[...walk(join(root,"src/lib/game"),p=>/\.(?:js|jsx|mjs|cjs|ts|tsx|css|html)$/.test(p)),
  ...walk(join(root,"src/app/game"),p=>/\.(?:js|jsx|mjs|cjs|ts|tsx|css|html)$/.test(p)),
  ...walk(join(root,"public/game"),p=>/\.(?:js|jsx|mjs|cjs|ts|tsx|css|html)$/.test(p))].sort();
const findings=[],placementKeys=new Map(),parseErrors=[];
for(const absolute of files){
  const path=rel(absolute),content=readFileSync(absolute,"utf8"),lines=content.split("\n");
  const add=(rule,pos)=>{
    const line=content.slice(0,pos).split("\n").length;
    findings.push({rule,path,line,excerpt:lines[line-1].trim().slice(0,220)});
  };
  const scanJs=(code,offset,kind)=>{
    const source=ts.createSourceFile(path,code,ts.ScriptTarget.Latest,true,kind);
    for(const error of source.parseDiagnostics??[])parseErrors.push({path,line:content.slice(0,offset+(error.start??0)).split("\n").length,message:ts.flattenDiagnosticMessageText(error.messageText," ")});
    const propertyName=node=>node&&((ts.isIdentifier(node)||ts.isStringLiteral(node))?node.text:undefined);
    const visit=node=>{
      const mark=rule=>add(rule,offset+node.getStart(source));
      if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)){
        const method=node.expression.name.text,receiver=node.expression.expression.getText(source);
        if(method==="drawImage"&&node.arguments.length===9)mark("source-rectangle-crop");
        if(["spritesheet","atlas","multiatlas"].includes(method)&&/(?:^|\.)load$/.test(receiver))mark("packed-texture-loader");
        if(method==="setFrame"||(method==="setTexture"&&node.arguments.length>1))mark("frame-selection-review");
        if(method==="setCrop")mark("explicit-crop-review");
      }
      if(ts.isPropertyAssignment(node)){
        const key=propertyName(node.name);
        if(key==="backgroundPosition")mark("css-position-review");
        if(key==="backgroundSize"&&[...node.initializer.getText(source).matchAll(/(\d+(?:\.\d+)?)%/g)].some(m=>Number(m[1])>100))mark("css-sheet-scaling-review");
      }
      if(ts.isObjectLiteralExpression(node)){
        const props=new Map(node.properties.filter(ts.isPropertyAssignment).map(p=>[propertyName(p.name),p.initializer]));
        const asset=props.get("asset");
        if(asset&&ts.isStringLiteral(asset)&&props.has("x")&&props.has("y")){
          const hits=placementKeys.get(asset.text)??[];
          hits.push({path,line:content.slice(0,offset+node.getStart(source)).split("\n").length});
          placementKeys.set(asset.text,hits);
        }
      }
      ts.forEachChild(node,visit);
    };
    visit(source);
  };
  const scanCss=(code,offset)=>{
    for(const match of code.matchAll(/background-size\s*:\s*([^;{}]+)/gi)){
      if([...match[1].matchAll(/(\d+(?:\.\d+)?)%/g)].some(m=>Number(m[1])>100))add("css-sheet-scaling-review",offset+match.index);
    }
  };
  if(path.endsWith(".html")){
    for(const m of content.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))scanJs(m[1],m.index+m[0].indexOf(">")+1,ts.ScriptKind.JS);
    for(const m of content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi))scanCss(m[1],m.index+m[0].indexOf(">")+1);
  }else if(path.endsWith(".css"))scanCss(content,0);
  else scanJs(content,0,path.endsWith(".tsx")?ts.ScriptKind.TSX:path.endsWith(".jsx")?ts.ScriptKind.JSX:path.endsWith(".ts")?ts.ScriptKind.TS:ts.ScriptKind.JS);
}
const known=["characters/stage1.png","characters/yanzen-gaits.png","characters/yanzen-turns.png","characters/portraits.png","tiles/actions.png","tiles/field-effects.png","tiles/cucumber.png","tiles/fish-market.png","tiles/ground/ground-base.png","tiles/farm-kit/jalan-utama.png","tiles/farm-kit/pagar.png","tiles/farm-kit/petak.png","tiles/farm-kit/permukaan-empat-lokasi.png","tiles/ayu-shop-atlas.png","tiles/widi-shop-atlas.png","hd/housing-market-hd.webp","hd/housing-interiors-hd.webp","locations/yanzen/housing-atlas-v2.png"].map(p=>"public/game/assets/"+p);
const packed=[...known.filter(p=>existsSync(join(root,p))),...walk(join(root,"public/game/assets/portraits"),p=>/[\\/][AC]\d{2}\.png$/.test(p)).map(rel),...walk(join(root,"public/game/atlas"),p=>/[\\/](?:peta|kelurahan|tanaman)-\d+\.webp$/.test(p)).map(rel)];
const manifestPath="game-assets/catalog/atomic-assets.json",manifestErrors=[],seenIds=new Set(),seenFiles=new Set(),seenOwners=new Set(),seenHashes=new Map();
let registered=0;
if(existsSync(join(root,manifestPath))){
  const manifest=JSON.parse(readFileSync(join(root,manifestPath),"utf8"));
  const rows=Array.isArray(manifest.assets)?[...manifest.assets]:[];
  for(const filename of manifest.imports??[]){
    if(typeof filename!=="string"||!/^[a-z0-9-]+\.json$/.test(filename)||filename==="atomic-assets.json"){
      manifestErrors.push({reason:"invalid catalog import"});
      continue;
    }
    try{
      const catalog=JSON.parse(readFileSync(join(root,"game-assets/catalog",filename),"utf8"));
      if(!Array.isArray(catalog.assets))throw new Error("missing assets array");
      rows.push(...catalog.assets);
    }catch(error){
      manifestErrors.push({reason:"cannot load "+filename+": "+error.message});
    }
  }
  registered=rows.length;
  if(!registered)manifestErrors.push({reason:"global manifest is empty"});
  for(const [i,a] of rows.entries()){
    const issue=reason=>manifestErrors.push({row:i,reason});
    const id=String(a.assetId??""),url=String(a.runtimeFile??""),owner=[a.ownerId,a.objectId,a.variant,a.action,a.direction,a.frameIndex].map(x=>x??"").join("|");
    if(!id||!url||!a.ownerId||!a.objectId)issue("missing assetId, ownerId, objectId or runtimeFile");
    if(seenIds.has(id))issue("duplicate assetId "+id);seenIds.add(id);
    if(seenFiles.has(url))issue("shared runtimeFile "+url);seenFiles.add(url);
    if(seenOwners.has(owner))issue("duplicate owner/variant/frame "+owner);seenOwners.add(owner);
    if(a.cropSource||a.sheetRect||a.frameOffsetInAtlas||a.sharedTextureOwner)issue("composite/sheet reference prohibited");
    const local=url.startsWith("/game/")?"public"+url:url;
    const absolute=resolve(root,local);
    if(!local.startsWith("public/game/")||!absolute.startsWith(root+sep)||!existsSync(absolute)){issue("invalid or missing runtime path: "+url);continue;}
    const sha=createHash("sha256").update(readFileSync(absolute)).digest("hex");
    if(a.runtimeSHA256&&a.runtimeSHA256!==sha)issue("runtime SHA256 mismatch: "+url);
    if(seenHashes.has(sha)&&seenHashes.get(sha)!==owner)issue("byte-identical artwork across owner/variant/frame: "+url);else seenHashes.set(sha,owner);
  }
}
const ledgerPath=join(root,"game-assets/catalog/asset-database.json");
const ledger=existsSync(ledgerPath)?JSON.parse(readFileSync(ledgerPath,"utf8")):null;
const repeatedLiteralPlacementKeys=[...placementKeys].filter(([,hits])=>hits.length>1).map(([asset,hits])=>({asset,count:hits.length,hits})).sort((a,b)=>b.count-a.count);
const byRule={};for(const f of findings)byRule[f.rule]=(byRule[f.rule]??0)+1;
const manifestExists=existsSync(join(root,manifestPath));
const pass=!findings.length&&!packed.length&&!manifestErrors.length&&!parseErrors.length&&!repeatedLiteralPlacementKeys.length&&manifestExists&&registered>0;
const report={policy:"100% individual files; no shared or packed assets",strict,scannedGameSourceFiles:files.length,detectedLegacyUsage:findings.length,byRule,findings,parseErrors,knownPackedMediaPresent:[...new Set(packed)].sort(),registeredAtomicAssets:registered,atomicManifestExists:manifestExists,manifestErrors,repeatedLiteralPlacementKeys,existingInventory:ledger?{mediaFiles:ledger.stats.fileCount,duplicateBlobs:ledger.stats.duplicateCopies,publicDuplicateCandidates:ledger.rows.filter(r=>r[4]==="public-candidate"&&r[8]).map(r=>({path:r[0],duplicateOf:r[8]}))}:null,scope:"Static candidates only. 9-argument drawImage is source-rectangle sampling; frame/position/scale and repeated placement findings require classification. Retained packed files are not automatically active. This audit does not prove visual ownership, dynamic references or full manifest coverage.",compliance:pass?"SOURCE_AND_MANIFEST_GATES_PASSED (coverage and visual QA still required)":"NOT_CONFIRMED — legacy usage, packed media, shared placement candidates, parse errors or incomplete manifest"};
console.log(JSON.stringify(report,null,2));
if(strict&&!pass)process.exitCode=1;
