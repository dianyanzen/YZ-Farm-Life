import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const url = new URL('./index.html', import.meta.url);
const html = await readFile(url,'utf8');
const scripts = [...html.matchAll(/<script>\s*([\s\S]*?)\s*<\/script>/g)];
assert.equal(scripts.length, 1, 'expected exactly one inline script');
const script = scripts[0][1];
new Function(script);
assert.equal(new Function(script.slice(0,script.indexOf(';const manifest='))+';return core.selfTest()')(),20);
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{} )});
try {
 for (const [label,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]) {
  const page=await browser.newPage(options),errors=[],outbound=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))outbound.push(r.url())});
  await page.goto(url.href);
  await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('20 PASS'));
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('13,10'));
  if(label==='mobile')await page.locator('[data-dir=left]').tap();else await page.locator('[data-dir=left]').click();
  await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('12,10'));
  await page.locator('#grid').check();
  await page.locator('#scale').selectOption('58');
  await page.locator('#reset').click();
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('11,10'));
  await page.locator('[data-action=hoe]').click();
  await page.locator('[data-action=plant]').click();
  await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('Bibit 11'));
  for(let i=0;i<3;i++){await page.locator('[data-action=water]').click();await page.locator('#day').click()}
  await page.locator('[data-action=harvest]').click();
  await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('Panen 1'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'horizontal overflow');
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(label+' fixture smoke PASS; no outbound request');
  await page.close();
 }
} finally {await browser.close()}
console.log('Browser fixture only; real PNG import, mobile device performance, visual approval and production QA not covered.');
