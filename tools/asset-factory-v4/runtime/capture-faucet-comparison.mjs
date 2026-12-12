import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { browserPath } from '../../../tests/browser-path.mjs';

const baseUrl = process.argv[2] || 'http://127.0.0.1:3013';
const output = resolve(process.argv[3] || '../YZ-V4-Runtime-Evidence-20261212/faucet-comparison');
await mkdir(output, { recursive: true });
const built = await build({
  stdin: { contents: `export * from './src/lib/game/model';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'cjs'
});
const mod = { exports: {} };
vm.runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url) });
const model = mod.exports;
const browser = await chromium.launch({ executablePath: await browserPath(), headless: true, args: ['--disable-gpu'] });
const report = { capturedUtc: new Date().toISOString(), baseUrl, scope: 'LOCAL_DOCKER_ONLY; same Project Lab source, game, camera, player route and state; only faucet texture override differs', cases: [], errors: [], failedRequests: [], outbound: [] };

function route(s, x, y) {
  const queue = [{ state: s, dirs: [] }], seen = new Set([`${s.player.x},${s.player.y}`]);
  while (queue.length) {
    const item = queue.shift();
    if (item.state.player.x === x && item.state.player.y === y) return item.dirs;
    for (const direction of ['up', 'right', 'down', 'left']) {
      const next = model.movePlayer(item.state, direction), key = `${next.player.x},${next.player.y}`;
      if (next.location === s.location && !seen.has(key) && (next.player.x !== item.state.player.x || next.player.y !== item.state.player.y)) {
        seen.add(key); queue.push({ state: next, dirs: [...item.dirs, direction] });
      }
    }
  }
  return null;
}

async function captureCase(name, baselineFaucet) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push({ case: name, message: error.message }));
  page.on('response', response => { if (response.status() >= 400) report.failedRequests.push({ case: name, status: response.status(), path: new URL(response.url()).pathname }); });
  await page.route('**/*', routeReq => {
    const requestUrl = new URL(routeReq.request().url());
    if (requestUrl.origin !== new URL(baseUrl).origin && /^https?:/.test(requestUrl.protocol)) { report.outbound.push(requestUrl.origin); return routeReq.abort(); }
    return routeReq.continue();
  });
  const url = baselineFaucet ? `${baseUrl}?baselineFaucet=1` : baseUrl;
  await page.goto(url, { waitUntil: 'networkidle' });
  const help = page.getByRole('button', { name: 'Mengerti' });
  if (await help.isVisible()) await help.click();
  await page.waitForFunction(() => window.__YZ_V4?.snapshot().ready && document.querySelector('.yzg-phaser-host')?.style.opacity === '1', null, { timeout: 60000 });
  const initial = await page.evaluate(() => window.__YZ_V4.snapshot());
  assert.equal(initial.activeIrrigationState, 'closed');
  if (baselineFaucet) assert.equal(initial.faucetOverrides.length, 0);
  else {
    assert.ok(initial.faucetOverrides.some(a => a.assetId === 'WAT-14-CLOSED' && a.state === 'closed' && a.sourceSha256 === 'd7ada2c910abf885cd95e9cd78555a7f0324156334d78eddae5cc585f53d613d'));
    assert.ok(initial.faucetOverrides.some(a => a.assetId === 'WAT-14-OPEN' && a.state === 'open' && a.sourceSha256 === 'e1de36e029bb2898787360deb07178c3f11fa9b94f12974b3131872a7c3e7194'));
  }
  const path = route(await page.evaluate(() => window.__YZ_V4.modelState()), 3, 8);
  assert.ok(path, 'No model route to existing irrigation approach');
  for (const direction of path) { await page.keyboard.press({ up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' }[direction]); await page.waitForTimeout(210); }
  const before = await page.evaluate(() => window.__YZ_V4.modelState());
  assert.equal(model.getActionContext(before).kind, 'irrigate');
  await page.waitForTimeout(200);
  const prefix = baselineFaucet ? 'legacy' : 'candidate';
  const closed = await page.evaluate(() => window.__YZ_V4.snapshot());
  assert.equal(closed.activeIrrigationState, 'closed');
  await page.screenshot({ path: resolve(output, `${prefix}-closed.png`), fullPage: true });
  await page.keyboard.press('e');
  await page.waitForFunction(() => window.__YZ_V4.modelState()?.irrigationOpen === true && window.__YZ_V4.snapshot().activeIrrigationState === 'open', null, { timeout: 5000 });
  const opened = await page.evaluate(() => window.__YZ_V4.snapshot());
  await page.screenshot({ path: resolve(output, `${prefix}-open.png`), fullPage: true });
  report.cases.push({ name, baselineFaucet, route: path, player: opened.player, modelIrrigationOpen: (await page.evaluate(() => window.__YZ_V4.modelState())).irrigationOpen,
    closedState: closed.activeIrrigationState, openedState: opened.activeIrrigationState,
    overrides: opened.faucetOverrides, screenshots: [`${prefix}-closed.png`, `${prefix}-open.png`] });
  await context.close();
}

try {
  await captureCase('legacy baseline', true);
  await captureCase('Project Lab candidate', false);
} finally {
  await browser.close();
  await writeFile(resolve(output, 'faucet-comparison-report.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ cases: report.cases.map(c => ({ name: c.name, closed: c.closedState, opened: c.openedState, overrides: c.overrides.length })), errors: report.errors, failedRequests: report.failedRequests, outbound: report.outbound }));
if (report.errors.length || report.failedRequests.length || report.outbound.length || report.cases.length !== 2 || report.cases.some(c => c.closedState !== 'closed' || c.openedState !== 'open')) process.exitCode = 1;
