import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [bundle] = process.argv.slice(2);
assert.ok(bundle, 'Usage: node apply-hud.mjs <PSL-02 review bundle>');
const entry = join(bundle, 'lab', 'psl02', 'index.html');
let page = readFileSync(entry, 'utf8');
const eol = page.includes('\r\n') ? '\r\n' : '\n';

function replaceOnce(marker, replacement) {
  assert.equal(page.split(marker).length, 2, 'Expected unique marker: ' + marker);
  page = page.replace(marker, () => replacement.replaceAll('\n', eol));
}

const css = `
:root{color-scheme:dark}
body{background:#17261a;color:#fbefd1}
main{padding:clamp(8px,2vw,20px)}
h1{font-family:Georgia,serif;font-size:clamp(22px,4vw,34px);color:#ffe5a5}
#psl-view{position:relative;isolation:isolate;border:2px solid #926b39;border-radius:12px;overflow:hidden;background:#769350}
#psl-view:has(#world[hidden]){display:none}
#world{border:0}
#psl-hud{pointer-events:none;position:absolute;inset:0}
.psl-farm-card,#psl-map{background:#2a2318eF;border:2px solid #b99057;box-shadow:0 2px 6px #171b13aa;border-radius:10px}
.psl-farm-card{position:absolute;top:8px;left:8px;padding:7px 11px;line-height:1.2}
.psl-farm-card strong{display:block;font:700 clamp(17px,2vw,24px) Georgia,serif;color:#ffeac0}
.psl-stats{display:flex;gap:.6em;margin:5px 0 0;color:#f8efdb;white-space:nowrap;font-size:clamp(11px,1.4vw,14px)}
.psl-stats span+span{border-left:1px solid #a6875a;padding-left:.6em}
#psl-map{position:absolute;top:8px;right:8px;width:clamp(88px,17%,144px);height:auto}
#psl-tool{display:inline-flex;gap:.6em;align-items:center;background:#513822;border:1px solid #bf945f;border-radius:10px;padding:4px 8px 4px 12px;color:#fff0cb}
#tool{margin:0;min-height:44px;background:#f2dfb3;color:#321e10;border:1px solid #b38443;border-radius:6px;padding:6px 14px}
#tool:focus-visible{outline:3px solid #ffd469;outline-offset:2px}
#psl-controls{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:8px 0 0}
#psl-controls p{margin:0}
.psl-note{color:#e2ddbd}
@media(max-width:600px){.psl-farm-card{padding:6px 7px}.psl-stats{gap:.38em}.psl-stats span+span{padding-left:.38em}}
`;
replaceOnce('</style>', css + '</style>');
const hero = /<h1>PSL-02 Kebun Yanzen[^<]*<\/h1><p>EXPERIMENTAL[^<]*<\/p>/u;
const heading = page.match(hero)?.[0];
assert.ok(heading, 'World V2 experimental heading missing');
replaceOnce(heading, '<h1>Kebun Yanzen</h1><p class="psl-note">Pasirluyu · PSL-02 · Pratinjau eksperimental</p>');
const viewport = '<canvas hidden id="world" width="1280" height="640" aria-label="Kebun Pasirluyu, ketuk tujuan" tabindex="0"></canvas>';
replaceOnce(viewport, `<section id="psl-view" aria-label="Kebun Pasirluyu">
${viewport}
<div id="psl-hud">
  <aside class="psl-farm-card" aria-label="Status kebun">
    <strong>Yanzen</strong>
    <p class="psl-stats"><span>Hari <b id="psl-day">1</b></span><span>Bibit <b id="psl-seeds">12</b></span><span>Panen <b id="psl-harvest">0</b></span></p>
  </aside>
  <canvas id="psl-map" width="192" height="96" role="img" aria-label="Peta kecil posisi Yanzen, kebun, jalan, dan sungai"></canvas>
</div>
</section>`);
const tool = '<label>Alat <select id="tool"><option value="hoe">Cangkul</option><option value="water">Gembor</option><option value="hand">Tangan kosong</option></select></label>';
const interaction = '<p id="interaction" role="status">Ketuk jalan atau objek. WASD/panah, E interaksi, Shift lari, Esc batal.</p>';
replaceOnce(tool, '');
replaceOnce(interaction, '<div id="psl-controls">' + interaction + tool.replace('<label>', '<label id="psl-tool">') + '</div>');
replaceOnce('<legend>Alat dan pengujian dummy</legend>', '<legend>Pengujian lokal</legend>');

const client = `
const refreshPslHud = (() => {
  const map = $("psl-map");
  const mapContext = map.getContext("2d");
  const backdrop = document.createElement("canvas");
  backdrop.width = map.width;
  backdrop.height = map.height;
  const terrain = backdrop.getContext("2d");
  terrain.fillStyle = "#7f9a50";
  terrain.fillRect(0, 0, map.width, map.height);
  function traceMapCurve(points, color, width) {
    const scaled = points.flatMap(([x, y]) => [x * map.width, y * map.height]);
    terrain.strokeStyle = color;
    terrain.lineWidth = width;
    terrain.beginPath();
    terrain.moveTo(...scaled.slice(0, 2));
    terrain.bezierCurveTo(...scaled.slice(2));
    terrain.stroke();
  }
  traceMapCurve(core.D.water, "#477e88", 19);
  for (const road of core.D.roads) traceMapCurve(road.c, "#c6b286", road.w * map.height);
  traceMapCurve(core.D.deck, "#d8be92", 9);
  terrain.fillStyle = "#79563b";
  for (const [x, y, width, height] of core.D.farms) terrain.fillRect(x * 4, y * 4, width * 4, height * 4);
  terrain.fillStyle = "#9d4c32";
  for (const [, , x, y, width, height, kind] of core.D.objects) {
    if (kind === "building") terrain.fillRect(x * 4, y * 4, width * 4, height * 4);
  }
  let priorX, priorY, priorDay, priorSeeds, priorHarvest;
  return function refreshHud() {
    const { x, y, day, seeds, harvest } = s;
    if (x === priorX && y === priorY && day === priorDay && seeds === priorSeeds && harvest === priorHarvest) return;
    [priorX, priorY, priorDay, priorSeeds, priorHarvest] = [x, y, day, seeds, harvest];
    $("psl-day").textContent = day;
    $("psl-seeds").textContent = seeds;
    $("psl-harvest").textContent = harvest;
    mapContext.drawImage(backdrop, 0, 0);
    mapContext.beginPath();
    mapContext.arc((x + .5) * 4, (y + .5) * 4, 5, 0, Math.PI * 2);
    mapContext.fillStyle = "#a22826";
    mapContext.fill();
    mapContext.strokeStyle = "#fff3be";
    mapContext.lineWidth = 2;
    mapContext.stroke();
  };
})();
`;
replaceOnce('}requestAnimationFrame(draw)}', '}refreshPslHud();requestAnimationFrame(draw)}');
replaceOnce(' async function v3Fetch(group,paths){', client + ' async function v3Fetch(group,paths){');
const script = page.match(/<script>([\s\S]+)<\/script>/)?.[1];
assert.ok(script, 'Inline runtime missing');
new Function(script);
writeFileSync(entry, page);
console.log(JSON.stringify({status:'PSL02_HUD_APPLIED',entry}));

