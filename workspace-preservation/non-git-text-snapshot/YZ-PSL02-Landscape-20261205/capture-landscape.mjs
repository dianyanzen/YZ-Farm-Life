import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const entry = '/lab/psl02/';
const scriptPath = fileURLToPath(import.meta.url);
const worktree = join(dirname(dirname(scriptPath)), 'YZ-Tester-e0b13be3');
const { chromium } = createRequire(join(worktree, 'package.json'))('@playwright/test');
const [bundleArg, evidenceArg, ...extraArgs] = process.argv.slice(2);
assert.ok(bundleArg && evidenceArg && extraArgs.length % 2 === 0,
  'Usage: node capture-psl02.mjs <World V2 bundle> <new evidence directory> [<extra procedural asset path> <sha256>]...');
const bundle = realpathSync(resolve(bundleArg));
const evidence = join(realpathSync(dirname(resolve(evidenceArg))), basename(resolve(evidenceArg)));
for (const base of [bundle, realpathSync(worktree)]) {
  const path = relative(base, evidence);
  assert.ok(path === '..' || path.startsWith('..' + sep) || isAbsolute(path), 'Evidence must stay outside the bundle and worktree');
}
mkdirSync(evidence);

const files = new Map();
function inventory(directory) {
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    if (item.isDirectory()) {
      inventory(path);
      continue;
    }
    assert.ok(item.isFile(), 'Only ordinary files and directories may be served');
    const key = '/' + relative(bundle, path).split(sep).join('/');
    assert.match(key, /^\/lab\/psl02\/(?:index\.html|assets\/frames\/manifest\.json|assets\/(?:frames|environment|procedural)\/[A-Za-z0-9_./-]+\.png)$/);
    files.set(key, readFileSync(path));
  }
}
inventory(bundle);
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
const extras = [];
for (let index = 0; index < extraArgs.length; index += 2) {
  const extra = { path: extraArgs[index], sha256: extraArgs[index + 1] };
  assert.match(extra.path, /^\/lab\/psl02\/assets\/procedural\/[A-Za-z0-9_-]+\.png$/);
  assert.match(extra.sha256, /^[a-f0-9]{64}$/);
  assert.ok(files.has(extra.path), 'Expected additional procedural asset missing');
  assert.equal(digest(files.get(extra.path)), extra.sha256, 'Additional procedural asset hash mismatch');
  assert.ok(!extras.some(asset => asset.path === extra.path), 'Additional asset specified more than once');
  extras.push(extra);
}
assert.equal(files.size, 445 + extras.length, 'Unexpected number of files in World V2 review bundle');
const inventorySha256 = digest(JSON.stringify([...files].sort(([a], [b]) => a.localeCompare(b, 'en')).map(([key, bytes]) => [key, digest(bytes)])));
const canonical = key => key === entry ? entry + 'index.html' : key;
const server = createServer((request, response) => {
  const key = canonical(request.url);
  if (request.method !== 'GET' || !files.has(key)) {
    response.writeHead(404).end();
    return;
  }
  const mime = key.endsWith('.png') ? 'image/png' : key.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
  response.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(files.get(key));
});

function browserOptions() {
  const explicit = process.env.CHROMIUM_PATH;
  if (explicit) {
    assert.ok(isAbsolute(explicit) && statSync(explicit).isFile());
    return { executablePath: explicit };
  }
  if (process.platform === 'win32') {
    const bases = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
    const browsers = [['Google', 'Chrome', 'Application', 'chrome.exe'], ['Microsoft', 'Edge', 'Application', 'msedge.exe']];
    for (const base of bases) {
      for (const parts of browsers) {
        const executablePath = join(base, ...parts);
        if (existsSync(executablePath) && statSync(executablePath).isFile()) return { executablePath };
      }
    }
  }
  return {};
}

