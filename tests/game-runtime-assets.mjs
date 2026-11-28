import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { buildSync } from "esbuild";

const { outputFiles } = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { outdoorSources } from "./src/lib/game/modular-outdoor";
      export { terrainAssets, groundArtKey, roadArtKey } from "./src/lib/game/terrain-art";
      export { ROAD_PATHS, WORLD } from "./src/lib/game/model";
      export { activityAssets } from "./src/lib/game/character-activities";
      export { marketItemAssets } from "./src/lib/game/market-art";
      export { farmEffectAssets, farmEffectKey } from "./src/lib/game/farm-effect-art";
      export { yanzenInteriorAssets } from "./src/lib/game/yanzen-interior-art";
      export { RESIDENT_HOMES, RIVER_FISH_IDS } from "./src/lib/game/model";
    `,
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
});
const runtime = { exports: {} };
runInNewContext(outputFiles[0].text, { module: runtime, exports: runtime.exports });
const {
  outdoorSources, terrainAssets, groundArtKey, roadArtKey, ROAD_PATHS, WORLD, activityAssets, marketItemAssets, farmEffectAssets, farmEffectKey, yanzenInteriorAssets, RESIDENT_HOMES, RIVER_FISH_IDS,
} = runtime.exports;
const prefix = "/game/assets/";
const urls = new Set([
  ...Object.values(outdoorSources).map(path => prefix + path),
  ...Object.values(activityAssets).map(path => prefix + path),
  ...Object.values(marketItemAssets).map(path => prefix + path),
  ...Object.values(farmEffectAssets).map(path => prefix + path),
  ...Object.values(yanzenInteriorAssets).map(path => prefix + path),
  ...RESIDENT_HOMES.map(home => prefix + "residences/" + home.location + ".png"),
  ...RIVER_FISH_IDS.map(id => prefix + "fish/" + id + ".png"),
]);

assert.equal(new Set(Object.values(marketItemAssets)).size,8);
assert.equal(new Set(Object.values(farmEffectAssets)).size,16);
for(const tool of ["hoe","seed","water","harvest"]){
  assert.equal(farmEffectKey(tool,-1),null);
  assert.equal(farmEffectKey(tool,4),null);
  for(let i=0;i<4;i++)assert.equal(farmEffectKey(tool,i),tool+"-"+i);
}
assert.equal(Object.keys(terrainAssets).length,29);
assert.equal(new Set(Object.values(terrainAssets)).size,29);
for(const [location,roads] of Object.entries(ROAD_PATHS)){
  assert.ok(terrainAssets[groundArtKey(location)]);
  roads.forEach((_,index)=>assert.ok(terrainAssets[roadArtKey(location,index)]));
}
for(const key of ["ground","surfaces","road","fence"])assert.ok(!(key in outdoorSources));
assert.deepEqual([WORLD.width,WORLD.height,WORLD.tile],[32,16,20]);
assert.doesNotMatch(readFileSync("src/lib/game/modular-outdoor.ts","utf8"),/roadTexture\(|ground-base\.png|jalan-utama\.png|pagar\.png|permukaan-empat-lokasi\.png/);
assert.equal(yanzenInteriorAssets.shedFrontWall,"locations/yanzen/v9/shed-front-trim.png");
assert.notEqual(createHash("sha256").update(readFileSync("public"+prefix+yanzenInteriorAssets.homeFrontWall)).digest("hex"),
  createHash("sha256").update(readFileSync("public"+prefix+yanzenInteriorAssets.shedFrontWall)).digest("hex"));
const readJson = path => JSON.parse(readFileSync(path, "utf8"));
for (const character of readJson("public/game/data/npc/index.json").characters) {
  urls.add(character.portraitUrl);
}
for (const character of readJson("game-assets/catalog/npc-portrait-register.json").characters) {
  if (character.active) urls.add(character.expressionSheet);
}

function addLiteralUrls(directory) {
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    if (item.isDirectory()) addLiteralUrls(path);
    else if (/\.(?:tsx?|css)$/.test(path)) {
      for (const [url] of readFileSync(path, "utf8").matchAll(/\/game\/assets\/[\w./-]+\.(?:png|webp|jpe?g|svg|mp4|mp3|wav|ogg)\b/g)) {
        urls.add(url);
      }
    }
  }
}
addLiteralUrls("src/lib/game");
addLiteralUrls("src/app/game");

for (const url of urls) {
  assert.ok(url.startsWith(prefix), url);
  const file = "public" + url;
  assert.ok(existsSync(file) && statSync(file).size > 0, "Missing or empty runtime asset: " + url);
}
for (const asset of readJson("game-assets/catalog/runtime-raster-exports.json").assets) {
  assert.ok(urls.has(asset.runtimeFile.slice("public".length)), asset.runtimeFile);
  assert.ok(asset.sourceFile.startsWith("game-assets/masters/"), "Master must be outside public: " + asset.sourceFile);
  const oldPublicPath = asset.sourceFile.replace("game-assets/masters/", "public/game/assets/");
  assert.ok(!urls.has(oldPublicPath.slice("public".length)), "Runtime must not use master: " + oldPublicPath);
  assert.ok(!existsSync(oldPublicPath), "Master still published: " + oldPublicPath);
  const source = readFileSync(asset.sourceFile);
  const exported = readFileSync(asset.runtimeFile);
  assert.equal(createHash("sha256").update(source).digest("hex"), asset.sourceSHA256);
  assert.equal(createHash("sha256").update(exported).digest("hex"), asset.runtimeSHA256);
  assert.deepEqual([exported.readUInt32BE(16), exported.readUInt32BE(20)], asset.canvasSize);
  assert.equal(exported.readUInt8(25), 6, "PNG export must carry an alpha channel");
  assert.ok(exported.length < source.length / 2, asset.runtimeFile);
}
console.log(`PASS: ${urls.size} registered game assets and literal URLs resolve to files`);
