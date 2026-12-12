import {readFileSync,writeFileSync} from "node:fs";
const file="game-assets/candidates/environments/psl02/production-masters/manifest.json";
const json=JSON.parse(readFileSync(file,"utf8").replace(/^\uFEFF/,""));
const before=json.assets.length;json.assets=json.assets.filter(a=>a.assetId!=="TER-01-v2");
if(json.assets.length!==before-1)throw Error("Expected only the temporary duplicate TER-01-v2 row");
writeFileSync(file,JSON.stringify(json,null,2)+"\n");console.log(JSON.stringify({assets:json.assets.length,removedDuplicate:before-json.assets.length}));
