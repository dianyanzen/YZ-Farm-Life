// Real game component + browser controls. Only Next routing and cloud transport
// are fixtures; this does not bypass auth or add any route to the shipped app.
import { build, buildSync } from 'esbuild';
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { browserPath } from './browser-path.mjs';
import { apiFixture, loadCheckpoint } from './game-ui-api-fixture.mjs';

const output = path.resolve(process.env.FARM_GAME_UI_OUTPUT || '../game-chapter1-ui');
const uiEngine = process.env.FARM_GAME_UI_HD_ONLY === '1' ? 'phaser' : 'canvas';
await mkdir(output, { recursive: true });
await build({
  stdin: { contents: `import React from 'react';import {createRoot} from 'react-dom/client';import Game from './src/app/game/game-client';createRoot(document.getElementById('root')).render(<Game engine="${uiEngine}"/>);`, resolveDir: process.cwd(), loader: 'tsx' },
  external: ["/game/*"],
  bundle: true, outfile: path.join(output, 'app.js'), jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"development"' },
  plugins: [{ name: 'game-test-only-adapters', setup(b) {
    b.onResolve({ filter: /^next\/(link|image|navigation)$/ }, a => ({ path: a.path, namespace: 'test-adapter' }));
    b.onLoad({ filter: /.*/, namespace: 'test-adapter' }, a => ({
      contents: a.path === 'next/navigation' ?
        `export function useRouter(){return router} const router={replace:(url)=>{window.__redirect=url}};` :
        `import React from 'react';export default function Adapter({sizes,priority,...p}){return React.createElement('${a.path === 'next/link' ? 'a' : 'img'}',p)}`,
      resolveDir: process.cwd(),
    }));
  } }],
});
await writeFile(path.join(output, 'index.html'), '<!doctype html><html lang="id"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><style>body{margin:0}button{cursor:pointer;font:inherit}*{box-sizing:border-box}</style><div id="root"></div>'+apiFixture+'<script src="/app.js"></script></html>');
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/favicon.ico') { res.statusCode = 204; res.end(); return; }
  const target = url.pathname.startsWith('/game/assets/') || url.pathname.startsWith('/game/hd-psl02/') ? path.join(process.cwd(), 'public', url.pathname) :
    path.join(output, url.pathname === '/' ? 'index.html' : url.pathname);
  try {
    const data = await readFile(target);
    const types = { '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml', '.json':'application/json', '.html':'text/html; charset=utf-8' };
    res.setHeader('Content-Type', types[path.extname(target).toLowerCase()] || 'application/octet-stream');
    res.end(data);
  } catch { res.statusCode = 404; res.end('Not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: await browserPath(), headless: true });
const errors = [];
async function saved(page, predicate) {
  await page.waitForFunction(predicate, null, { timeout: 10000 });
}
async function finishDialogue(page) {
  for (let n = 0; n < 16; n++) {
    const advance = page.locator('.yzg-dialog-copy button').first();
    if (!(await advance.count())) return;
    const label = (await advance.innerText()).trim();
    const pageLabel = await page.locator('.yzg-dialog-head .yzg-sr-only').innerText();
    await advance.click();
    if (label.includes('Tampilkan teks')) {
      await page.waitForFunction(() => {
        const text = document.querySelector('.yzg-dialog-copy button')?.textContent ?? '';
        return text.includes('Lanjut') || !text;
      }, null, {timeout:3000});
    } else {
      await page.waitForFunction(previous => {
        const current = document.querySelector('.yzg-dialog-head .yzg-sr-only')?.textContent ?? '';
        return current !== previous || !document.querySelector('.yzg-dialog-copy button');
      }, pageLabel, {timeout:3000});
    }
  }
  throw new Error('Dialogue did not reach its interaction options');
}
async function go(page, key, count = 1) {
  for (let n = 0; n < count; n++) { await page.keyboard.press(key); await page.waitForTimeout(170); }
}
async function start(page) {
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  const help = page.getByRole('button', { name: 'Mengerti' });
  if (await help.count()) await help.click();
  await page.waitForFunction(() => document.querySelector('.yzg-headsup').textContent.includes('Siap') || document.querySelector('.yzg-headsup').textContent.includes('Tersimpan'));
}
async function assertShellFillsViewport(page, label) {
  const layout = await page.evaluate(() => {
    const shell = document.querySelector('.yzg-shell');
    const children = [...shell.children].map(element => {
      const rect = element.getBoundingClientRect();
      return {name:element.className,height:Math.round(rect.height),bottom:Math.round(rect.bottom),display:getComputedStyle(element).display,maxHeight:getComputedStyle(element).maxHeight};
    });
    return { shell: shell.getBoundingClientRect().bottom, content: Math.max(...children.map(child=>child.bottom)), children };
  });
  assert.ok(Math.abs(layout.shell - layout.content) <= 2, label + ' leaves an unused strip below the game controls: ' + JSON.stringify(layout));
}
async function advanceDialogue(page) {
  while (await page.getByRole("button",{name:"Lanjut ›",exact:true}).count()) await page.getByRole("button",{name:"Lanjut ›",exact:true}).click();
}
const model = {exports:{}};
runInNewContext(buildSync({entryPoints:['src/lib/game/model.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text,{module:model,exports:model.exports});
async function approachResident(page, id) {
  const previous = await page.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data);
  const state = {...previous,minutes:13*60};
  const resident = model.exports.npcWhere(state,id);
  const candidates = [
    {x:resident.x,y:resident.y+1,dir:'up'},
    {x:resident.x,y:resident.y-1,dir:'down'},
    {x:resident.x-1,y:resident.y,dir:'right'},
    {x:resident.x+1,y:resident.y,dir:'left'}
  ];
  const player = candidates.find(player => {
    const target={...state,player,location:resident.location};
    return !model.exports.areaBlocked(target.location,player.x,player.y,target)
      && model.exports.getActionContext(target).npcId===id;
  });
  assert.ok(player,'No interaction approach available for '+id);
  await loadLegacyCheckpoint(page,{minutes:state.minutes,location:resident.location,player});
}
async function moveToNextPlot(page) {
  await go(page,'ArrowUp');
  await go(page,'ArrowRight');
  await go(page,'ArrowDown');
}
async function loadLegacyCheckpoint(page, fields) {
  await loadCheckpoint(page, fields);
  const classic = page.getByRole('button', { name:'Peta Klasik', exact:true });
  if (await classic.count()) await classic.click();
}
// Run long walks with a single active game so another HD canvas cannot starve frames.
async function verifyMobileTrip() {
  const mobile = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await start(mobile);
  await verifyMarketTrip(mobile,true);
  await mobile.close();
}
async function verifyHdInteriors(page, touch = false) {
  const select = locator => touch ? locator.tap() : locator.click();
  const action = page.locator('.yzg-context-button');
  const ready = () => page.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true');
  const stats = {...model.exports.newGame().stats,xp:50};
  for (const room of ['shed','home']) {
    const hdPosition = {x:room==='shed'?11:3,y:5,dir:'up'};
    // Only the exterior start is seeded. Use real door transitions and walk inside.
    await loadCheckpoint(page,{location:'field',hdPosition,day:1,minutes:480,stats,
      plots:[{x:3,y:8,stage:0,watered:true}],irrigationOpen:false});
    await ready();
    await select(action);
    await page.waitForFunction(name => JSON.parse(localStorage.getItem('yz-test-save')).data.location===name,room);
    await page.locator('.yzg-hd-world-frame').waitFor({state:'detached'});
    await go(page,'ArrowUp',4);
    await go(page,'ArrowLeft',3);
    await go(page,'ArrowUp');
    await saved(page, () => {
      const p=JSON.parse(localStorage.getItem('yz-test-save')).data.player;
      return p.x===9 && p.y===8 && p.dir==='up';
    });
    await select(action);
    if(room==='shed'){
      const dialog=page.getByRole('dialog',{name:'Gudang peralatan'});
      const transfer=(name,verb)=>dialog.locator('.yzg-storage-item').filter({hasText:name}).getByRole('button',{name:verb});
      await select(transfer('Joran Pancing','Ambil'));
      await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.carriedTools.includes('fishing_rod'));
      assert.equal(await transfer('Kapak','Ambil').isDisabled(),true);
      await select(dialog.getByRole('button',{name:'Upgrade',exact:true}));
      await saved(page,()=>{
        const data=JSON.parse(localStorage.getItem('yz-test-save')).data;
        return data.bagTier===2 && data.coins===160;
      });
      assert.equal(await transfer('Kapak','Ambil').isEnabled(),true);
      await select(transfer('Cangkul','Simpan'));
      await saved(page,()=>{
        const data=JSON.parse(localStorage.getItem('yz-test-save')).data;
        return data.storedTools.includes('hoe') && !data.carriedTools.includes('hoe') && data.equippedTool==='water';
      });
      await page.screenshot({path:path.join(output,'hd-shed-'+page.viewportSize().width+'.png')});
      await select(dialog.getByRole('button',{name:'Tutup'}));
    }else{
      await select(page.getByRole('button',{name:'Tidur sampai pagi',exact:true}));
      await saved(page,()=>{
        const s=JSON.parse(localStorage.getItem('yz-test-save')).data;
        return s.day===2 && s.minutes===380 && s.stats.nights===1 && s.plots[0].stage===1 && !s.plots[0].watered;
      });
      await page.locator('.yzg-sleep-scene').waitFor({state:'hidden'});
    }
    await go(page,'ArrowRight',3);
    await go(page,'ArrowDown',4);
    await action.filter({hasText:/Keluar/}).waitFor({timeout:6000});
    await select(action);
    await ready();
    await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.location==='field');
    const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('yz-test-save')).data);
    assert.deepEqual(restored.hdPosition,hdPosition);
    assert.equal(restored.bagTier,2);
    assert.equal(restored.coins,160);
    assert.ok(restored.carriedTools.includes('fishing_rod') && restored.storedTools.includes('hoe'));
    if(room==='shed') {
      await select(page.getByRole('button',{name:'Pilih Joran Pancing',exact:true}));
      await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.equippedTool==='fishing_rod');
    } else {
      assert.equal(restored.equippedTool,'fishing_rod');
      await page.reload();
      await ready();
      const frame=page.frames().find(f=>f.url().includes('/game/hd-psl02/index.html'));
      await frame.waitForFunction(()=>s.day===2 && s.plots['2,8']?.stage===1 && rodSelected);
      await page.screenshot({path:path.join(output,'hd-morning-'+page.viewportSize().width+'.png')});
    }
  }
}
async function verifyHdRiverAndNursery(page, touch = false) {
  const select = locator => touch ? locator.tap() : locator.click();
  const action = page.locator('.yzg-context-button');
  async function load(fields) {
    await loadCheckpoint(page,{location:'field', ...fields});
    await page.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true');
    const frame = page.frames().find(f => f.url().includes('/game/hd-psl02/index.html'));
    await frame.waitForFunction(() => !runtimePaused && !world.hidden && initialSyncResolved);
    return frame;
  }
  await load({hdPosition:{x:7,y:7,dir:'up'},personalQuests:{C01:{phase:2,day:1,baseline:0}},
    plots:[{x:3,y:8,stage:0,watered:true}],nurseryChecked:false});
  await select(action);
  await page.getByText('Meja semai',{exact:true}).first().waitFor({timeout:5000});
  await saved(page, () => JSON.parse(localStorage.getItem('yz-test-save')).data.nurseryChecked === true);
  const frame = await load({hdPosition:{x:19,y:10,dir:'right'},minutes:420,
    equippedTool:'fishing_rod',carriedTools:['hoe','water','fishing_rod'],
    storedTools:['axe','sickle','pickaxe'],fishing:{...model.exports.newFishingInventory(),bait:2}});
  assert.equal(await frame.evaluate(() => canCastHere()), true);
  await select(action);
  await frame.waitForFunction(() => runtimePaused && fishingView?.phase === 'waiting',null,{timeout:5000});
  await page.screenshot({path:path.join(output,touch?'hd-fish-touch.png':'hd-fish-desktop.png')});
  if (touch) {
    const expectControls = async () => {
      const result = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.yzg-tools button,.yzg-dpad button,.yzg-action,.yzg-run,.yzg-buttons button,.yzg-context-button')].map(b => {
          const r=b.getBoundingClientRect();
          return {name:b.getAttribute('aria-label') || b.textContent,inside:r.width>0 && r.height>0 && r.x>=0 && r.y>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
        });
        return {missing:boxes.filter(b=>!b.inside), ratio:document.querySelector('.yzg-viewport').clientHeight/innerHeight};
      });
      assert.deepEqual(result.missing,[]);
      assert.ok(result.ratio >= .48,'HD viewport should keep at least 48% of the mobile height');
    };
    await expectControls();
    for (const [width,height] of [[844,390],[915,412]]) {
      await page.setViewportSize({width,height});
      await page.screenshot({path:path.join(output,'hd-fish-landscape-'+width+'.png')});
      await expectControls();
    }
    await page.setViewportSize({width:390,height:844});
  }
  await select(page.getByRole('button',{name:'Angkat joran'}));
  await saved(page, () => {
    const s=JSON.parse(localStorage.getItem('yz-test-save')).data;
    return s.location==='field' && s.minutes===422 && s.fishing.bait===1 && s.fishing.stats.casts===1 &&
      s.fishing.stats.cancelled===1 && s.fishing.caught===0;
  });
  await frame.waitForFunction(() => !runtimePaused);
  // Use a deterministic bite and catch only in the synthetic browser fixture.
  await page.evaluate(() => { window.originalFishRandom = Math.random; Math.random = () => 0.1; });
  try {
    await select(action);
    await page.locator('.yzg-fishing-bite').waitFor({timeout:12000});
    await select(action);
    await saved(page, () => {
      const s=JSON.parse(localStorage.getItem('yz-test-save')).data;
      return s.minutes===424 && s.fishing.bait===0 && s.fishing.stats.casts===2 &&
        s.fishing.stats.bites===1 && s.fishing.fish.lele===1 && s.fishing.caught===1;
    });
  } finally {
    await page.evaluate(() => {Math.random = window.originalFishRandom; delete window.originalFishRandom;});
  }
  await select(action);
  await page.getByText(/Umpan habis atau joran belum siap/).first().waitFor({timeout:4000});
}
async function verifyMarketTrip(page, touch = false) {
  const select = locator => touch ? locator.tap() : locator.click();
  const openApp = async name => {
    await select(page.locator('.yzg-phone-trigger'));
    await select(page.getByRole('button',{name}));
  };
  const travel = async (name, destination) => {
    await select(page.locator('.yzg-neighbour-routes button').filter({hasText:name}));
    await page.waitForFunction(expected => JSON.parse(localStorage.getItem('yz-test-save')).data.location === expected, destination, {timeout:15000});
  };
  const ready = () => page.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true');
  const hdPosition = {x:2,y:7,dir:'down'};
  await loadCheckpoint(page, {location:'field',player:{x:29,y:10,dir:'right'},hdPosition,seeds:0,minutes:480,coins:280});
  await ready();
  await openApp(/Kebunku/);
  await select(page.getByRole('button',{name:/Lihat rute ke Pasar/}));
  await travel(/Gang/, 'gang');
  await openApp(/Jelajah/);
  await travel(/Pasar/, 'pasar');
  await openApp(/Jelajah/);
  await travel(/Gang/, 'gang');
  await openApp(/Jelajah/);
  await travel(/Kebun/, 'field');
  await ready();
  const returned = await page.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data);
  assert.deepEqual(returned.hdPosition,hdPosition);
  assert.equal(returned.seeds,0);
  assert.equal(returned.coins,280);
  // Separate counter fixture keeps the round trip free of reloads.
  await loadCheckpoint(page,{location:'pasar',player:{x:6,y:10,dir:'up'},minutes:540});
  await select(page.locator('.yzg-context-button'));
  await page.locator('.yzg-dialog-copy button').first().waitFor({state:'attached',timeout:5000});
  await finishDialogue(page);
  const market = page.locator('.yzg-market');
  if (!await market.evaluate(node => node.open)) await select(market.locator('summary'));
  await select(page.getByRole('button',{name:/Beli 5 bibit/}));
  await saved(page, () => {
    const s = JSON.parse(localStorage.getItem('yz-test-save')).data;
    return s.seeds === 5 && s.coins === 240;
  });
}
try {
  const hdPage = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion:"reduce" });
  const c08AssetResponses = [];
  hdPage.on('response', response => {
    if (response.url().includes('/game/hd-psl02/assets/characters/C08/idle/south/warung-counter.png')) c08AssetResponses.push(response.status());
  });
  await start(hdPage);
  if (process.env.FARM_GAME_UI_HD_FIRST_DAY_ONLY === '1') {
    await loadCheckpoint(hdPage,{location:'field',day:1,minutes:1100,hdPosition:{x:3,y:5,dir:'up'},plots:[{x:3,y:8,stage:0,watered:true,harvests:0}]});
    const ready=()=>hdPage.waitForFunction(()=>document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady==='true',null,{timeout:30000});
    await ready();
    const frame=hdPage.frames().find(f=>f.url().includes('/game/hd-psl02/index.html'));
    await frame.waitForFunction(()=>!runtimePaused&&s.x===3&&s.y===5,null,{timeout:10000});
    const action=hdPage.locator('.yzg-context-button');
    const open=async()=>{await action.click();await hdPage.getByRole('button',{name:'Tidur sampai pagi',exact:true}).waitFor({timeout:10000});};
    const day1=()=>{const s=JSON.parse(localStorage.getItem('yz-test-save')).data;return s.day===1&&s.location==='field'&&s.plots[0].stage===0&&s.plots[0].watered;};
    await open();
    assert.ok(await hdPage.evaluate(day1),'Opening the door should not spend the day');
    await hdPage.getByRole('button',{name:'Belum tidur',exact:true}).click();
    assert.ok(await hdPage.evaluate(day1),'Cancel preserves the original day and wet plot');
    await open();
    await hdPage.getByRole('button',{name:'Tidur sampai pagi',exact:true}).click();
    const morning=()=>{const s=JSON.parse(localStorage.getItem('yz-test-save')).data;return s.day===2&&s.location==='field'&&s.plots[0].stage===1&&s.hdPosition?.x===3&&s.hdPosition?.y===5;};
    await saved(hdPage,morning);
    await hdPage.reload(); await ready();
    assert.ok(await hdPage.evaluate(morning),'Reload restored the second day, door and crop');
    assert.equal(await hdPage.getByRole('button',{name:'Peta Klasik',exact:true}).count(),0);
    console.log('HD public first-day browser flow: cancel, sleep once, crop growth, synthetic save and reload PASS');
  } else if (process.env.FARM_GAME_UI_HD_INTERIOR_ONLY === '1') {
    await verifyHdInteriors(hdPage);
    await hdPage.close();
    const mobile = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await start(mobile);
    await verifyHdInteriors(mobile,true);
    await mobile.close();
  } else if (process.env.FARM_GAME_UI_HD_RIVER_ONLY === '1') {
    await verifyHdRiverAndNursery(hdPage);
    await hdPage.close();
    const mobile = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await start(mobile);
    await verifyHdRiverAndNursery(mobile,true);
    await mobile.close();
  } else if (process.env.FARM_GAME_UI_HD_TRAVEL_ONLY === '1') {
    await verifyMarketTrip(hdPage);
    await hdPage.close();
    await verifyMobileTrip();
  } else if (process.env.FARM_GAME_UI_HD_WARUNG_ONLY === '1') {
    await loadCheckpoint(hdPage, { minutes:7*60,hdPosition:{x:33,y:7,dir:'up'},coins:280,poultry:{feed:0,eggs:0,nest:0,fedDay:0} });
    await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
    const warungFrame = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
    await warungFrame.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 33 && Math.floor(pos.y) === 7 && s.x === 33 && s.y === 7, null, {timeout:10000});
    await warungFrame.waitForFunction(() => s.warungStaffed === true && inggitSprite?.width === 1199, null, {timeout:10000});
    assert.ok(c08AssetResponses.includes(200), 'The protected parent asset bridge must serve the individual C08 runtime PNG');
    await warungFrame.evaluate(() => {
      window.__c08DrawCount = 0;
      const drawImage = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        if (image === inggitSprite) window.__c08DrawCount++;
        return drawImage.call(this, image, ...args);
      };
    });
    await warungFrame.waitForFunction(() => window.__c08DrawCount > 0, null, {timeout:10000});
    await hdPage.screenshot({ path:path.join(output,'hd-warung-desktop.png') });
    await hdPage.locator('.yzg-context-button').click();
    await hdPage.locator('.yzg-dialog-copy button').waitFor({state:'attached',timeout:10000});
    await finishDialogue(hdPage);
    await hdPage.locator('.yzg-market').waitFor({state:'attached',timeout:10000});
    await hdPage.locator('.yzg-market summary').click();
    await hdPage.getByRole('button',{name:/Bala-bala/}).click();
    await saved(hdPage, () => JSON.parse(localStorage.getItem('yz-test-save')).data.coins === 265);
    await loadCheckpoint(hdPage, { minutes:7*60,hdPosition:{x:33,y:7,dir:'up'},coins:280,poultry:{feed:0,eggs:1,nest:0,fedDay:0,quest:'sell'} });
    await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
    const eggFrame = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
    await eggFrame.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 33 && Math.floor(pos.y) === 7 && s.x === 33 && s.y === 7, null, {timeout:10000});
    await hdPage.locator('.yzg-context-button').click();
    await hdPage.locator('.yzg-dialog-copy button').waitFor({state:'attached',timeout:10000});
    await finishDialogue(hdPage);
    await hdPage.getByRole('button',{name:/Jual 1 telur/}).click();
    await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.coins===288&&s.poultry?.eggs===0&&s.poultry.quest==='report'; });
    await loadCheckpoint(hdPage, { minutes:22*60,hdPosition:{x:33,y:7,dir:'up'} });
    await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
    const closedWarungFrame = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
    await closedWarungFrame.waitForFunction(() => runtimePaused === false && s.warungStaffed === false, null, {timeout:10000});
    await closedWarungFrame.evaluate(() => {
      window.__c08ClosedDrawCount = 0;
      const drawImage = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        if (image === inggitSprite) window.__c08ClosedDrawCount++;
        return drawImage.call(this, image, ...args);
      };
    });
    await hdPage.waitForTimeout(300);
    assert.equal(await closedWarungFrame.evaluate(() => window.__c08ClosedDrawCount), 0, 'Inggit must not be drawn after the canonical warung hours');
    await hdPage.close();
    const hdMobile = await browser.newPage({ viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce" });
    await start(hdMobile);
    await loadCheckpoint(hdMobile, { minutes:7*60,hdPosition:{x:33,y:7,dir:'up'},coins:280,poultry:{feed:0,eggs:0,nest:0,fedDay:0} });
    await hdMobile.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
    const mobileWarungFrame = hdMobile.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
    await mobileWarungFrame.waitForFunction(() => s.warungStaffed === true && inggitSprite?.width === 1199, null, {timeout:10000});
    await mobileWarungFrame.evaluate(() => {
      window.__c08MobileDrawCount = 0;
      const drawImage = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        if (image === inggitSprite) window.__c08MobileDrawCount++;
        return drawImage.call(this, image, ...args);
      };
    });
    await mobileWarungFrame.waitForFunction(() => window.__c08MobileDrawCount > 0, null, {timeout:10000});
    await hdMobile.screenshot({ path:path.join(output,'hd-warung-mobile.png') });
    await hdMobile.close();
  } else {
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout: 30000 });
  await assertShellFillsViewport(hdPage, 'HD desktop');
  let hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  assert.ok(hdRuntime, 'HD runtime iframe did not load');
  await hdRuntime.locator('#world').waitFor({ state:'visible', timeout:30000 });
  await hdPage.screenshot({ path:path.join(output,'hd-desktop.png') });
  await hdPage.waitForFunction(() => {
    const action = document.querySelector('.yzg-context-button');
    return action && !action.disabled;
  }, null, {timeout:10000});
  await hdPage.keyboard.down('ArrowDown');
  await hdPage.waitForTimeout(320);
  await hdPage.keyboard.up('ArrowDown');
  await hdPage.waitForTimeout(1500);
  const walkedSave = await hdPage.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data);
  assert.ok(walkedSave.hdPosition && walkedSave.hdPosition.y > 6, 'HD movement position was not saved');
  await loadCheckpoint(hdPage, { hdPosition:{x:23,y:10,dir:'right'} });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  const recovered = await hdRuntime.waitForFunction(() => runtimePaused === false &&
    !(s.x === 23 && s.y === 10) && !core.blocked(s.x,s.y) &&
    core.route({x:s.x,y:s.y},[[core.D.spawn[0],core.D.spawn[1]]]) !== null, null, {timeout:10000});
  const recoveredPosition = await hdRuntime.evaluate(() => ({x:s.x,y:s.y}));
  assert.ok(recovered, 'A saved water position must be moved to reachable dry ground');
  await saved(hdPage, () => { const p=JSON.parse(localStorage.getItem('yz-test-save')).data.hdPosition; return p&&(p.x!==23||p.y!==10); });
  const recoveryStep = await hdRuntime.evaluate(() => {
    const directions=[['up','ArrowUp'],['down','ArrowDown'],['left','ArrowLeft'],['right','ArrowRight']];
    const valid=directions.find(([direction])=>{const [dx,dy]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[direction];return !core.blocked(s.x+dx,s.y+dy)});
    return valid?.[1] ?? null;
  });
  assert.ok(recoveryStep, 'Recovered position must have a walkable next step');
  await hdPage.keyboard.down(recoveryStep);
  await hdPage.waitForTimeout(320);
  await hdPage.keyboard.up(recoveryStep);
  await hdRuntime.waitForFunction(({x,y}) => s.x!==x || s.y!==y, recoveredPosition, {timeout:10000});
  await hdPage.waitForTimeout(500);
  const movedFromWaterSave = await hdPage.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data.hdPosition);
  assert.ok(movedFromWaterSave.x!==23 || movedFromWaterSave.y!==10, 'Recovered save must remain outside the river tile');
  const hdMobile = await browser.newPage({ viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce" });
  await start(hdMobile);
  await hdMobile.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  await assertShellFillsViewport(hdMobile, 'HD mobile');
  await hdMobile.screenshot({ path:path.join(output,'hd-mobile.png') });
  await hdMobile.close();
  await loadCheckpoint(hdPage, { hdPosition:{x:2,y:7,dir:'down'},plots:[],seeds:12,harvested:0,coins:280,equippedTool:'hoe',irrigationOpen:false });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  assert.ok(hdRuntime, 'HD runtime iframe did not reload');
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 2 && Math.floor(pos.y) === 7 && s.x === 2 && s.y === 7, null, { timeout:10000 });
  await hdRuntime.locator('#world').waitFor({ state:'visible', timeout:10000 });
  const beforeHoe = await hdPage.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data);
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => JSON.parse(localStorage.getItem('yz-test-save')).data.plots.some(p=>p.x===3&&p.y===8&&p.stage===-1));
  const afterHoe = await hdPage.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data);
  assert.equal(afterHoe.minutes, Math.min(1320, beforeHoe.minutes + 3));
  assert.equal(afterHoe.stats.xp, beforeHoe.stats.xp + 5);
  assert.equal(afterHoe.stats.actions, beforeHoe.stats.actions + 1);
  await hdRuntime.waitForFunction(() => s.plots['2,8']?.stage === -1, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.plots.some(p=>p.x===3&&p.y===8&&p.stage===0)&&s.seeds===11; });
  await hdRuntime.waitForFunction(() => s.plots['2,8']?.stage === 0, null, {timeout:10000});
  await hdPage.getByRole('button',{name:'Pilih Gembor Penyiram',exact:true}).click();
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => JSON.parse(localStorage.getItem('yz-test-save')).data.plots.some(p=>p.x===3&&p.y===8&&p.stage===0&&p.watered));
  await loadCheckpoint(hdPage, { hdPosition:{x:10,y:12,dir:'right'},plots:[{x:3,y:8,stage:0,watered:false,harvests:0}],equippedTool:'water',irrigationOpen:false });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 10 && Math.floor(pos.y) === 12 && s.x === 10 && s.y === 12, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.irrigationOpen&&s.plots[0].watered; });
  await loadCheckpoint(hdPage, { hdPosition:{x:3,y:5,dir:'up'} });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 3 && Math.floor(pos.y) === 5 && s.x === 3 && s.y === 5, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await hdPage.waitForFunction(() => JSON.parse(localStorage.getItem('yz-test-save')).data.location === 'home');
  await loadCheckpoint(hdPage, { location:'field',hdPosition:{x:11,y:5,dir:'up'} });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 11 && Math.floor(pos.y) === 5 && s.x === 11 && s.y === 5, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await hdPage.waitForFunction(() => JSON.parse(localStorage.getItem('yz-test-save')).data.location === 'shed');
  await loadCheckpoint(hdPage, { location:'field',hdPosition:{x:2,y:7,dir:'down'},plots:[{x:3,y:8,stage:3,watered:true,harvests:0}],harvested:0,coins:280 });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 2 && Math.floor(pos.y) === 7 && s.x === 2 && s.y === 7, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.harvested===1&&s.plots[0].harvests===1; });
  await loadCheckpoint(hdPage, {location:'field',hdPosition:{x:40,y:14,dir:'up'},poultry:{feed:1,eggs:0,nest:0,fedDay:0,quest:'feed'}});
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 40 && Math.floor(pos.y) === 14 && s.x === 40 && s.y === 14, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.poultry?.feed===0&&s.poultry.fedDay===s.day&&s.poultry.quest==='wait'; });
  await loadCheckpoint(hdPage, {hdPosition:{x:37,y:15,dir:'up'},poultry:{feed:0,eggs:0,nest:1,fedDay:0,quest:'collect'}});
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 37 && Math.floor(pos.y) === 15 && s.x === 37 && s.y === 15, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.poultry?.eggs===1&&s.poultry.nest===0&&s.poultry.quest==='sell'; });
  const hdSave = await hdPage.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data);
  assert.equal(hdSave.location, 'field', 'HD farming must preserve the canonical Legacy scene');
  assert.equal(hdSave.poultry.eggs,1,'HD coop collection persists through the canonical game save');
  assert.ok(hdSave.hdPosition && hdSave.hdPosition.y >= 7, 'HD movement position was not saved');
  await loadCheckpoint(hdPage, { minutes:7*60,hdPosition:{x:33,y:7,dir:'up'},coins:280,poultry:{feed:0,eggs:0,nest:0,fedDay:0} });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 33 && Math.floor(pos.y) === 7 && s.x === 33 && s.y === 7, null, {timeout:10000});
  assert.equal(await hdPage.getByRole('button',{name:'Peta Klasik',exact:true}).getAttribute('aria-pressed'),'true','Warung interaction is tested in HD mode');
  await hdPage.locator('.yzg-context-button').click();
  await hdPage.locator('.yzg-dialog-copy button').waitFor({state:'attached',timeout:10000});
  await finishDialogue(hdPage);
  await hdPage.locator('.yzg-market').waitFor({state:'attached',timeout:10000});
  await hdPage.locator('.yzg-market summary').click();
  await hdPage.getByRole('button',{name:/Bala-bala/}).click();
  await saved(hdPage, () => JSON.parse(localStorage.getItem('yz-test-save')).data.coins === 265);
  await loadCheckpoint(hdPage, { minutes:7*60,hdPosition:{x:33,y:7,dir:'up'},coins:280,poultry:{feed:0,eggs:1,nest:0,fedDay:0,quest:'sell'} });
  await hdPage.waitForFunction(() => document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady === 'true', null, { timeout:30000 });
  hdRuntime = hdPage.frames().find(frame => frame.url().includes('/game/hd-psl02/index.html'));
  await hdRuntime.waitForFunction(() => runtimePaused === false && Math.floor(pos.x) === 33 && Math.floor(pos.y) === 7 && s.x === 33 && s.y === 7, null, {timeout:10000});
  await hdPage.locator('.yzg-context-button').click();
  await hdPage.locator('.yzg-dialog-copy button').waitFor({state:'attached',timeout:10000});
  await finishDialogue(hdPage);
  await hdPage.getByRole('button',{name:/Jual 1 telur/}).click();
  await saved(hdPage, () => { const s=JSON.parse(localStorage.getItem('yz-test-save')).data; return s.coins===288&&s.poultry?.eggs===0&&s.poultry.quest==='report'; });
  await verifyMarketTrip(hdPage);
  await hdPage.close();
  await verifyMobileTrip();
  }

  if (process.env.FARM_GAME_UI_HD_ONLY === '1') {
    assert.equal(errors.length,0,errors.join('\n'));
    if (process.env.FARM_GAME_UI_HD_INTERIOR_ONLY === '1') console.log('HD desktop/mobile shed, equipment, upgrades, sleep and morning reload: PASS');
    else if (process.env.FARM_GAME_UI_HD_RIVER_ONLY === '1') console.log('HD desktop/mobile nursery and river fishing: PASS');
    else if (process.env.FARM_GAME_UI_HD_TRAVEL_ONLY === '1') console.log('HD desktop/mobile market round trip and seed purchase: PASS');
    else console.log('PSL-02 HD desktop/mobile, farm, poultry, warung trade and door actions: PASS');
  } else {

  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion:"reduce" });
  await start(page);
  await page.getByRole('button', { name:'Peta Klasik', exact:true }).click();
  await page.getByRole('button', { name: /YZ Phone · Pesan baru/ }).click();
  await page.getByRole('button', { name: 'Terima pesanan 4 timun' }).click();
  await page.getByRole('button', { name: 'Tutup ponsel' }).click();
  await saved(page, () => JSON.parse(localStorage.getItem('yz-test-save')).data.story.orderAccepted);
  const farm = {location:'field',player:{x:4,y:8,dir:'down'}};
  await loadLegacyCheckpoint(page,{...farm,irrigationOpen:true});
  for (let x=4; x<=7; x++) {
    await go(page,'e'); // Cangkul.
    await saved(page, () => JSON.parse(localStorage.getItem('yz-test-save')).data.plots.some(p=>p.stage===-1));
    await go(page,'e'); // Tanam dengan tangan.
    await saved(page, () => JSON.parse(localStorage.getItem('yz-test-save')).data.plots.every(p=>p.stage===0&&p.watered));
    if (x<7) await moveToNextPlot(page);
  }
  for (const morning of [2,3,4]) {
    await loadLegacyCheckpoint(page,{location:'home',player:{x:9,y:8,dir:'up'}});
    await go(page,'e');
    await page.getByRole('button',{name:'Tidur sampai pagi',exact:true}).click();
    await page.waitForFunction(day=>JSON.parse(localStorage.getItem('yz-test-save')).data.day===day,morning);
  }
  await loadLegacyCheckpoint(page,farm);
  for(let x=4; x<=7; x++) {
    await go(page,'e');
    await page.waitForFunction(total=>JSON.parse(localStorage.getItem('yz-test-save')).data.harvested===total,x-3);
    if(x<7)await moveToNextPlot(page);
  }
  await loadLegacyCheckpoint(page,{location:'field',minutes:13*60,player:{x:19,y:6,dir:'up'}});
  await go(page,'e');
  await page.getByRole('dialog', { name: /Empat Timun untuk Satu Meja/ }).waitFor();
  await advanceDialogue(page); await page.getByRole("button",{name:"Akhiri percakapan"}).click();
  await approachResident(page,'A03'); await go(page,'e');
  await page.getByRole('dialog', { name: /Dua Garis/ }).waitFor();
  await advanceDialogue(page); await page.getByRole("button",{name:"Akhiri percakapan"}).click();
  await approachResident(page,'C01'); await go(page,'e');
  await page.getByRole('dialog', { name: /Foto yang Dilipat/ }).waitFor();
  await advanceDialogue(page); await page.getByRole("button",{name:"Putuskan nanti"}).click();
  await saved(page, () => JSON.parse(localStorage.getItem('yz-test-save')).data.story.photoSeen);
  await page.reload(); await page.waitForFunction(() => document.querySelector('.yzg-headsup').textContent.includes('Siap') || document.querySelector('.yzg-headsup').textContent.includes('Tersimpan'));
  await page.getByRole('button', { name: 'Mengerti' }).click();
  await go(page, 'e');
  await advanceDialogue(page);
  const decision = page.getByRole('button', { name: /Titip salinan di warung/ });
  await decision.focus(); await page.keyboard.press('Enter');
  await saved(page, () => JSON.parse(localStorage.getItem('yz-test-save')).data.story.photoChoice === 'warung');
  await page.getByRole('dialog', { name: /Bab 1 selesai/ }).waitFor();
  await page.screenshot({ path: path.join(output, 'chapter1-desktop.png') });
  await advanceDialogue(page); await page.getByRole("button",{name:"Akhiri percakapan"}).click();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')));
  assert.equal(save.data.coins, 440); assert.equal(save.data.harvested, 0);
  await page.reload(); await page.getByRole('button', { name: 'Mengerti' }).click();
  await page.getByText('Bab 1 selesai', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Buka jurnal' }).click();
  await page.getByRole('dialog', {name:'YZ Phone'}).getByText('Kebunku',{exact:true}).waitFor();
  await page.getByRole('button', { name: 'Tutup ponsel' }).click();
  await page.evaluate(() => { window.__failSave = true; });
  await page.getByRole('button', { name: '☁ Simpan' }).click();
  await page.getByRole('button', { name: 'Coba simpan kembali' }).waitFor();
  await page.evaluate(() => { window.__failSave = false; });
  await page.getByRole('button', { name: 'Coba simpan kembali' }).click();
  await page.getByRole('button', { name: 'Coba simpan kembali' }).waitFor({state:'hidden'});

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion:"reduce" });
  await mobile.goto(url);
  // Resume a deferred choice on mobile. It came from actual desktop gameplay.
  await mobile.evaluate(row => { row.data.story.photoChoice = null; row.data.story.completedDay = null; localStorage.setItem('yz-test-save', JSON.stringify(row)); }, save);
  await mobile.reload(); await mobile.getByRole('button', { name: 'Mengerti' }).click();
  await mobile.waitForFunction(() => document.querySelector('.yzg-headsup').textContent.includes('Siap') || document.querySelector('.yzg-headsup').textContent.includes('Tersimpan'));
  const mobileClassic = mobile.getByRole('button', { name:'Peta Klasik', exact:true });
  if (await mobileClassic.count()) await mobileClassic.click();
  await mobile.getByRole('button', { name: 'Aksi' }).click();
  await advanceDialogue(mobile);
  await mobile.getByRole('button', { name: /Percayakan foto asli kepada Nani/ }).waitFor();
  await mobile.screenshot({ path: path.join(output, 'chapter1-mobile.png') });
  const box = await mobile.getByRole('dialog').boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 391 && box.y + box.height <= 845, 'mobile dialog stays in viewport');
  await mobile.getByRole('button', { name: /Percayakan foto asli kepada Nani/ }).click();
  await saved(mobile, () => JSON.parse(localStorage.getItem('yz-test-save')).data.story.photoChoice === 'nani');
  // A single keydown must continue walking without OS key-repeat. Losing
  // focus must stop movement even if the browser never sends a keyup.
  const walk = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await start(walk);
  await walk.getByRole('button', { name:'Peta Klasik', exact:true }).click();
  await walk.keyboard.down('ArrowLeft');
  await walk.waitForTimeout(510);
  await walk.evaluate(() => window.dispatchEvent(new Event('blur')));
  await walk.keyboard.up('ArrowLeft');
  const playerX = () => walk.evaluate(() => JSON.parse(localStorage.getItem('yz-test-save')).data.player.x);
  await saved(walk, () => JSON.parse(localStorage.getItem('yz-test-save') || 'null')?.data.player.x <= 10);
  const stopped = await playerX();
  await walk.waitForTimeout(350);
  const right = walk.getByRole('button', { name: 'Kanan', exact: true });
  await right.scrollIntoViewIfNeeded();
  const rect = await right.boundingBox();
  await walk.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await walk.mouse.down();
  await walk.waitForTimeout(380);
  await walk.mouse.up();
  await saved(walk, () => document.querySelector('.yzg-headsup').textContent.includes('Tersimpan'));
  await walk.waitForTimeout(1500);
  const afterPad = await playerX();
  assert.ok(afterPad >= stopped+2 && afterPad <= stopped+4, 'held pad travels and stops on release');
  // Observe the actual sprites submitted to the canvas, including the idle
  // transition. Catch accidentally rendering the standing atlas during travel.
  await walk.evaluate(() => {
    const proto = CanvasRenderingContext2D.prototype, original = proto.drawImage;
    window.__gaitFrames = [];
    proto.drawImage = function(image, ...args) {
      if (image.src?.endsWith('/yanzen-gaits.png')) window.__gaitFrames.push([args[0]/32,args[1]/40]);
      if (image.src?.endsWith('/stage1.png') && args[1]<128 && args[0]===24)
        window.__gaitFrames.push(['idle']);
      return original.call(this,image,...args);
    };
  });
  async function observe(chord, expectedRow) {
    await walk.evaluate(() => { window.__gaitFrames=[]; });
    await walk.keyboard.down(chord);
    await walk.waitForTimeout(520);
    await walk.keyboard.up(chord);
    await walk.waitForTimeout(240);
    const frames=await walk.evaluate(()=>window.__gaitFrames);
    assert.ok(new Set(frames.filter(f=>f[1]===expectedRow).map(f=>f[0])).size >= 4,
      'different moving poses drawn from row '+expectedRow);
    assert.equal(frames.at(-1)[0],'idle');
  }
  await observe('ArrowDown',0);
  await walk.keyboard.down('Shift');
  await observe('ArrowUp',7);
  await walk.keyboard.up('Shift');
  await walk.getByRole('button',{name:'Lari',exact:true}).click();
  await observe('ArrowLeft',5);
  await walk.getByRole('button',{name:'Lari',exact:true}).click();
  const steering=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await start(steering);
  await steering.getByRole('button', { name:'Peta Klasik', exact:true }).click();
  await steering.locator('canvas').waitFor({state:'visible'});
  await steering.locator('.yzg-dpad').scrollIntoViewIfNeeded();
  await steering.waitForTimeout(350);
  await steering.evaluate(()=>{
    window.__turns=[];
    const original=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
      if(im.src?.endsWith('/yanzen-turns.png'))window.__turns.push([args[0]/32,args[1]/40]);
      return original.call(this,im,...args);
    };
  });
  const center=async name=>{
    const b=await steering.getByRole('button',{name,exact:true}).boundingBox();
    return [b.x+b.width/2,b.y+b.height/2];
  };
  await steering.mouse.move(...await center('Kiri'));await steering.mouse.down();
  await steering.waitForTimeout(420);
  await steering.mouse.move(...await center('Atas'));await steering.waitForTimeout(420);
  await steering.mouse.move(...await center('Bawah'));await steering.waitForTimeout(520);
  await steering.mouse.up();await steering.waitForTimeout(350);
  const turns=await steering.evaluate(()=>window.__turns);
  assert.ok(turns.some(([col])=>col===0),'initial push-off');
  assert.ok(turns.some(([col,row])=>col===1 && row%2===1),'diagonal pivot while dragging');
  assert.ok(turns.some(([col,row])=>col===2 && row===0),'settles facing final drag direction');
  await steering.close();
  const field = await browser.newPage();
  await field.addInitScript(() => {
    window.__fieldTrace = [];
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im,...args) {
      if (im.src?.includes('/effects/farm/hoe-') || im.src?.includes('/activities/hoe-left-'))
        window.__fieldTrace.push([im.src.split('/').pop(),args[0],performance.now()]);
      return draw.call(this,im,...args);
    };
  });
  await start(field);
  await field.getByRole('button', { name:'Peta Klasik', exact:true }).click();
  await go(field,'ArrowLeft'); // (11,10) faces the first plot.
  await field.waitForTimeout(300);
  await go(field,'e');
  await field.waitForFunction(()=>window.__fieldTrace.some(e=>/^hoe-[0-3]\.svg$/.test(e[0])));
  const trace=await field.evaluate(()=>window.__fieldTrace);
  assert.ok(trace.find(e=>/^hoe-[0-3]\.svg$/.test(e[0]))[2] > trace.find(e=>e[0]==='hoe-left-1.png')[2],
    'tool wind-up precedes contact at the target');
  const mute=field.getByRole('button',{name:'Suara aktif'});
  await mute.click();
  await field.getByRole('button',{name:'Suara mati'}).click();
  await mute.waitFor();
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log('Chapter 1 desktop/mobile story, reload, keyboard choice and save recovery: PASS');
  console.log('Screenshots:', output);
  }
} catch (error) {
  for (const [i, page] of browser.contexts().flatMap(c => c.pages()).entries()) {
    await page.screenshot({ path: path.join(output, `failure-${i}.png`) });
    console.error(await page.locator('body').innerText());
  }
  throw error;
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
