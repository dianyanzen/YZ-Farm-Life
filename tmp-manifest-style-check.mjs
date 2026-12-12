import {execFileSync} from "node:child_process";
const path="game-assets/candidates/environments/psl02/production-masters/manifest.json";
const original=execFileSync("git",["show",`HEAD:${path}`],{encoding:"utf8"});const parsed=JSON.parse(original.replace(/^\uFEFF/,""));
const formatted=JSON.stringify(parsed,null,4).replace(/^(\s*"[^\"]+":) /gm,"$1  ")+"\n";
console.log(JSON.stringify({originalLength:original.length,formattedLength:formatted.length,exactMatch:original.replace(/^\\uFEFF/,"")===formatted,firstDiff:[...Array(Math.min(original.length,formatted.length))].findIndex((_,i)=>original.replace(/^\\uFEFF/,"")[i]!==formatted[i])}));


