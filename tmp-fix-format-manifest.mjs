import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync} from "node:fs";
const path="game-assets/candidates/environments/psl02/production-masters/manifest.json";
const modified=JSON.parse(readFileSync(path,"utf8").replace(/^\uFEFF/,""));
const row=modified.assets.find(a=>a.assetId==="TER-01");if(!row)throw Error("Modified TER-01 missing");
let original=execFileSync("git",["show",`HEAD:${path}`],{encoding:"utf8"});const bom=original.startsWith("\uFEFF");if(bom)original=original.slice(1);
const marker='"assetId":  "TER-01"',pos=original.indexOf(marker);if(pos<0)throw Error("Base TER-01 marker missing");
const start=original.lastIndexOf("{",pos);let depth=0,inString=false,escaped=false,end=-1;
for(let i=start;i<original.length;i++){const ch=original[i];if(inString){if(escaped)escaped=false;else if(ch==="\\")escaped=true;else if(ch==='"')inString=false;continue;}if(ch==='"'){inString=true;continue;}if(ch==="{")depth++;else if(ch==="}"&&--depth===0){end=i+1;break;}}
if(end<0)throw Error("Could not find TER-01 row end");
const formatted=JSON.stringify(row,null,4).replace(/^(\s*"[^\"]+":) /gm,"$1  ").split("\n").map(line=>"                   "+line).join("\n");
const result=(bom?"\uFEFF":"")+original.slice(0,start)+formatted+original.slice(end);
const parsed=JSON.parse(result.replace(/^\uFEFF/,""));if(parsed.assets.length!==251||parsed.assets.find(a=>a.assetId==="TER-01").candidateSHA256!==row.candidateSHA256)throw Error("Targeted manifest verification failed");
writeFileSync(path,result);console.log(JSON.stringify({assets:parsed.assets.length,replacedRowBytes:end-start,newRowBytes:formatted.length,manifestBytes:Buffer.byteLength(result)}));
