#!/usr/bin/env node
/** Deterministic index of ALL tracked media in the asset vault and public game bundle. No network. */
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
function kindOf(path){const x=path.split(".").at(-1).toLowerCase();return ["wav","mp3","ogg"].includes(x)?"audio":x==="svg"?"vector":x==="mp4"?"video":"image"}
function stageOf(path){if(path.startsWith("game-assets/masters/"))return"source-master";if(path.startsWith("public/game/assets/")||path.startsWith("public/game/atlas/"))return"public-candidate";if(path.startsWith("game-assets/vendor/")||path.includes("/vendor/"))return"licensed-source";if(path.startsWith("game-assets/characters/"))return"character-source";if(path.startsWith("game-assets/yz-farm-life/aset/"))return"vault-core";return"vault-expansion"}
function familyOf(path){
 if(path==="public/game/assets/locations/yanzen/v9/shed-front-trim.png")return"individual-interior-pixel-v1";
 if(path==="public/game/assets/locations/yanzen/v7/shed-front-trim.png")return"legacy-retired-interior";
 if(path.startsWith("public/game/assets/terrain/"))return"individual-terrain-vector-v1";
 if(path.startsWith("public/game/atlas/plants/"))return"individual-plant-reference-preview";
 if(path.startsWith("public/game/atlas/maps/"))return"individual-world-reference-preview";
 if(/^public\/game\/atlas\/(?:peta|kelurahan|tanaman)-\d+\.webp$/.test(path))return"legacy-packed-atlas-preview";
 if(/^public\/game\/assets\/market\/.*\.png$/.test(path)||/^public\/game\/assets\/locations\/iyan\/(bran-sack|weighing-scale)\.png$/.test(path))return"merchant-atomic-pixel-v1";
 if(path.startsWith("public/game/assets/market/"))return"individual-market-vector-v1";
 if(path.startsWith("public/game/assets/effects/farm/"))return"individual-farm-effect-vector-v1";
 if(/^game-assets\/masters\/(?:plants\/phase7\/|locations\/yanzen\/phase7\/)/.test(path))return"individual-redesign-candidate";
 if(path==="public/game/assets/cutscenes/sluice-poster.mp4")return"cinematic-runtime-provenance-unverified";
 if(path.startsWith("game-assets/masters/"))return"individual-raster-master";
 if(path==="public/game/assets/cutscenes/sluice-gate.mp4")return"cinematic-owner-supplied-h264-v3";
 if(/^public\/game\/assets\/cutscenes\/frames\/sluice-gate-(start|end)\.png$/.test(path))return"cinematic-owner-supplied-png-v1";
 if(path==="public/game/assets/cutscenes/sluice-poster.jpg")return"cinematic-owner-video-poster-v2";
 if(/^public\/game\/assets\/cutscenes\/frames\/sluice-(start|end)\.jpg$/.test(path))return"cinematic-owner-video-frame-v2";
 if(/^public\/game\/assets\/fish\/(lele|nila)\.png$/.test(path))return"freshwater-fishing-pixel-runtime";
 if(/^public\/game\/assets\/tiles\/(ayu|widi)-shop-atlas\.png$/.test(path))return"market-ui-pixel-runtime";
 if(path.startsWith("public/game/assets/quests/"))return"quest-prop-pixel-v1";
 if(/^public\/game\/assets\/portraits\/[AC]\d\d\.png$/.test(path))return"dialogue-expression-pixel-v1";
 if(path.startsWith("public/game/assets/portraits/bandung/"))return"bandung-concept-illustration-v1";
 if(path.startsWith("game-assets/characters/gba-"))return"character-motion-pixel-source";
 if(path.startsWith("public/game/assets/tiles/farm-kit/"))return"farm-kit-pixel-runtime";
 if(path.includes("/tanaman/"))return"crop-prototype-family";
 if(path.includes("/vendor/"))return"external-pixel-source";
 return"unclassified-needs-art-review";
}
function useOf(path){if(path.startsWith("public/game/assets/terrain/"))return"world";if(path.startsWith("public/game/atlas/"))return (path.includes("/tanaman-")||path.includes("/atlas/plants/"))?"plant-reference":"world-reference";if(path.startsWith("public/game/assets/market/"))return"commerce";if(path.startsWith("public/game/assets/effects/farm/"))return"effect";if(path.startsWith("game-assets/masters/plants/"))return"plant";if(path.startsWith("game-assets/masters/locations/"))return"prop";if(path.startsWith("game-assets/masters/tiles/"))return"world";if(path.startsWith("public/game/assets/fish/"))return"fishing";if(path.startsWith("public/game/assets/cutscenes/"))return"story";if(/^public\/game\/assets\/tiles\/(ayu|widi)-shop-atlas\.png$/.test(path))return"commerce";if(path.startsWith("public/game/assets/quests/"))return"prop";if(path.startsWith("public/game/assets/portraits/"))return"portrait";if(path.includes("/tanaman/"))return"plant";if(path.includes("/pasar/")||path.includes("/market/"))return"commerce";if(path.includes("/audio/"))return"ambience-or-sfx";if(path.includes("/karakter/")||path.includes("/characters/"))return"character";if(path.includes("/peta/")||path.includes("/tiles/"))return"world";if(path.includes("/properti/")||path.includes("/objek/"))return"prop";if(path.includes("/antarmuka/")||path.includes("/ui/"))return"interface";return"unclassified"}
function licenseOf(path){if(path==="public/game/assets/locations/yanzen/v9/shed-front-trim.png"||/^public\/game\/atlas\/plants\/(?:padi|jagung)\/stage-[0-3]\.png$/.test(path))return"project-original-artwork";if(path.startsWith("public/game/assets/terrain/"))return"project-original-vector-art";if(/^public\/game\/assets\/market\/.*\.png$/.test(path)||/^public\/game\/assets\/locations\/iyan\/(bran-sack|weighing-scale)\.png$/.test(path))return"project-original-pixel-art";if(/^public\/game\/assets\/(market\/|effects\/farm\/)/.test(path))return"project-original-vector-art";if(path==="public/game/assets/cutscenes/sluice-gate.mp4"||/^public\/game\/assets\/cutscenes\/frames\/sluice-gate-(start|end)\.png$/.test(path))return"owner-supplied-user-asset";if(path==="public/game/assets/cutscenes/sluice-poster.mp4")return"origin-needs-record";if(path.startsWith("game-assets/masters/"))return"project-original-artwork";if(path.startsWith("public/game/assets/cutscenes/sluice-") || /^public\/game\/assets\/cutscenes\/frames\/sluice-/.test(path))return"owner-provided-Google-Flow-video";if(/^public\/game\/assets\/tiles\/(ayu|widi)-shop-atlas\.png$/.test(path))return"project-imagegen-production";if(path.startsWith("public/game/assets/quests/"))return"project-original-vector-art";if(path.includes("/kenney-"))return"CC0-1.0-verified-source";if(/^public\/game\/assets\/portraits\/[AC]\d\d\.png$/.test(path))return"project-imagegen-production";if(path.startsWith("game-assets/characters/gba-"))return"project-generated-character";return"origin-needs-record"}
function buildAssetIndex(e){
 const arr=e.filter(x=>x.path&&x.sha&&x.size!==undefined).sort((a,b)=>a.path.localeCompare(b.path,"en"));
 const bySha=new Map();for(const x of arr){let a=bySha.get(x.sha)||[];a.push(x);bySha.set(x.sha,a)}
 const canonical=new Map();for(const [sha,list] of bySha){const sorted=[...list].sort((a,b)=>{const ranks={ "public-candidate":0,"character-source":1,"licensed-source":2,"vault-core":3,"vault-expansion":4,"source-master":5 };return ranks[stageOf(a.path)]-ranks[stageOf(b.path)]||a.path.localeCompare(b.path,"en")});canonical.set(sha,sorted[0].path)}
 const plants=new Map();for(const x of arr.filter(x=>x.path.startsWith("game-assets/yz-farm-life/aset/tanaman/"))){plants.set(x.sha,(plants.get(x.sha)||0)+1)}
 const rows=arr.map(x=>{const family=familyOf(x.path),duplicateOf=canonical.get(x.sha)===x.path?null:canonical.get(x.sha),sharedPlant=x.path.startsWith("game-assets/yz-farm-life/aset/tanaman/")&&(plants.get(x.sha)||0)>1;return[
 x.path,x.sha,x.size,kindOf(x.path),stageOf(x.path),useOf(x.path),family,licenseOf(x.path),duplicateOf,
 family==="individual-world-reference-preview"?"historical-reference-only":family==="legacy-packed-atlas-preview"?"legacy-blocked-for-new-use":family==="individual-redesign-candidate"||family==="individual-interior-pixel-v1"||family==="individual-plant-reference-preview"?"integrated-candidate-qa-pending":family==="cinematic-owner-supplied-h264-v3"||family==="cinematic-owner-supplied-png-v1"?"runtime-visual-qa-pending":family==="legacy-retired-interior"?"legacy-blocked-for-new-use":family==="cinematic-runtime-provenance-unverified"?"provenance-review-required":sharedPlant?"shared-template-sprite":family==="bandung-concept-illustration-v1"?"concept-art-not-dialogue":family==="unclassified-needs-art-review"?"visual-review-required":null
 ]});
 const formats={};let bytes=0;for(const x of rows){formats[x[3]]=(formats[x[3]]||0)+1;bytes+=x[2]}
 const duplicates=rows.filter(x=>x[8]).length,sharedPlant=rows.filter(x=>x[9]==="shared-template-sprite").length;
 return{schemaVersion:1,project:"YZ Farm Life",source:"tracked-Git-media-assets",baseCommit:"3330580b90a75f194f7f96b5e48326b7e1945c4e",columns:["path","gitBlobSha","bytes","mediaKind","storageStage","purpose","styleFamily","sourceLicense","duplicateOfPath","qualityFlag"],stats:{fileCount:rows.length,uniqueBlobs:bySha.size,duplicateCopies:duplicates,sharedTemplatePlants:sharedPlant,totalBytes:bytes,formats},rows}
}
const tracked=execFileSync("git",["ls-files","--stage","-z"],{cwd:root,maxBuffer:15*1024*1024}).toString("utf8").split("\0").filter(Boolean);
const candidates=[];
for(const line of tracked){
 const match=/^\d{6} ([a-f0-9]{40}) \d+\t(.+)$/.exec(line);
 if(!match)continue;
 const path=match[2];
 if(!/^(game-assets\/|public\/game\/(?:assets|atlas)\/)/.test(path)||!/\.(png|jpg|jpeg|webp|svg|gif|wav|mp3|ogg|mp4)$/i.test(path))continue;
 candidates.push({path,sha:match[1]});
}
const sizes=execFileSync("git",["cat-file","--batch-check=%(objectname) %(objectsize)"],{
 cwd:root,input:candidates.map(file=>file.sha).join("\n")+"\n",encoding:"utf8",maxBuffer:15*1024*1024
}).trimEnd().split(/\r?\n/).map(line=>{
 const [sha,size]=line.split(" ");
 return[sha,Number(size)];
});
const sizeBySha=new Map(sizes);
const files=candidates.map(file=>{
 const size=sizeBySha.get(file.sha);
 if(!Number.isSafeInteger(size))throw new Error("Missing Git blob size for "+file.path);
 return{...file,size};
});
const generated=JSON.stringify(buildAssetIndex(files))+"\n";
const filename=resolve(root,"game-assets/catalog/asset-database.json");
if(process.argv.includes("--check")){
 if(readFileSync(filename,"utf8").replace(/\r\n/g,"\n")!==generated){
   console.error("FAIL: asset-database.json is stale. Run: node scripts/game-assets/build-asset-database.mjs");
   process.exitCode=1;
 }else console.log("PASS: asset database matches "+files.length+" tracked media files");
}else{
 writeFileSync(filename,generated);
 console.log("Wrote "+files.length+" asset records to "+filename);
}
