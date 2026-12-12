import {readFileSync,writeFileSync} from "node:fs";
const file="experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html";let html=readFileSync(file,"utf8");
const old='{"id":"TER-01-v2","owner":"grass","period":48,"file":"TER-01-short-tropical-grass-imagegen-v2.png","sha256":"70e5b7fbba4fd937ff4355d4214ac959d05c278c8233c4a48bfac313f73c80c2","canvas":[1254,1254]}';
const next='{"id":"TER-01","owner":"grass","period":48,"file":"TER-01-short-tropical-grass-imagegen-v2.png","sha256":"70e5b7fbba4fd937ff4355d4214ac959d05c278c8233c4a48bfac313f73c80c2","canvas":[1254,1254]}';
if(html.split(old).length!==2)throw Error("Expected one V2 surface row");writeFileSync(file,html.replace(old,next));
