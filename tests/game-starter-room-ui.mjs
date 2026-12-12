// Real game component + browser controls. Only Next routing and cloud transport
// are fixtures; this does not bypass auth or add any route to the shipped app.
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { browserPath } from './browser-path.mjs';
import { apiFixture, loadCheckpoint as rawLoadCheckpoint } from './game-ui-api-fixture.mjs';

const engine=process.env.FARM_TEST_ENGINE==='phaser'?'phaser':'canvas';
const individualIdle = process.env.NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE === '1';
const a01RuntimeQa = process.env.NEXT_PUBLIC_YZ_A01_RUNTIME_QA === '1';
const servedQaAssets = new Set();
const output = path.resolve(process.env.FARM_GAME_UI_OUTPUT || `../starter-room-ui-${engine}`);
await mkdir(output, { recursive: true });
const qaRenderObserver = !a01RuntimeQa ? '' : engine === 'phaser' ? `
 import Phaser from 'phaser';
 window.__a01Drawn=new Set();
 for(const type of [Phaser.GameObjects.Sprite,Phaser.GameObjects.Image]){
  const original=type.prototype.setTexture;
  type.prototype.setTexture=function(key,...args){
   const match=typeof key==='string'&&/^yz-activity-qa-a01-(.+)$/.exec(key);
   if(match)window.__a01Drawn.add(match[1]);
   if(key==='yz-activity-sit-2')window.__a01Drawn.add('legacy:sit-2');
   return original.call(this,key,...args);
  };
 }
` : `
 window.__a01Drawn=new Set();
 const original=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
  const match=image?.src?.match(/\\/api\\/game\\/a01-runtime-qa\\/([a-z0-9-]+)$/);
  if(match)window.__a01Drawn.add(match[1]);
  if(image?.src?.endsWith('/characters/activities/sit-2.png'))window.__a01Drawn.add('legacy:sit-2');
  return original.call(this,image,...args);
 };
`;
await build({
  stdin: { contents: `import React from 'react';import {createRoot} from 'react-dom/client';import Game from './src/app/game/game-client';${qaRenderObserver}
   if (${a01RuntimeQa} && location.search === '?matrix') {
    import('./tests/a01-render-matrix-fixture.mjs').then(m=>m.exerciseA01RenderMatrix('${engine}'))
     .then(keys=>window.__a01Matrix={keys},error=>window.__a01Matrix={error:String(error)});
   } else createRoot(document.getElementById('root')).render(<Game engine="${engine}" initialMap="classic"/>);`, resolveDir: process.cwd(), loader: 'tsx' },
  external: ["/game/*"],
  bundle: true, outfile: path.join(output, 'app.js'), jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"development"',
    'process.env.NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE': JSON.stringify(individualIdle ? '1' : '0'),
    'process.env.NEXT_PUBLIC_YZ_A01_RUNTIME_QA': JSON.stringify(a01RuntimeQa ? '1' : '0'),
  },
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
  const qaAsset = a01RuntimeQa && /^\/api\/game\/a01-runtime-qa\/([a-z][a-z0-9-]{0,60})$/.exec(url.pathname)?.[1];
  const target = qaAsset ? path.resolve('tmp/a01-runtime-qa', qaAsset + '.png') :
    url.pathname.startsWith('/game/assets/') ? path.join(process.cwd(), 'public', url.pathname) :
    path.join(output, url.pathname === '/' ? 'index.html' : url.pathname);
  try {
    const data = await readFile(target);
    if (qaAsset) servedQaAssets.add(qaAsset);
    res.setHeader('Content-Type', target.endsWith('.css') ? 'text/css' : target.endsWith('.js') ? 'text/javascript' : target.endsWith('.png') ? 'image/png' : target.endsWith('.svg') ? 'image/svg+xml' : 'text/html');
    res.end(data);
  } catch { res.statusCode = 404; res.end('Not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: await browserPath(), headless: true });
const errors = [];
async function saved(page, predicate) {
  await page.waitForFunction(`() => { try { return (${predicate.toString()})(); } catch { return false; } }`, null, { timeout: 10000 });
}
async function go(page, key, count = 1) {
  for (let n = 0; n < count; n++) { await page.keyboard.press(key); await page.waitForTimeout(170); }
}
async function start(page) {
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  const help=page.getByRole('button', { name: 'Mengerti' });
  if(await help.isVisible())await help.click();
 await page.waitForFunction(() => /Siap|Tersimpan/.test(document.querySelector('.yzg-headsup')?.textContent ?? ''), null, { timeout: 15000 });
 const classic=page.getByRole('button',{name:'Peta Klasik',exact:true});
 if(await classic.count())await classic.click();
}
async function loadLegacyCheckpoint(page, fields) {
 await rawLoadCheckpoint(page,fields);
 const classic=page.getByRole('button',{name:'Peta Klasik',exact:true});
 if(await classic.count())await classic.click();
}

// The exterior fixture starts at tile (8,6), the center of the path between
// both buildings. Project the actual door pixels into each renderer's viewport.
async function tapExteriorDoor(page, x, y, touch, center = { x: 170, y: 130 }) {
  const canvas = page.locator(engine === 'phaser' ? '.yzg-phaser-host canvas' : '.yzg-viewport > canvas');
  const point = await canvas.evaluate((element, { engine, x, y, center }) => {
    const { width, height } = element.getBoundingClientRect();
    const world = { width: 640, height: 320 };
    if (engine === 'phaser') {
      const zoom = Math.max(3, element.width / world.width, element.height / world.height);
      const view = { width: element.width / zoom, height: element.height / zoom };
      const left = Math.min(world.width - view.width, Math.max(0, center.x - view.width / 2));
      const top = Math.min(world.height - view.height, Math.max(0, center.y - view.height / 2));
      return { x: (x - left) * width / view.width, y: (y - top) * height / view.height };
    }
    const scale = Math.min(width / element.width, height / element.height);
    const left = Math.max(0, center.x - element.width / 2);
    const top = Math.max(0, center.y - element.height / 2);
    return {
      x: (width - element.width * scale) / 2 + (x - left) * scale,
      y: (height - element.height * scale) / 2 + (y - top) * scale,
    };
  }, { engine, x, y, center });
  if (touch) await canvas.tap({ position: point });
  else await canvas.click({ position: point });
}

const {default:ts2}=await import('typescript');
const {default:vm2}=await import('node:vm');
const {createRequire}=await import('node:module');
const modelPath=path.resolve('src/lib/game/model.ts');
const module2={exports:{}};
vm2.runInNewContext(ts2.transpileModule(await readFile(modelPath,'utf8'),{compilerOptions:{esModuleInterop:true,module:ts2.ModuleKind.CommonJS,target:ts2.ScriptTarget.ES2022}}).outputText,{exports:module2.exports,module:module2,require:createRequire(modelPath)});
const model=module2.exports;
const seed=JSON.parse(JSON.stringify(model.newGame()));
const roomAssetPaths=(await readFile('src/lib/game/yanzen-interior-art.ts','utf8'))
  .match(/locations\/yanzen\/[^"]+\.(?:png|svg)/g);
try {
 if (a01RuntimeQa && process.env.FARM_A01_MATRIX_ONLY === '1') {
  for(const width of [1280,393]){
   const page=await browser.newPage({viewport:{width,height:width===393?852:900},hasTouch:width===393});
   await page.goto(url+'/?matrix');
   await page.waitForFunction(()=>window.__a01Matrix,null,{timeout:30000});
   const result=await page.evaluate(()=>window.__a01Matrix);
   assert.equal(result.error,undefined);
   assert.equal(new Set(result.keys).size,15);
   console.log(engine,width,'rendered 15 groups including Sit legacy fallback:', result.keys.join(', '));
   await page.close();
  }
 } else if (process.env.FARM_TERRAIN_ONLY === '1') {
  const registry = await readFile('src/lib/game/terrain-art.ts', 'utf8');
  const terrain = [...registry.matchAll(/"terrain-[^"]+": "(terrain\/[^"]+\.svg)"/g)].map(match => match[1]);
  assert.equal(terrain.length, Object.values(model.ROAD_PATHS).flat().length + 7);
  for (const width of [1280, 393]) {
   for (const location of ['field', 'gang', 'pasar', 'sungai']) {
    const page = await browser.newPage({
     viewport: { width, height: width === 393 ? 852 : 900 },
     hasTouch: width === 393,
    });
    try {
     const currentRoad = model.ROAD_PATHS[location][0][1];
     const [roadX, roadY] = currentRoad[Math.floor(currentRoad.length / 2)];
     const centerX = Math.floor(roadX / model.WORLD.tile);
     const centerY = Math.floor(roadY / model.WORLD.tile);
     const nearby = [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => ({x: centerX + dx, y: centerY + dy})));
     const player = nearby.find(p => p.x > 0 && p.x < model.WORLD.width - 2
      && p.y > 0 && p.y < model.WORLD.height - 1
      && !model.areaBlocked(location, p.x, p.y) && !model.areaBlocked(location, p.x + 1, p.y));
     assert.ok(player, location + ' fixture needs a walkable approach');
     const state = {...seed, location, player: {...player, dir:'right'}, phoneRead:true};
     await page.addInitScript(data => {
      performance.setResourceTimingBufferSize(3000);
      if (!localStorage.getItem('yz-test-save')) localStorage.setItem('yz-test-save', JSON.stringify({data}));
     }, state);
     const terrainRequests = new Set();
     const idleRequests = new Set();
     page.on('response', response => {
      if (response.ok() && response.url().includes('/game/assets/terrain/')) {
       terrainRequests.add(new URL(response.url()).pathname.slice('/game/assets/'.length));
      }
      if (response.ok() && response.url().includes('/characters/motion/A01/basic/')) {
       idleRequests.add(new URL(response.url()).pathname);
      }
     });
     await start(page);
     if (engine === 'phaser') {
      await page.waitForFunction(() => document.querySelector('.yzg-phaser-host')?.style.opacity === '1', null, {timeout:15000});
     }
     await page.waitForFunction(files => {
      const loaded = new Set(performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
      return files.every(file => loaded.has('/game/assets/' + file));
     }, terrain, {timeout:15000});
     assert.deepEqual([...terrainRequests].sort(), [...terrain].sort(), 'renderer requests every terrain surface');
     if (individualIdle) {
      const expected = ['down', 'left', 'right', 'up'].map(dir => '/game/assets/characters/motion/A01/basic/' + dir + '/frame-01.png');
      await page.waitForFunction(files => {
       const loaded = new Set(performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
       return files.every(file => loaded.has(file));
      }, expected, {timeout:10000});
      assert.deepEqual([...idleRequests].sort(), expected);
     } else {
      assert.equal(idleRequests.size, 0);
     }
     const canvas = page.locator(engine === 'phaser' ? '.yzg-phaser-host canvas' : '.yzg-viewport > canvas');
     await canvas.screenshot({path:path.join(output,`terrain-${location}-${width}.png`),timeout:10000});
     await go(page, 'ArrowRight');
     await page.waitForFunction(({location, player}) => {
      const saved = JSON.parse(localStorage.getItem('yz-test-save'))?.data;
      return saved?.location === location && saved.player.x === player.x + 1 && saved.player.y === player.y;
     }, state, {timeout:10000});
     } catch (error) {
      console.error(location, width, errors, await page.locator('body').innerText({timeout:3000}).catch(() => 'unavailable'));
      throw error;
     } finally {
     await page.close();
    }
   }
  }
  assert.deepEqual(errors, []);
  console.log('PASS: all 29 terrain requests, four exterior scenes and short movement at desktop/mobile widths');
 } else {
 for (const width of [1280,393]) for(const room of ['home','shed']) {
  const page=await browser.newPage({viewport:{width,height:width===393?852:900},reducedMotion:'reduce'});
  const state={...seed,location:room,player:room==='shed'?{...model.SHED.spawn,dir:'up'}:{x:9,y:8,dir:'up'}};
  await page.addInitScript(data=>{if(!localStorage.getItem('yz-test-save'))localStorage.setItem('yz-test-save',JSON.stringify({data}));},state);
  await start(page);
  if(engine==='phaser')await page.waitForFunction(()=>document.querySelector('.yzg-phaser-host')?.style.opacity==='1',null,{timeout:15000});
  const ok=await page.evaluate(async files=>Promise.all(files.map(file=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img.naturalWidth>0);img.onerror=()=>resolve(false);img.src='/game/assets/'+file;}))),roomAssetPaths);
  assert.ok(ok.every(Boolean),'room images decode in browser');
  await page.waitForTimeout(1000);
  await page.screenshot({path:path.join(output,room+'-'+width+'.png'),fullPage:true});
  if(room==='home'){
   await go(page,'ArrowRight');
   await go(page,'ArrowUp',2);
   await saved(page,()=>{const s=JSON.parse(localStorage.getItem('yz-test-save')).data;return s.player.x===10&&s.player.y===6;});
   await go(page,'ArrowDown',2);
   await go(page,'ArrowLeft');
   await go(page,'ArrowUp');
   await go(page,'e');
   await page.getByRole('button',{name:'Tidur sampai pagi',exact:true}).click();
   if(a01RuntimeQa)await page.waitForFunction(()=>window.__a01Drawn.has('sleep-down-2'));
   await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.day===2);
  }else{
   await go(page,'ArrowUp',4);
   await go(page,'ArrowLeft',3);
   await go(page,'ArrowUp');
   await saved(page,()=>{const p=JSON.parse(localStorage.getItem('yz-test-save')).data.player;return p.x===9&&p.y===8&&p.dir==='up';});
   await go(page,'e');
   const dialog=page.getByRole('dialog',{name:'Gudang peralatan'});await dialog.waitFor();
   await dialog.locator('.yzg-storage-item').filter({hasText:'Gembor Penyiram'}).getByRole('button',{name:'Simpan'}).click();
   await saved(page,()=>!JSON.parse(localStorage.getItem('yz-test-save')).data.carriedTools.includes('water'));
   await dialog.locator('.yzg-storage-item').filter({hasText:'Gembor Penyiram'}).getByRole('button',{name:'Ambil'}).click();
   await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.carriedTools.includes('water'));
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no horizontal overflow');
  await page.close();
 }
 for(const width of [1280,393]){
  const page=await browser.newPage({viewport:{width,height:width===393?852:900},reducedMotion:'reduce'});
  const state={...seed,location:'field',player:{x:3,y:8,dir:'left'},plots:[{x:4,y:8,stage:3,watered:false},{x:5,y:8,stage:1,watered:false,harvests:1}]};
  await page.addInitScript(data=>{if(!localStorage.getItem('yz-test-save'))localStorage.setItem('yz-test-save',JSON.stringify({data}));},state);
  await start(page);
  if(engine==='phaser')await page.waitForFunction(()=>document.querySelector('.yzg-phaser-host')?.style.opacity==='1',null,{timeout:15000});
  await page.getByText('Buka keran',{exact:false}).first().waitFor();
  await go(page,'e');
  await saved(page,()=>{const s=JSON.parse(localStorage.getItem('yz-test-save')).data;return s.plots.every(plot=>plot.watered) && s.irrigationOpen===true});
  await page.getByText('Tutup keran',{exact:false}).first().waitFor();
  await page.screenshot({path:path.join(output,'cucumber-ripe-'+width+'.png')});
  await page.reload();await start(page);
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('yz-test-save'))).data.irrigationOpen,true);
  await go(page,'e');
  await saved(page,()=>{const s=JSON.parse(localStorage.getItem('yz-test-save')).data;return !s.irrigationOpen && s.plots.every(plot=>plot.watered)});
  // Approach from the west. A brief directional tap changes facing and
  // its movement is allowed, so stand one row south and look north from there.
  await go(page,'ArrowDown',2);
  await go(page,'ArrowRight');
  await go(page,'ArrowUp');
  await go(page,'e');
  await saved(page,()=>{const s=JSON.parse(localStorage.getItem('yz-test-save')).data;return s.harvested===1 && s.plots[0].stage===1 && s.plots[0].watered});
  await page.close();
 }
 for (const width of [1280, 393]) {
  for (const [room, building] of [['home', model.HOME], ['shed', model.SHED]]) {
   const touch = width === 393;
   const page = await browser.newPage({viewport:{width,height:touch?852:900},hasTouch:touch,reducedMotion:'reduce'});
   const state = {...seed, location:'field', player:{x:8,y:6,dir:'left'}, phoneRead:true};
   await page.addInitScript(data => {
    if (!localStorage.getItem('yz-test-save')) localStorage.setItem('yz-test-save', JSON.stringify({data}));
   }, state);
   await start(page);
   if (engine === 'phaser') await page.waitForFunction(() => document.querySelector('.yzg-phaser-host')?.style.opacity === '1', null, { timeout: 15000 });
   if (room === 'home') await page.screenshot({path:path.join(output,'exterior-'+width+'.png'),fullPage:true});
   const exitX = building.door.x;
   await tapExteriorDoor(page, (exitX+.5)*model.WORLD.tile, 83, touch);
   await page.waitForFunction(expectedRoom => {
    const { location, player } = JSON.parse(localStorage.getItem('yz-test-save')).data;
    return location === expectedRoom && player.x === 12 && player.y === 12;
   }, room, { timeout: 15000 });
   await go(page, 'ArrowDown');
   await saved(page, () => {
    const { player } = JSON.parse(localStorage.getItem('yz-test-save')).data;
    return player.x === 12 && player.y === 13 && player.dir === 'down';
   });
   await go(page, 'e');
   await page.waitForFunction(expectedX => {
    const { location, player } = JSON.parse(localStorage.getItem('yz-test-save')).data;
    return location === 'field' && player.x === expectedX && player.y === 5 && player.dir === 'down';
   }, exitX, { timeout: 15000 });
   await page.close();
  }
 }
 for (const width of [1280,393]) {
  const touch=width===393;
  const page=await browser.newPage({viewport:{width,height:touch?852:900},hasTouch:touch,
   reducedMotion:a01RuntimeQa?'no-preference':'reduce',
   ...(a01RuntimeQa && process.env.FARM_A01_QA_VIDEO === '1' ? {recordVideo:{dir:output,size:{width,height:touch?852:900}}} : {})});
  const {x,y}=model.INGGIT_WARUNG;
  const state={...seed,minutes:14*60,location:'field',player:{x,y:y+1,dir:'up'},phoneRead:true};
  await page.addInitScript(data=>{if(!localStorage.getItem('yz-test-save'))localStorage.setItem('yz-test-save',JSON.stringify({data}));},state);
  await start(page);
  if(a01RuntimeQa){
   const phone=page.getByRole('dialog',{name:'YZ Phone',exact:true});
   const portrait=async (scope,key)=>{
    const image=scope.locator(`img[src="/api/game/a01-runtime-qa/portrait-${key}"]`);
    await image.waitFor({state:'visible'});
    assert.ok(await image.evaluate(async element=>{await element.decode();return element.naturalWidth===256;}),key);
   };
   await page.locator('.yzg-phone-trigger').click();
   await portrait(phone,'phone');
   await phone.getByRole('button',{name:/Statistik/}).click();
   await portrait(phone,'portrait-front');
   await phone.getByRole('button',{name:'Beranda YZ Phone'}).click();
   await phone.getByRole('button',{name:/IKD/}).click();
   await portrait(phone,'profession');
   await phone.getByRole('button',{name:'Tutup ponsel'}).click();
  }
  if(engine==='phaser')await page.waitForFunction(()=>document.querySelector('.yzg-phaser-host')?.style.opacity==='1');
  await page.getByText('Bicara dengan Inggit',{exact:true}).first().waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({path:path.join(output,'warkop-'+width+'.png')});
  if(touch) await tapExteriorDoor(page,(x+.5)*model.WORLD.tile,111,true,{x:390,y:130});
  else await go(page,'e');
  const warung=page.getByRole('dialog',{name:/Inggit/});
  await warung.waitFor();
  if(a01RuntimeQa){
   const panel=warung.getByText('Ekspresi Yanzen · QA',{exact:true});
   await panel.click();
   const select=warung.getByLabel('Ekspresi QA Yanzen');
   const emotions=await select.locator('option').evaluateAll(options=>options.map(option=>option.value));
   assert.equal(emotions.length,8);
   for(const emotion of emotions){
    await select.selectOption(emotion);
    const image=warung.locator(`img[src="/api/game/a01-runtime-qa/portrait-${emotion}"]`);
    assert.ok(await image.evaluate(async element=>{await element.decode();return element.naturalWidth===256;}),emotion);
   }
   await panel.click();
  }
  await warung.getByText(/Mampir dulu/).first().waitFor();
  async function openWarungMenu(){
   const menu=warung.getByText('Menu Warung Inggit',{exact:true});
   const advance=warung.getByRole('button',{name:/^(Lanjut ›|Tampilkan teks)$/});
   for(let step=0;step<10&&!await menu.isVisible();step++){
    await menu.or(advance).first().waitFor();
    if(!await menu.isVisible())await advance.click();
   }
   await menu.click();
  }
  await openWarungMenu();
  await warung.getByRole('button',{name:/Kopi hitam/}).click();
  await saved(page,()=>{
   const state=JSON.parse(localStorage.getItem('yz-test-save')).data;
   return state.location==='field'&&state.coins===268&&state.player.dir==='down';
  });
  await page.getByText('Yanzen menikmati kopi hitam.',{exact:true}).first().waitFor();
  if(a01RuntimeQa)await page.screenshot({path:path.join(output,'kopi-hitam-'+width+'.png')});
  await page.waitForTimeout(1500);
  if(a01RuntimeQa){
   const states=await page.evaluate(()=>[...window.__a01Drawn].filter(key=>key.startsWith('item-kopi-hitam-')));
   assert.deepEqual(states,['item-kopi-hitam-full','item-kopi-hitam-partial','item-kopi-hitam-empty']);
   await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.coins===268);
  }
  await go(page,'ArrowUp');
  await go(page,'e');
  await warung.waitFor();
  await openWarungMenu();
  await warung.getByRole('button',{name:/Bala-bala/}).click();
  await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.coins===253);
  if(a01RuntimeQa){
   await page.waitForFunction(()=>window.__a01Drawn.has('item-bala-bala-partial'));
   await page.reload();
   await page.waitForFunction(() => /Siap|Tersimpan/.test(document.querySelector('.yzg-headsup')?.textContent ?? ''));
   await saved(page,()=>JSON.parse(localStorage.getItem('yz-test-save')).data.coins===253);
  }
  await page.close();
 }
 const poultry=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,reducedMotion:'reduce'});
 const { IYAN_MARKET, POULTRY, INGGIT_WARUNG }=model;
 const atShop={...seed,location:'pasar',minutes:10*60,player:{x:IYAN_MARKET.x,y:IYAN_MARKET.y+2,dir:'up'}};
 await poultry.addInitScript(data=>{
  if(!localStorage.getItem('yz-test-save'))localStorage.setItem('yz-test-save',JSON.stringify({data}));
 },atShop);
 await start(poultry);
 await poultry.waitForFunction(()=>!document.querySelector('.yzg-loading'));
 await tapExteriorDoor(poultry,IYAN_MARKET.x*20+10,142,true,{x:IYAN_MARKET.x*20+10,y:(IYAN_MARKET.y+2)*20+10});
 const shop=poultry.getByRole('dialog',{name:/Iyan Rustiana/});
 await shop.getByRole('img',{name:'Iyan Rustiana',exact:true}).waitFor();
 await shop.locator('[data-character="W026"][data-emotion="neutral"]').waitFor();
 await shop.getByRole('button',{name:'Lanjut ›',exact:true}).click();
 await shop.locator('[data-character="W026"][data-emotion="worried"] img').evaluate(img=>img.decode());
 await shop.getByRole('button',{name:/Ambil misi · Telur buat Warung/}).click();
 await shop.locator('[data-character="W026"][data-emotion="happy"] img').evaluate(img=>img.decode());
 await poultry.waitForFunction(()=>JSON.parse(localStorage.getItem('yz-test-save'))?.data?.poultry?.quest==='feed');
 await shop.getByText('Lapak pakan Iyan',{exact:true}).waitFor();
 await shop.getByRole('button',{name:/Beli 5 porsi pakan/}).click();
 await poultry.waitForFunction(()=>JSON.parse(localStorage.getItem('yz-test-save'))?.data?.poultry?.feed===5);
 await loadLegacyCheckpoint(poultry,{location:'field',player:{x:POULTRY.feeder.x,y:POULTRY.feeder.y-1,dir:'down'}});
 await poultry.getByRole('button',{name:'Aksi',exact:true}).click();
 await poultry.waitForFunction(()=>JSON.parse(localStorage.getItem('yz-test-save'))?.data?.poultry?.feed===4);
 await loadLegacyCheckpoint(poultry,{location:'home',player:{x:9,y:8,dir:'up'}});
 await poultry.getByRole('button',{name:'Aksi',exact:true}).click();
 await poultry.getByRole('button',{name:'Tidur sampai pagi',exact:true}).click();
 await poultry.waitForFunction(()=>JSON.parse(localStorage.getItem('yz-test-save'))?.data?.poultry?.nest===1);
 await loadLegacyCheckpoint(poultry,{location:'field',player:{x:POULTRY.nest.x,y:POULTRY.nest.y-1,dir:'down'}});
 await poultry.getByRole('button',{name:'Aksi',exact:true}).click();
 await poultry.waitForFunction(()=>JSON.parse(localStorage.getItem('yz-test-save'))?.data?.poultry?.eggs===1);
 await loadLegacyCheckpoint(poultry,{location:'field',player:{x:INGGIT_WARUNG.x,y:INGGIT_WARUNG.y+1,dir:'up'}});
 await poultry.getByRole('button',{name:'Aksi',exact:true}).click();
 const inggitEggs=poultry.getByRole('dialog',{name:/Inggit/});
 await inggitEggs.waitFor();
 const nextEggLine=inggitEggs.getByRole('button',{name:'Lanjut ›',exact:true});
 const sellEggs=inggitEggs.getByRole('button',{name:/Jual 1 telur/});
 for(let i=0;i<8;i++){
  await nextEggLine.or(sellEggs).first().waitFor();
  if(await sellEggs.isVisible())break;
  await nextEggLine.click();
 }
 await sellEggs.click();
 await poultry.waitForFunction(()=>{
  const {poultry,coins}=JSON.parse(localStorage.getItem('yz-test-save')).data;
  return poultry.eggs===0&&poultry.quest==='report'&&coins===268;
 });
 await loadLegacyCheckpoint(poultry,{location:'pasar',minutes:600,player:{x:IYAN_MARKET.x,y:IYAN_MARKET.y+1,dir:'up'}});
 await poultry.getByRole('button',{name:'Aksi',exact:true}).click();
 await shop.getByRole('button',{name:'Kabari Iyan soal telur'}).click();
 await poultry.waitForFunction(()=>{
  const {poultry,coins}=JSON.parse(localStorage.getItem('yz-test-save')).data;
  return poultry.quest==='done'&&coins===303;
 });
 await poultry.close();
 const conflict=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 await conflict.addInitScript(data=>{
  if(!localStorage.getItem('yz-test-save')) {
   localStorage.setItem('yz-test-save',JSON.stringify({data,updatedAt:'2026-11-25T00:00:00.000Z'}));
  }
 },seed);
 await start(conflict);
 await conflict.waitForFunction(()=>window.__saveAttempts>0);
 // Emulate a second writer advancing both the data and revision after this tab loaded.
 const attempts=await conflict.evaluate(()=>{
  const row=JSON.parse(localStorage.getItem('yz-test-save'));
  row.data.coins=555;
  row.updatedAt=new Date(Date.parse(row.updatedAt)+1000).toISOString();
  localStorage.setItem('yz-test-save',JSON.stringify(row));
  return window.__saveAttempts;
 });
 await conflict.getByRole('button',{name:'☁ Simpan'}).click();
 const recovery=conflict.getByRole('button',{name:'Muat progres terbaru'});
 await recovery.waitFor();
 assert.equal(await conflict.getByRole('button',{name:'Coba simpan kembali'}).count(),0);
 assert.equal(await conflict.evaluate(()=>window.__saveAttempts),attempts+1);
 await recovery.click();
 await conflict.waitForFunction(()=>!document.querySelector(".yzg-loading"));
 await conflict.locator('.yzg-headsup').getByText(/55[.\s]?500/).waitFor();
 assert.equal(await recovery.count(),0);
 await conflict.close();
 assert.deepEqual(errors,[]);
 if (a01RuntimeQa) {
   const manifest = JSON.parse(await readFile('tmp/a01-runtime-qa/manifest.json', 'utf8'));
   const required = manifest.filter(record => !record.key.startsWith('portrait-')).map(record => record.key);
   assert.equal(required.length, 197);
   assert.deepEqual(required.filter(key => !servedQaAssets.has(key)), []);
   const portraits=manifest.filter(record=>record.key.startsWith('portrait-')).map(record=>record.key);
   assert.equal(portraits.length,11);
   assert.deepEqual(portraits.filter(key=>!servedQaAssets.has(key)),[]);
   assert.equal(servedQaAssets.size, required.length+portraits.length);
   console.log('PASS: 197 body/item QA PNGs served and all 11 portraits decoded through game UI');
   if(engine==='phaser'){
    const page=await browser.newPage();
    await page.route('**/api/game/a01-runtime-qa/basic-down-1',route=>route.fulfill({status:404}));
    const state={...seed,location:'field',player:{...seed.player,dir:'down'}};
    await page.addInitScript(data=>localStorage.setItem('yz-test-save',JSON.stringify({data})),state);
    await start(page);
    await page.waitForFunction(()=>document.querySelector('.yzg-phaser-host')?.style.opacity==='1');
    assert.equal(await page.evaluate(()=>window.__a01Drawn.has('basic-down-1')),false);
    await page.close();
    console.log('PASS: missing QA texture leaves Phaser active with legacy fallback');
   }
 }
 console.log('PASS: desktop/mobile room assets decode, bed sleep, shed tool transfer, exterior doors, save and layout');
 }
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