const scenarios = [
  { name: 'farmhouse-boundary', tile: [8, 3], section: { min: [6, 0], max: [9, 2] }, direction: 'back' },
  { name: 'south-soil-tilled', tile: [3, 12], section: { min: [2, 12], max: [3, 12] }, direction: 'left', variant: 'tilled' },
  { name: 'south-soil-wet', tile: [3, 12], section: { min: [2, 12], max: [3, 12] }, direction: 'left', variant: 'wet' },
  { name: 'house-yard', tile: [4, 4], section: { min: [1, 1], max: [5, 4] }, direction: 'front' },
  { name: 'shed-approach', tile: [11, 4], section: { min: [10, 1], max: [12, 4] }, direction: 'front' },
  { name: 'north-plots', tile: [5, 7], section: { min: [2, 8], max: [9, 10] }, soil: 'tilled', direction: 'front' },
  { name: 'south-crop-stages', tile: [5, 12], section: { min: [2, 12], max: [7, 15] }, soil: 'planted', direction: 'front' },
  { name: 'irrigation', tile: [9, 12], section: { min: [9, 12], max: [10, 13] }, irrigation: true, direction: 'right' },
  { name: 'nursery', tile: [15, 2], section: { min: [15, 1], max: [15, 2] }, direction: 'back' },
  { name: 'compost', tile: [43, 16], section: { min: [43, 15], max: [43, 16] }, direction: 'back' },
  { name: 'roadside', tile: [14, 8], section: { min: [14, 7], max: [18, 9] }, direction: 'front' },
  { name: 'river-crossing', tile: [23, 20], section: { min: [21, 18], max: [25, 21] }, direction: 'front' },
  { name: 'warung', tile: [33, 7], section: { min: [31, 4], max: [35, 7] }, direction: 'front' },
  { name: 'east-yard', tile: [41, 10], section: { min: [39, 9], max: [43, 13] }, direction: 'front' },
];

async function usePlot(page, name) {
  const canvas = page.locator('#world');
  await canvas.scrollIntoViewIfNeeded();
  async function tapTile(x, y) {
    const point = await page.evaluate(([x, y]) => {
      const r = world.getBoundingClientRect();
      const cx = ((x + 0.5) * TILE - camera.x) / camera.w;
      const cy = ((y + 0.5) * TILE - camera.y) / camera.h;
      if (cx < 0 || cx >= 1 || cy < 0 || cy >= 1) throw new Error('Input fixture tile outside canvas');
      return { x: r.left + cx * r.width, y: r.top + cy * r.height };
    }, [x, y]);
    if (name === 'mobile') await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
  }
  async function settleTile(x, y) {
    await tapTile(x, y);
    await page.waitForFunction(([x, y]) => {
      const [cx, cy] = center();
      return s.x === x && s.y === y && pos.x === x && pos.y === y &&
        Math.abs(camera.x - clamp(cx - camera.w / 2, 0, MW - camera.w)) < 0.2 &&
        Math.abs(camera.y - clamp(cy - camera.h / 2, 0, MH - camera.h)) < 0.2;
    }, [x, y]);
  }

  await settleTile(6, 6);
  await settleTile(3, 7);
  await tapTile(2, 8);
  await page.waitForFunction(() => s.plots['2,8']?.stage === -1 && proceduralUsed.has('plot-2-8-soil-tilled.png'));
  await tapTile(2, 8);
  await page.waitForFunction(() => s.plots['2,8']?.stage === 0 && s.seeds === 11);
  await page.locator('#tool').selectOption('water');
  for (let stage = 1; stage <= 3; stage++) {
    await canvas.scrollIntoViewIfNeeded();
    await tapTile(2, 8);
    await page.waitForFunction(() => s.plots['2,8']?.wet && proceduralUsed.has('plot-2-8-soil-wet.png'));
    await page.locator('#day').click();
    await page.waitForFunction(stage => s.plots['2,8']?.stage === stage && !s.plots['2,8'].wet, stage);
  }
  await canvas.scrollIntoViewIfNeeded();
  await tapTile(2, 8);
  await page.waitForFunction(() => s.harvest === 1 && s.plots['2,8']?.stage === 1);
  await settleTile(8, 11);
  await settleTile(8, 12);
  await tapTile(10, 12);
  await page.waitForFunction(() => s.irrigation && s.plots['2,8']?.wet);
  await tapTile(10, 12);
  await page.waitForFunction(() => !s.irrigation);
  assert.equal(await page.locator('#tool').inputValue(), 'water');
  return await page.evaluate(input => ({
    input,
    samplePlot: '2,8',
    seeds: s.seeds,
    harvest: s.harvest,
    day: s.day,
    irrigationToggleVerified: true,
    visibleCropStates: [0, 1, 2, 3].every(stage => proceduralUsed.has('plot-2-8-crop-' + stage + '.png')),
  }), name === 'mobile' ? 'touchscreen' : 'mouse');
}

