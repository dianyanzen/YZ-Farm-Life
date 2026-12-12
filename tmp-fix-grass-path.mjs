import {readFileSync,writeFileSync} from "node:fs";
const file="game-assets/candidates/environments/psl02/production-masters/manifest.json";const j=JSON.parse(readFileSync(file,"utf8").replace(/^\uFEFF/,""));const r=j.assets.find(a=>a.assetId==="TER-01");r.candidateFile="derived/TER-01-short-tropical-grass-imagegen-v2.png";writeFileSync(file,JSON.stringify(j,null,2)+"\n");
