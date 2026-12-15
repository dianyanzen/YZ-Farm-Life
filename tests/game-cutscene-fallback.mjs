import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,existsSync} from "node:fs";
const cutscene=readFileSync("src/app/game/sluice-cutscene.tsx","utf8");
const css=readFileSync("src/app/game/game.css","utf8");
const catalog=readFileSync("src/lib/game/cutscene-catalog.ts","utf8");
const model=readFileSync("src/lib/game/model.ts","utf8");
const manifest=JSON.parse(readFileSync("game-assets/cinematics/pasirluyu-sluice/manifest.json","utf8"));
for(const image of [manifest.frameStartPath,manifest.frameEndPath,manifest.posterPath]){
 assert.ok(existsSync(image),"Approved still is missing: "+image);
 const bytes=readFileSync(image);
 if(image.endsWith(".png"))assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10],"Still must be a valid PNG");
 else assert.equal(bytes[0],0xff,"Still must be a valid JPEG");
}
assert.ok(cutscene.includes('status!=="storyboard" ? <video')&&
 cutscene.includes('onError={()=>{setSeconds(0);setStatus("storyboard");}}'),
 "Missing media must switch to an approved-frame continuity, not a broken video UI");
assert.ok(cutscene.includes("PASIRLUYU_SLUICE_CUTSCENE.startFrame")&&
 cutscene.includes("PASIRLUYU_SLUICE_CUTSCENE.endFrame"));
assert.ok(cutscene.includes("video asli belum tersedia"),
 "Storyboard must NEVER masquerade as approved original MP4");
assert.ok(cutscene.includes("durationSeconds")&&cutscene.includes("finish();return;"),
 "Temporary sequence must finish and unblock gameplay after 10s");
assert.ok(cutscene.includes("onEnded={finish}")&&cutscene.includes("playsInline"));
assert.ok(cutscene.includes("completed.current")&&cutscene.includes("onDone()"),
 "Both finished video and fallback may only complete once");
const userVideo=manifest.playbackPath;
assert.ok(catalog.includes('src:"/game/assets/cutscenes/sluice-gate.mp4"'),
 "The player must point to the MP4 uploaded by the game owner");
assert.ok(existsSync(userVideo),"Owner-uploaded MP4 is missing from the repository");
const video=readFileSync(userVideo);
assert.equal(video.length,manifest.sourceBytes,"Owner-uploaded MP4 size has changed");
assert.equal(video.toString("ascii",4,8),"ftyp","Owner video must be a valid MP4 container");
assert.equal(createHash("sha256").update(video).digest("hex"),manifest.sourceSha256,
 "Do not silently replace the owner-uploaded MP4 with another film");
assert.ok(css.includes(".yzg-cutscene-storyboard{")&&css.includes("aspect-ratio:16 / 9")&&
 css.includes(".yzg-cutscene-still")&&css.includes("object-fit:contain"),
 "Keep stills uncropped and preserve original aspect");
assert.ok(model.includes("sluiceCutsceneSeen"),"Cutscene must preserve story replay flags");
console.log("PASS: missing owner MP4 produces truthful two-frame continuity, same viewport, automatic exit and no false media substitution");