async function checkHud(page) {
  if (!await page.locator('#psl-view').count()) return null;
  await page.locator('#world').scrollIntoViewIfNeeded();
  assert.ok(await page.locator('#psl-map').isVisible());
  assert.ok(await page.locator('#psl-tool').isVisible());
  await page.waitForFunction(() => ['day', 'seeds', 'harvest'].every(key => $('psl-' + key).textContent === String(s[key])));
  const metrics = await page.evaluate(() => {
    const card = document.querySelector('.psl-farm-card').getBoundingClientRect();
    const point = { x: card.x + card.width / 2, y: card.y + card.height / 2 };
    const map = $('psl-map');
    const marker = [...map.getContext('2d').getImageData((s.x + .5) * 4, (s.y + .5) * 4, 1, 1).data];
    return {
      day: $('psl-day').textContent,
      seeds: $('psl-seeds').textContent,
      harvest: $('psl-harvest').textContent,
      marker,
      passesPointerThrough: document.elementFromPoint(point.x, point.y) === world,
    };
  });
  assert.deepEqual(metrics.marker, [162, 40, 38, 255]);
  assert.equal(metrics.passesPointerThrough, true);
  return metrics;
}

async function capture(page, name, scenario) {
  const details = await page.evaluate(({ tile, section, soil, irrigation, direction, variant, expectedExtras }) => {
    const [x, y] = tile;
    if (core.blocked(x, y) || !core.route(core.initial(), [[x, y]])) throw new Error('Visual fixture placement is unreachable');
    release();
    s = { ...core.initial(), x, y, dir: direction, irrigation: Boolean(irrigation) };
    pos = { x, y };
    if (soil) {
      const [a, b, w, h] = core.D.farms[soil === 'tilled' ? 0 : 1];
      for (let cy = b; cy < b + h; cy++) {
        for (let cx = a; cx < a + w; cx++) {
          s.plots[cx + ',' + cy] = { wet: (cx - a) % 2 === 1, stage: soil === 'tilled' ? -1 : cy - b, yields: 0 };
        }
      }
    }

    if (variant) s.plots['2,12'] = { wet: variant === 'wet', stage: -1, yields: 0 };
    proceduralUsed.clear();
    follow(true);
    phase = 0;
    ambientTime = 0;
    last = 0;
    lastReport = 0;
    draw(1);
    if (typeof refreshPslHud === 'function') {
      const map = $('psl-map');
      const marker = map.getContext('2d').getImageData((x + .5) * 4, (y + .5) * 4, 1, 1).data;
      if ([...marker].join(',') !== '162,40,38,255') throw new Error('Minimap marker does not match fixture position');
    }
    const required = Object.entries(s.plots).flatMap(([key, plot]) => {
      const prefix = 'plot-' + key.replace(',', '-');
      const names = [prefix + '-soil-' + (plot.wet ? 'wet' : 'tilled') + '.png'];
      if (plot.stage >= 0) names.push(prefix + '-crop-' + plot.stage + '.png');
      return names;
    });
    const fits = section.min[0] * TILE >= camera.x && section.min[1] * TILE >= camera.y &&
      (section.max[0] + 1) * TILE <= camera.x + camera.w && (section.max[1] + 1) * TILE <= camera.y + camera.h;
    return {
      camera: [camera.x * 2, camera.y * 2, camera.w * 2, camera.h * 2],
      tile: [s.x, s.y],
      sectionFits: fits,
      activePlotCount: Object.keys(s.plots).length,
      renderedPlotAssets: required.filter(asset => proceduralUsed.has(asset)).length,
      expectedPlotAssets: required.length,
      extrasRendered: expectedExtras.filter(asset => proceduralUsed.has(asset)),
      sceneryAnchorsInFrame: reviewScenery.filter(([, x, y]) => x*TILE >= camera.x && x*TILE <= camera.x+camera.w &&
        y*TILE >= camera.y && y*TILE <= camera.y+camera.h).map(([id]) => id),
    };
  }, { ...scenario, expectedExtras: extras.map(asset => basename(asset.path)) });

  assert.ok(details.sectionFits, name + ': inspection section cropped at ' + scenario.name);
  assert.equal(details.renderedPlotAssets, details.expectedPlotAssets, scenario.name + ': missing plot assets');
  const file = name + '-' + scenario.name + '.png';
  const shell = page.locator('#psl-view');
  const surface = await shell.isVisible() ? shell : page.locator('#world');
  await surface.screenshot({ path: join(evidence, file), animations: 'disabled' });
  return { ...details, file, sha256: digest(readFileSync(join(evidence, file))) };
}

