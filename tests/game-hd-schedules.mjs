import {buildSync} from "esbuild";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const bundleModule={exports:{}};
new Function("module",buildSync({stdin:{contents:`
  export * from "./src/lib/game/model";
  export * from "./src/lib/game/hd-residents";
  export * from "./src/lib/game/hd-warung";
`,resolveDir:process.cwd()},platform:"node",bundle:true,write:false,format:"cjs"}).outputFiles[0].text)(bundleModule);
const {newGame,hdResidents,facingResident,warungCounterStaffed,npcHere,interactHdWarung,buyHdWarungItem,meetNpc,chooseSocial}=bundleModule.exports;
const game=newGame(), actors=new Set(), tiles=new Set(), rows=[];
for(let minutes=360;minutes<=1320;minutes++){
  const state={...game,minutes};
  const projected=hdResidents(state);
  const staffed=warungCounterStaffed(minutes);
  const ids=projected.map(n=>n.id);
  if(staffed)ids.push("C08");
  assert.deepEqual(ids.sort(),npcHere(state).map(n=>n.id).sort());
  assert.equal(new Set(projected.map(n=>n.x+","+n.y)).size,projected.length,"overlap at "+minutes);
  for(const n of projected){
    actors.add(n.id);
    tiles.add(n.x+","+n.y);
    assert.equal(facingResident(state,{x:n.x,y:n.y+1,dir:"up"})?.id,n.id);
    assert.equal(meetNpc(state,n.id).npcId,n.id);
  }
  const counter=interactHdWarung(state);
  assert.equal(Boolean(counter.dialogue),staffed);
  assert.equal(buyHdWarungItem(state,"bala-bala").state.coins,staffed?265:280);
  rows.push({minutes,staffed,projected});
}
assert.deepEqual([...actors].sort(),["A03","C01","C07","C08"]);
const npcCatalog=JSON.parse(readFileSync("game-assets/catalog/npc-motion-candidates.json"));
const hashes=new Set();
for(const c of npcCatalog.candidates){
  const digest=createHash("sha256").update(readFileSync(c.sourcePath)).digest("hex");
  assert.equal(digest,c.sha256);
  hashes.add(digest);
}
assert.equal(hashes.size,60);
const social=chooseSocial(game,"C08","help").state;
assert.equal(social.bonds.C08.points,20);
assert.equal(chooseSocial(social,"C08","help").state.bonds.C08.points,20);
assert.equal(hdResidents({...game,location:"home"}).length,0);
console.log("PASS",rows.length,"minute snapshots,",tiles.size,"HD landings, 60 distinct original frames, C08 trade and bond checks");
export {rows};
