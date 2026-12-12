import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {browserPath} from '../../../tests/browser-path.mjs';
const url=process.argv[2]||'http://127.0.0.1:3013';
const output=resolve(process.argv[3]||'../YZ-V4-Runtime-Evidence-20261212');
const baseline=process.argv.includes('--baseline');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:await browserPath(),headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--disable-gpu']});
const report={capturedUtc:new Date().toISOString(),url,baseline,hardwareScope:'desktop browser and mobile viewport emulation on Server7 CPU; no mobile hardware claim',viewports:[]};
try {
  for(const viewport of [{width:1280,height:900},{width:393,height:852}]){
    const mobile=viewport.width<500,name=mobile?'mobile':'desktop';
    const context=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,
      recordVideo:{dir:resolve(output,'video'),size:viewport}});
    const page=await context.newPage();const errors=[],failed=[],outbound=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)failed.push({status:r.status(),path:new URL(r.url()).pathname});});
    await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==new URL(url).origin&&/^https?:/.test(u.protocol)){outbound.push(u.origin);return route.abort();}return route.continue();});
    const started=performance.now();await page.goto(url+(baseline?'?baseline=1':''),{waitUntil:'networkidle'});
    const help=page.getByRole('button',{name:'Mengerti'});if(await help.isVisible())await help.click();
    await page.waitForFunction(()=>window.__YZ_V4?.snapshot().ready&&document.querySelector('.yzg-phaser-host')?.style.opacity==='1',null,{timeout:60000});
    await page.waitForTimeout(1000);
    const readyMs=performance.now()-started;
    await page.screenshot({path:resolve(output,`${name}-gameplay.png`),fullPage:true});
    const initial=await page.evaluate(()=>window.__YZ_V4.snapshot());
    await page.evaluate(()=>window.__YZ_V4.overview(true));await page.waitForTimeout(250);
    await page.locator('.yzg-phaser-host canvas').screenshot({path:resolve(output,`${name}-full-map.png`)});
    await page.evaluate(()=>window.__YZ_V4.overlay(true));await page.waitForTimeout(250);
    await page.locator('.yzg-phaser-host canvas').screenshot({path:resolve(output,`${name}-spatial-overlay.png`)});
    await page.evaluate(()=>{window.__YZ_V4.overlay(false);window.__YZ_V4.overview(false)});
    await page.waitForTimeout(300);
    // Physical keyboard movement, reversal and release through the real React input/model.
    const controls=[];
    for(const key of ['ArrowDown','ArrowRight','ArrowLeft','s','w']){
      const before=await page.evaluate(()=>window.__YZ_V4.snapshot().player);
      await page.keyboard.down(key);await page.waitForTimeout(320);await page.keyboard.up(key);await page.waitForTimeout(260);
      const after=await page.evaluate(()=>window.__YZ_V4.snapshot().player);
      controls.push({key,before,after,moved:before.x!==after.x||before.y!==after.y});
    }
    const release=await page.evaluate(()=>window.__YZ_V4.snapshot().player);await page.waitForTimeout(500);
    const afterRelease=await page.evaluate(()=>window.__YZ_V4.snapshot().player);
    let touch=null;
    if(mobile){const before=afterRelease;await page.getByRole('button',{name:'Bawah',exact:true}).tap();await page.waitForTimeout(400);touch={before,after:await page.evaluate(()=>window.__YZ_V4.snapshot().player)};}
    const motion=[];
    if(!baseline){for(const clip of ['idle','breeze','wind','strong-wind','rain']){
      await page.evaluate(c=>window.__YZ_V4.setProfile(c),clip);await page.waitForTimeout(120);
      const a=await page.evaluate(()=>window.__YZ_V4.snapshot());await page.waitForTimeout(650);
      const b=await page.evaluate(()=>window.__YZ_V4.snapshot());motion.push({clip,before:a.bananas,after:b.bananas});
      if(!mobile)await page.screenshot({path:resolve(output,`desktop-${clip}.png`),fullPage:true});
    }}
    await page.screenshot({path:resolve(output,`${name}-after-controls.png`),fullPage:true});
    const final=await page.evaluate(()=>window.__YZ_V4.snapshot());
    const clippedControls=await page.locator('.yzg-buttons button').evaluateAll(buttons=>buttons.filter(b=>{const r=b.getBoundingClientRect();return r.right>innerWidth+1||r.left<0}).map(b=>b.textContent));
    report.viewports.push({name,viewport,readyMs,initial,controls,releaseStable:JSON.stringify(release)===JSON.stringify(afterRelease),touch,motion,clippedControls,final,errors,failedRequests:failed,outbound});
    await context.close();
  }
} finally {await browser.close();await writeFile(resolve(output,'runtime-report.json'),JSON.stringify(report,null,2));}
console.log(JSON.stringify(report.viewports.map(x=>({name:x.name,readyMs:x.readyMs,errors:x.errors,failedRequests:x.failedRequests.length,bananas:x.final.bananas.length,releaseStable:x.releaseStable,controls:x.controls.map(y=>({key:y.key,moved:y.moved}))})),null,2));
if(report.viewports.some(x=>x.errors.length||x.failedRequests.length||x.outbound.length||!x.releaseStable||x.clippedControls.length||x.controls.some(c=>!c.moved)||(!baseline&&(!x.final.bananas.length||x.motion.some(m=>m.before[0]?.frame===m.after[0]?.frame)))))process.exitCode=1;