let browser;
try {
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ok);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ headless: true, ...browserOptions() });
  const results = [];
  const devices = [
    ['desktop', { viewport: { width: 1280, height: 900 } }],
    ['mobile', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ];
  for (const [name, options] of devices) {
    const page = await browser.newPage({ ...options, reducedMotion: 'reduce' });
    const unexpected = [];
    const errors = [];
    const seen = new Set();
    try {
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin !== origin || url.search || request.method() !== 'GET' || !files.has(canonical(url.pathname))) {
          unexpected.push(url.origin === origin ? 'UNEXPECTED_LOCAL' : 'OUTBOUND');
          return route.abort();
        }
        seen.add(canonical(url.pathname));
        return route.continue();
      });
      await page.goto(origin + entry);
      await page.waitForFunction(() => document.getElementById('tester-ready').textContent.startsWith('V3_READY'), null, { timeout: 120000 });
      const gameplay = await usePlot(page, name);
      assert.equal(gameplay.visibleCropStates, true);
      assert.equal(gameplay.day, 4);
      assert.equal(gameplay.harvest, 1);
      const hud = await checkHud(page);

      // Drain the already scheduled animation frame, then capture the real renderer at a fixed phase.
      await page.evaluate(async () => {
        const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = () => 0;
        await new Promise(resolve => raf(resolve));
      });
      const frames = [];
      for (const scenario of scenarios) frames.push(await capture(page, name, scenario));
      const anchors = await page.evaluate(() => reviewScenery.map(([id,x,y])=>[id,core.blocked(Math.floor(x),Math.floor(y))]));
      assert.equal(anchors.length, 3);
      assert.ok(anchors.every(([, blocked]) => blocked));
      for (const [scenario,id] of [['house-yard','yard-banana'],['farmhouse-boundary','yard-fence'],['river-crossing','river-rock']]) {
        const frame = frames.find(frame => frame.file === name + '-' + scenario + '.png');
        assert.ok(frame?.sceneryAnchorsInFrame.includes(id), name + ' did not frame ' + id);
        assert.ok(frame.extrasRendered.includes(id + '.png'), name + ' did not draw ' + id);
      }
      for (const asset of extras) {
        assert.ok(frames.some(frame => frame.extrasRendered.includes(basename(asset.path))), 'Additional asset was never drawn: ' + asset.path);
      }
      const layout = await page.evaluate(() => ({
        logicalWorld: [core.W * core.T, core.H * core.T],
        tile: core.T,
        bodyHeight: BODY,
        assetsLoaded: [imgs.size, environmentImages.size, proceduralImages.size],
        fitsViewport: document.documentElement.scrollWidth <= innerWidth,
        construction: core.audit(),
      }));
      assert.deepEqual(layout.logicalWorld, [1920, 960]);
      assert.equal(layout.tile, 40);
      assert.equal(layout.bodyHeight, 58);
      assert.equal(layout.fitsViewport, true);
      assert.equal(layout.construction.reachablePlots, 48);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(errors, []);
      assert.equal(seen.size, files.size);
      results.push({ device: name, status: 'PASS', layout, gameplay, hud, network: { served: seen.size, unexpected: 0 }, frames });
    } finally {
      await page.close();
    }
  }
  const report = {
    status: 'LOCAL_CANVAS_VISUAL_CAPTURE_PASS',
    inventorySha256,
    additionalAssets: extras,
    entrypointSha256: digest(files.get(canonical(entry))),
    rendering: 'World V2 Canvas at fixed idle and ambient phase',
    results,
    ownerVisualApproval: 'PENDING',
  };
  writeFileSync(join(evidence, 'summary.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ status: report.status, inventorySha256, evidence, images: results.flatMap(result => result.frames).length }));
} finally {
  if (browser) await browser.close();
  if (server.listening) await new Promise(ok => server.close(ok));
}

