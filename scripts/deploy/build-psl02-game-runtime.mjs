// Build an authenticated-game runtime copy from the optimized, anonymous PSL-02 lab package.
// The source Tester lab stays untouched; frame assets are fetched through a narrow parent proxy.
import { buildSync } from "esbuild";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const optimizedRoot = resolve(process.env.YZ_PSL02_GAME_RUNTIME_INPUT || "dist-psl02-tester/lab/psl02");
const runtimeRoot = resolve("public/game/hd-psl02");
const assetSource = join(optimizedRoot, "assets");
const assetTarget = join(runtimeRoot, "assets");
const htmlPath = join(optimizedRoot, "index.html");
const evidencePath = join(optimizedRoot, "build-evidence.json");
const bridgePath = resolve("scripts/deploy/psl02-game-runtime-bridge.js");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const groups = new Set(["characters", "codex", "environment", "frames", "irrigation", "procedural"]);

assert.ok(existsSync(htmlPath) && existsSync(assetSource), "Run the optimized PSL-02 package build first.");
const evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
assert.equal(evidence.status, "PASS", "Optimized source package must pass its anonymous smoke checks.");
assert.match(evidence.sourceSha, /^[0-9a-f]{40}$/);
function replaceOnce(text, needle, replacement, label) {
  const first = text.indexOf(needle);
  assert.notEqual(first, -1, "Runtime integration anchor missing: " + label);
  assert.equal(text.indexOf(needle, first + needle.length), -1, "Runtime integration anchor is ambiguous: " + label);
  return text.slice(0, first) + replacement + text.slice(first + needle.length);
}
function replaceRepeated(text, needle, replacement, expectedCount, label) {
  const count = text.split(needle).length - 1;
  assert.equal(count, expectedCount, "Runtime integration anchors changed: " + label);
  return text.split(needle).join(replacement);
}

