import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import sharp from "sharp";

// QA image only. Preserve each original file, its owner, and its alpha padding.
assert.equal(process.env.YZ_DOCKER_BUILD_MODE,"qa");
const out = process.argv[2];
assert.ok(out === "public/game/hd-psl02/assets/motion" || out === "tmp/hd-motion-review");
await mkdir(out,{recursive:true});
const json = async path=>JSON.parse((await readFile(path,"utf8")).trimStart());
const digest = bytes=>createHash("sha256").update(bytes).digest("hex");
const entries = [], sources=new Set(), exportsSeen=new Set();
async function emit(key,bytes,source,anchor) {
  const sha256=digest(bytes);
  assert.ok(!sources.has(source) && !exportsSeen.has(sha256),key);
  sources.add(source);exportsSeen.add(sha256);
  await writeFile(out+"/"+key+".png",bytes);
  entries.push({key,sha256,source,anchor});
}
for(const row of await json("tmp/a01-runtime-qa/manifest.json")){
  if(!/^(?:(?:hoe|seed|water|harvest|fish|take|faucet)-(?:up|down|left|right)-[123]|(?:eat|drink)-down-[1-5]|item-(?:kopi-hitam|teh-hangat|bala-bala|nasi-tutug)-(?:full|partial|empty))$/.test(row.key))continue;
  const bytes=await readFile("tmp/a01-runtime-qa/"+row.key+".png");
  assert.equal(digest(bytes),row.qaExportSHA256);
  await emit(row.key,bytes,row.sha256,row.key.startsWith("item-")?[10,10]:[12,30]);
}
assert.equal(entries.length,106);
for(const tool of ["hoe","seed","water","harvest"]){
  const bytes=await readFile("public/game/assets/characters/activities/held-"+tool+".png");
  await emit("held-"+tool,bytes,digest(bytes),[7,9]);
}
const {candidates}=await json("game-assets/catalog/npc-motion-candidates.json");
assert.equal(candidates.length,60);
for(const row of candidates){
  const id=row.ownerId.slice(7);
  const key=id+"-"+row.direction+"-"+row.frameIndex;
  assert.match(key,/^(A03|A04|C01|C07|C08)-(up|down|right|left)-[012]$/);
  const source=await readFile(row.sourcePath);
  assert.equal(digest(source),row.sha256);
  if(id==="A04")continue;
  const [w,h]=row.sourceCanvasSize;
  const [l,t,r,b]=row.sourceAlphaBounds;
  const {data,info}=await sharp(source).resize({width:192}).png().toBuffer({resolveWithObject:true});
  await emit(key,data,row.sha256,[(l+r)*info.width/(2*w),b*info.height/h,(b-t)*info.height/h]);
}
assert.equal(entries.length,158);
assert.equal(new Set(entries.map(e=>e.key)).size,158);
await writeFile(out+"/index.json",JSON.stringify(entries));
console.log("QA motion inventory",entries.length);

// Keep the room art in the same isolated candidate image as the HD actor.
const root="game-assets/candidates/environments/psl02/production-masters";
const roomDir=out.startsWith("tmp/")?"tmp/hd-room-review":"public/game/hd-rooms";
const rooms=(await json(root+"/manifest.json")).assets.filter(a=>a.sourceFile.startsWith("masters/INT-"));
assert.equal(rooms.length,29);
await mkdir(roomDir,{recursive:true});
const roomIds=new Set();
for(const row of rooms){
  const match=/^masters\/(INT-[0-9]{3})-[a-z0-9-]+\.png$/.exec(row.sourceFile);
  assert.ok(match && !roomIds.has(match[1]),row.sourceFile);
  // The bed already includes bedding. The south exit uses a threshold, not a standing door.
  if(["INT-216","INT-217","INT-224","INT-232","INT-255"].includes(match[1]))continue;
  const bytes=await readFile(root+"/"+row.sourceFile);
  assert.equal(digest(bytes),row.sourceSHA256);
  assert.ok(!sources.has(row.sourceSHA256));
  sources.add(row.sourceSHA256);
  roomIds.add(match[1]);
  const image=sharp(bytes);
  const meta=await image.metadata();
  assert.equal(meta.format,"png");
  assert.equal(meta.pages??1,1);
  await image.resize({width:1024,height:1024,fit:"inside",withoutEnlargement:true}).png().toFile(roomDir+"/"+match[1]+".png");
}
assert.equal(roomIds.size,24);
for(const key of ["homeBench","homePlant","shedSeedSack","shedPanel","shedWallShelf","shedVent"]){
  const source=await readFile("game-assets/candidates/environments/psl02/room-details/"+key+".svg");
  assert.ok(!sources.has(digest(source)));
  sources.add(digest(source));
  const detail=sharp(source,{density:288});
  assert.equal((await detail.metadata()).format,"svg");
  await detail.png().toFile(roomDir+"/"+key+".png");
}
console.log("QA room inventory",roomIds.size);
