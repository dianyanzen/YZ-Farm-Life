import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";

const read=path=>readFileSync(path,"utf8");
const client=read("src/app/game/game-client.tsx");
const panel=read("src/app/game/dialogue-panel.tsx");
const css=read("src/app/game/game.css");
const model=read("src/lib/game/model.ts");

const panelStart=client.indexOf("<DialoguePanel key=");
const marketStart=client.indexOf('<details className="yzg-market"');
assert.ok(panelStart>=0 && marketStart>panelStart,"Shop actions must follow NPC dialogue, not cover the speaker");
assert.ok(client.includes("FISH_IDS.filter(id=>game.fishing.fish[id]>0)"),
  "Only owned fish should create sell cards");
assert.ok(client.includes('src={"/game/assets/"+marketItemAssets[item]}'),
  "Each sell card must display its corresponding individual item file");
assert.ok(!client.includes('<NextImage src="/game/assets/tiles/fish-market.png"'),
  "Loose decorative fish strip must not return above conversation");
assert.ok(client.includes('open={dialogue.title==="Lapak pasar"}'),
  "Keep the merchant section open after a purchase or sale");
assert.ok(panel.includes('dialogue.emotions?.[page] ?? dialogue.emotion'),
  "Dialogue needs its eight-expression portrait behavior");
assert.ok(panel.includes('backgroundPosition: `${(column / 7) * 100}% center`'),
  "Portrait calibration must not rewrite source pixel art");
assert.ok(panel.includes('className="yzg-sr-only">Bagian'),
  "Page count must remain accessible without cluttering the player UI");
assert.doesNotMatch(css,/widi-shop-atlas\.png|ayu-shop-atlas\.png|fish-market\.png/);
assert.doesNotMatch(client,/backgroundPosition:fish\.frame|yzg-market-sprite--ayu|yzg-market-sprite--widi/);
const art=read("src/lib/game/market-art.ts");
const itemPaths=[...art.matchAll(/:\s*"((?:market|fish)\/[^"]+)"/g)].map(m=>m[1]);
assert.equal(itemPaths.length,8,"All eight merchant commodities need their own file");
assert.equal(new Set(itemPaths).size,8);
for(const path of itemPaths)assert.ok(existsSync("public/game/assets/"+path),path);
assert.ok(css.includes("max-height:min(72dvh,620px)"),
  "Mobile dialogue must leave some world visible");
assert.ok(model.includes("Widi · Lapak pancing") && model.includes("FISH_IDS.some(fish=>s.fishing.fish[fish]>0)"),
  "Widi must speak briefly and react to the player's fish inventory");

assert.ok(client.includes('SluiceCutscene') && client.includes('game.personalQuests?.A03?.phase===2'),
 "Sluice cutscene should happen only as a quest beat");
assert.ok(css.includes("yzg-cutscene-skip") && css.includes("yzg-cutscene-video"),
 "Mobile cutscene player and skip must exist");

const cinematic=read("src/app/game/sluice-cutscene.tsx");
const newSkill=read(".agents/skills/yz-farm-cutscene/SKILL.md");
assert.ok(cinematic.includes("PASIRLUYU_SLUICE_CUTSCENE")&&cinematic.includes("videoRef")&&cinematic.includes("onEnded={finish}")&&cinematic.includes("onError"),
  "Cinematic must play the owner-supplied video and support reliable fallback");
const keyframes=newSkill.match(/^## Keyframe contract\s*\r?\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1] ?? "";
assert.match(keyframes,/The start frame shows the state before the action/i,
  "The start frame must establish the state before the action");
assert.match(keyframes,/The end frame shows the result/i,
  "The end frame must show the result");
assert.match(keyframes,/Preserve geography, identities, props and camera direction/i,
  "The frames must preserve visual continuity");
assert.match(keyframes,/Produce two separate images.*identical dimensions and aspect ratio/i,
  "The two reference images must be separate and use the same format");
assert.ok(client.includes('{ id: "memories", name: "Kenangan"')&&client.includes('phoneTab === "memories"')&&client.includes("Putar ulang adegan"),
  "Kenangan must be a visible YZ Phone app, not hidden in Kronik");
const sprite=readFileSync("public/game/assets/portraits/C07.png");
assert.deepEqual([sprite.readUInt32BE(16),sprite.readUInt32BE(20)],[1536,256],"Remastered Widi must stay 8×192x256");
assert.ok(sprite.byteLength<40000,"Keep remastered Widi pixel art fast on mobile");
console.log("PASS: merchant conversation flow, owned-fish artwork, mobile dialogue layout and portrait calibration");