let html = readFileSync(htmlPath, "utf8").replace(/\r\n/g, "\n");
const originalFetch = 'const response=await fetch("/lab/psl02/assets/"+group+"/"+path,{credentials:"omit",redirect:"error"});';
html = replaceOnce(html, originalFetch, 'const response=await requestParentAsset(group,path);', "asset proxy");
html = replaceOnce(
  html,
  'const res=await fetch("/lab/psl02/assets/irrigation/"+row.file,{credentials:"omit",redirect:"error"});',
  'const res=await requestParentAsset("irrigation",row.file);',
  "irrigation asset proxy"
);
html = replaceRepeated(
  html,
  'const response=await fetch("/lab/psl02/assets/codex/"+row.file,{credentials:"omit",redirect:"error"});',
  'const response=await requestParentAsset("codex",row.file);',
  2,
  "Codex asset proxy"
);
const inggitSpriteAnchor = 'function paintEnvironmentObject(o){if($("blueprint-only").checked)return false;const parts=ENVIRONMENT_ASSETS.filter(r=>r.owner===o[0]);if(!parts.length||!parts.every(r=>environmentImages.has(r.path)))return false;';
html = replaceOnce(html, inggitSpriteAnchor, [
  'let inggitSprite=null;',
  'async function loadInggitSprite(){const response=await requestParentAsset("characters","C08/idle/south/warung-counter.png");if(!response.ok)throw Error("Inggit HD asset unavailable");const bitmap=await createImageBitmap(new Blob([await response.arrayBuffer()],{type:"image/png"}));if(bitmap.width!==1199||bitmap.height!==1312){bitmap.close();throw Error("Inggit HD dimensions mismatch")}inggitSprite=bitmap}',
  'function drawInggitActor(o){if(!EMBEDDED||!s.warungStaffed||!inggitSprite)return;const scale=30/1097,cx=(o[2]+o[4]/2)*TILE-16,counter=environmentPlacement(ENVIRONMENT_ASSETS.find(r=>r.owner==="warung"&&r.path==="locations/inggit/sunda/service-counter.png"),o),anchorY=counter.top+.5;ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(inggitSprite,cx-582*scale,anchorY-1214*scale,1199*scale,1312*scale);ctx.restore()}',
  inggitSpriteAnchor,
].join("\n"), "C08 sprite renderer");
html = replaceOnce(
  html,
  'for(const bitmap of environmentImages.values())bitmap.close();environmentImages=next;\n  $("environment-status")',
  'for(const bitmap of environmentImages.values())bitmap.close();environmentImages=next;\n  if(EMBEDDED){try{await loadInggitSprite()}catch{inggitSprite=null}}\n  $("environment-status")',
  "C08 sprite load"
);
html = replaceOnce(
  html,
  'ctx.drawImage(environmentImages.get(r.path),p.left,p.top,p.width,p.height)}return true}',
  'ctx.drawImage(environmentImages.get(r.path),p.left,p.top,p.width,p.height);if(EMBEDDED&&o[0]==="warung"&&r.path==="locations/inggit/sunda/tea-jar.png")drawInggitActor(o)}return true}',
  "C08 warung depth layer"
);
html = replaceOnce(
  html,
  'function context(x,y,point=null){const o=objectAt(x,y,point);return o?o[0]==="faucet"?"faucet":o[1]:x===3&&y===4?"home":core.farm(x,y)?"farm":null}',
  'function context(x,y,point=null){if(residentAt(x,y))return "resident";const o=objectAt(x,y,point);return o?o[0]==="faucet"?"faucet":o[1]:x===3&&y===4?"home":x===11&&y===4?"shed":core.farm(x,y)?"farm":EMBEDDED&&rodSelected&&isCastWater(x,y)?"fish":null}',
  "shed interaction context"
);
const actAnchor = 'function act(x,y,kind){const d=Object.keys(DIR).find(d=>s.x+DIR[d][0]===x&&s.y+DIR[d][1]===y);if(!d)return;s={...s,dir:d};';
const actBridge = [
  'function act(x,y,kind){const d=Object.keys(DIR).find(d=>s.x+DIR[d][0]===x&&s.y+DIR[d][1]===y);if(!d)return;s={...s,dir:d};',
  '  if(EMBEDDED){',
  '   if(runtimePaused)return;',
  '   const resident=residentAt(x,y);if(resident){postToParent("action",{payload:{action:"resident",id:resident.id,position:bridgePosition()}});return}',
  '   const position=bridgePosition(),home=core.D.targets.home,shed=core.D.targets.shed,faucet=core.D.objects.find(o=>o[0]==="faucet"),target=objectAt(x,y);',
  '   if(x===home[0]&&y===home[1])postToParent("action",{payload:{action:"enter-home",position}});',
  '   else if(x===shed[0]&&y===shed[1])postToParent("action",{payload:{action:"enter-shed",position}});',
  '   else if(faucet&&x===faucet[2]&&y===faucet[3])postToParent("action",{payload:{action:"irrigate",position}});',
  '   else if(target?.[0]==="nursery")postToParent("action",{payload:{action:"nursery",position}});',
  '   else if(kind==="fish"&&canCastHere())postToParent("action",{payload:{action:"fish",position}});',
  '   else if(target?.[0]==="feeder")postToParent("action",{payload:{action:"poultry",command:"feed",position}});',
  '   else if(target?.[0]==="coop")postToParent("action",{payload:{action:"poultry",command:"collect",position}});',
  '   else if(target?.[0]==="warung")postToParent("action",{payload:{action:"warung",position}});',
  '   else if(core.farm(x,y)){',
  '    const p=s.plots[x+","+y],tool=$("tool").value,command=p?.stage===3?"harvest":p?.stage===-1?"plant":!p&&tool==="hoe"?"hoe":p?.stage>=0&&tool==="water"?"water":null;',
  '    if(command)postToParent("action",{payload:{action:"farm",command,tile:{x,y},direction:directionFromCore(d),position}});',
  '   }',
  '   return;',
  '  }'
].join("\n");
html = replaceOnce(html, actAnchor, actBridge, "authenticated action forwarding");
const facingActionAnchor = 'function facingAction(){if(world.hidden||gameMenu.open)return;cancel();const [dx,dy]=DIR[s.dir],x=s.x+dx,y=s.y+dy,kind=context(x,y);if(kind)act(x,y,kind);else status("Hadapkan Yanzen ke objek atau petak.")}';
const facingActionBridge = [
  'function facingAction(){if(world.hidden||gameMenu.open)return;cancel();const [dx,dy]=DIR[s.dir],x=s.x+dx,y=s.y+dy,kind=context(x,y);',
  ' if(EMBEDDED&&rodSelected&&canCastHere()){postToParent("action",{payload:{action:"fish",position:bridgePosition()}});return}',
  ' if(EMBEDDED&&kind==="farm"){',
  '  const p=s.plots[x+","+y],tool=$("tool").value,command=p?.stage===3?"harvest":p?.stage===-1?"plant":!p&&tool==="hoe"?"hoe":p?.stage>=0&&tool==="water"?"water":null;',
  '  if(command)postToParent("action",{payload:{action:"farm",command,tile:{x,y},direction:directionFromCore(s.dir),position:bridgePosition()}});',
  '  else status("Pilih alat sesuai kondisi petak.");',
  '  return;',
  ' }',
  ' if(kind)act(x,y,kind);else status("Hadapkan Yanzen ke objek atau petak.")',
  '}'
].join("\n");
html = replaceOnce(html, facingActionAnchor, facingActionBridge, "direct farm action bridge");
html = replaceOnce(
  html,
  'if(k==="Escape"||k==="p"){e.preventDefault();openGameMenu();return}',
  'if(k==="Escape"||k==="p"){e.preventDefault();if(EMBEDDED)postToParent("open-phone");else openGameMenu();return}',
  "escape key routing"
);
html = replaceOnce(
  html,
  'const manual=gameMenu.open?null:(held||padDir),run=shift||autoRun||(!held&&padDir&&touchRun);',
  'const manual=(gameMenu.open||runtimePaused)?null:(held||padDir),run=!runtimePaused&&(shift||autoRun||(!held&&padDir&&touchRun));',
  "paused movement"
);
html = replaceOnce(
  html,
  'if(now-lastReport>250){lastReport=now;loadVisibleCodexCandidates();',
  'if(now-lastReport>250){lastReport=now;loadVisibleCodexCandidates();if(EMBEDDED)reportBridgePosition();',
  "HD position snapshots"
);
const gear = buildSync({
  entryPoints: ["src/lib/game/fishing-visuals.ts"], bundle:true, write:false,
  format:"iife", globalName:"sharedFishing", platform:"browser", target:"es2020"
}).outputFiles[0].text;
const actors = buildSync({
  stdin:{contents:`
    export {farmTimings, farmHands, activityFrame} from "./src/lib/game/character-activities";
    export {a01QaActivity} from "./src/lib/game/a01-runtime-qa";
  `,resolveDir:process.cwd()},
  bundle:true,write:false,format:"iife",globalName:"sharedActors",platform:"browser",target:"es2020"
}).outputFiles[0].text;
const duration = readFileSync("src/lib/game/npc-motion.ts","utf8").match(/export const STEP_DURATION = (\d+);/);
assert.ok(duration);
html=replaceOnce(html,"function groundAt(x,y){","function groundAt(x,y){return !occupiedByResident(x,y)&&staticGroundAt(x,y)} function staticGroundAt(x,y){","resident collision");
html=replaceOnce(html,"const ordered=[...D.objects","const ordered=[...drawResidents(dt),...D.objects","resident depth");
html=replaceOnce(html,"const active=updateWalk(dt,manual,run);","const origin=center();const active=updateWalk(dt,manual,run);","gait distance");
html=replaceOnce(html,"const key=clip+s.dir;if(key!==previous){phase=0;previous=key}else phase+=dt/1000;",
  "const key=clip;if(key!==previous){phase=0;previous=key}const foot=center();phase+=active?Math.hypot(foot[0]-origin[0],foot[1]-origin[1])/TILE*(run?.14:.23):dt/1000;",
  "gait follows displacement");
