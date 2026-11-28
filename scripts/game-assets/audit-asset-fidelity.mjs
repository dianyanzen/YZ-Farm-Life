import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fidelityState } from "./asset-preservation.mjs";
import { assetHash } from "./asset-hash.mjs";
const root=fileURLToPath(new URL("../../",import.meta.url));
const read=name=>JSON.parse(readFileSync(new URL("../../game-assets/catalog/"+name,import.meta.url),"utf8"));
const registry=read("atomic-assets.json");
const reviews=new Map(read("visual-reviews.json").reviews.map(r=>[r.path,r]));
const assets=[...registry.assets,...registry.imports.flatMap(name=>read(name).assets)];
const results=assets.map(a=>{
  const review=reviews.get(a.sourceFile);
  const status=fidelityState(a,review,assetHash(root,a.sourceFile),assetHash(root,review?.fidelity?.originalPath));
  return {assetId:a.assetId,path:a.sourceFile,status};
});
const pending=results.filter(r=>r.status!=="FIDELITY_RECORDED");
console.log(JSON.stringify({scope:"Registered artwork only; records do not prove artistic fidelity or gameplay approval",registered:results.length,pending:pending.length,results},null,2));
if(process.argv.includes("--strict")&&(!results.length||pending.length))process.exitCode=1;