html=replaceOnce(html,"const [a,b]=queue[0],distance=", "const [a,b]=queue[0];if(occupiedByResident(a,b)){cancel();return false}const distance=", "stop before a crossing resident");
const bridge = actors + "\nsharedActors.stepDuration=" + duration[1] + ";\n" + gear + "\n" + readFileSync(bridgePath, "utf8").trim();
html = replaceOnce(html, "draw:()=>actor(x,y,active)", "draw:()=>{if(!drawPlayerMotion(x,y,now,active))actor(x,y,active);drawBridgeFishing(now)}", "world-space HD fishing");
html = replaceOnce(html, 'const keys={w:"back",s:"front",a:"left",d:"right"};',
  'const keys={w:"back",s:"front",a:"left",d:"right",ArrowUp:"back",ArrowDown:"front",ArrowLeft:"left",ArrowRight:"right"};', "arrow movement after canvas focus");
html = replaceOnce(html, " async function v3Fetch(group,paths){", bridge + "\n async function v3Fetch(group,paths){", "message bridge");
html = replaceOnce(
  html,
  ' // Keep the opaque splash over the canvas until the first complete frame has been composed.\n $("world").hidden=false;',
  ' if(EMBEDDED){postToParent("ready");await waitForInitialBridgeSync();}\n // Keep the opaque splash over the canvas until the first complete frame has been composed.\n $("world").hidden=false;',
  "parent sync before first frame"
);
html = replaceOnce(
  html,
  '}catch(error){\n $("world").hidden=true;',
  '}catch(error){\n if(EMBEDDED)postToParent("blocked",{message:"Peta HD belum berhasil dimuat."});\n $("world").hidden=true;',
  "runtime failure reporting"
);
// The hidden Lab dialog must not try to take focus from the parent game.
html = replaceOnce(html, 'id="resume-game" autofocus', 'id="resume-game"', "embedded dialog focus");
const embeddedCss = [
  'html,html body{width:100%!important;height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important;overscroll-behavior:none!important;background:transparent!important}',
  'main{position:fixed!important;inset:0!important;box-sizing:border-box!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;margin:0!important;padding:0!important;overflow:hidden!important;display:block!important;background:transparent!important}',
  'main>h1,main>.psl-note,main>#tester-ready,#psl-hud,#mobile-controls,#psl-controls,#game-menu,main>details{display:none!important}',
  '#psl-view{position:fixed!important;inset:0!important;box-sizing:border-box!important;width:100vw!important;height:100vh!important;height:100dvh!important;margin:0!important;border:0!important;border-radius:0!important;overflow:hidden!important;display:block!important;background:transparent!important}',
  '#world{position:absolute!important;inset:0!important;box-sizing:border-box!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;aspect-ratio:auto!important;object-fit:contain!important;touch-action:none!important}',
  '#world[hidden]{display:none!important}#world:not([hidden]){display:block!important}',
  '#boot-splash{position:fixed!important;inset:0!important;z-index:999!important;display:grid!important;place-content:center!important;gap:10px!important;margin:0!important;padding:24px!important;background:#829b62!important;color:#203829!important;text-align:center!important}',
  '#boot-splash[hidden]{display:none!important}#boot-splash p{margin:0}'
].join("\n");
html = replaceOnce(html, "</style>", embeddedCss + "</style>", "embedded presentation");
const scriptTags = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.equal(scriptTags.length, 1, "Runtime copy must keep a single inline game script.");
new Function(scriptTags[0][1]);
assert.equal(assetTarget, join(runtimeRoot, "assets"), "Runtime cleanup target must stay inside the generated package.");
rmSync(assetTarget, { recursive: true, force: true });
mkdirSync(assetTarget, { recursive: true });
const files = [];
function copyTree(source, target) {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    assert.ok(!entry.isSymbolicLink(), "Runtime assets cannot use symlinks.");
    const from = join(source, entry.name);
    const to = join(target, entry.name);
    if (entry.isDirectory()) {
      mkdirSync(to, { recursive: true });
      copyTree(from, to);
      continue;
    }
    assert.ok(entry.isFile(), "Runtime package contains a non-file entry.");
    const relativePath = relative(assetSource, from).split(sep).join("/");
    const group = relativePath.split("/")[0];
    assert.ok(groups.has(group), "Unexpected runtime asset group: " + group);
    assert.ok(!relativePath.split("/").some(part => part === "." || part === ".."));
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
    const bytes = readFileSync(to);
    files.push({ path: relativePath, sha256: hash(bytes), bytes: bytes.length });
  }
}
copyTree(assetSource, assetTarget);
const c08Source = resolve("game-assets/masters/characters/C08/world-hd/counter-idle-south-pixel-candidate.png");
const c08Relative = "characters/C08/idle/south/warung-counter.png";
const c08Target = join(assetTarget, ...c08Relative.split("/"));
const c08Bytes = readFileSync(c08Source);
const c08Hash = hash(c08Bytes);
assert.equal(c08Hash, "e9fc403074c32c4429e08f300992da1b0d552ff580d03b6d9443cc3dcea4a5c5", "C08 runtime candidate changed; review and update its manifest first.");
assert.equal(c08Bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "C08 runtime candidate must be PNG.");
assert.equal(c08Bytes.readUInt32BE(16), 1199, "C08 runtime candidate width changed.");
assert.equal(c08Bytes.readUInt32BE(20), 1312, "C08 runtime candidate height changed.");
mkdirSync(dirname(c08Target), { recursive: true });
copyFileSync(c08Source, c08Target);
files.push({ path: c08Relative, sha256: c08Hash, bytes: c08Bytes.length });
assert.ok(files.length >= 100, "Optimized HD runtime package is incomplete.");
const runtimeManifest = {
  schemaVersion: 1,
  sourceSha: evidence.sourceSha,
  status: "QA_CANDIDATE",
  scope: "authenticated local game, PSL-02 HD field; Legacy scenes remain available",
  characterCandidates: [{ id: "C08", direction: "south", pose: "warung-counter", path: c08Relative, source: "game-assets/masters/characters/C08/world-hd/counter-idle-south-pixel-candidate.png", status: "REVIEW_REQUIRED", visibleHeightWorldPx: 30, alphaBoundsAt128: [290, 117, 874, 1214], footPivot: [582, 1214] }],
  files: files.sort((a, b) => a.path.localeCompare(b.path)),
};
writeFileSync(join(runtimeRoot, "index.html"), html.replace(/\r\n/g, "\n"));
writeFileSync(join(runtimeRoot, "runtime-source-manifest.json"), JSON.stringify(runtimeManifest, null, 2) + "\n");
console.log("PSL02_GAME_RUNTIME=BUILT " + JSON.stringify({ sourceSha: evidence.sourceSha, files: files.length, bytes: files.reduce((n, file) => n + file.bytes, 0) }));
