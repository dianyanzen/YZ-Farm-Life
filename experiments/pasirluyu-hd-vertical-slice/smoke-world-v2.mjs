import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true});
try{for(const device of [{viewport:{width:1280,height:900}},{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]){
 const page=await browser.newPage(device);const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await page.goto(new URL("world-v2.html",import.meta.url).href);
 await page.waitForFunction(()=>document.getElementById("readout").textContent.includes("HD V2"));
 assert.deepEqual(await page.evaluate(()=>[core.W,core.H,core.T,BODY]),[48,24,40,58]);
 assert.equal(await page.locator("[data-dir], [data-action]").count(),0);
 await page.locator("#world").scrollIntoViewIfNeeded();
 const point=await page.evaluate(()=>{const r=world.getBoundingClientRect();return {x:r.left+((10.5*TILE-camera.x)/camera.w)*r.width,y:r.top+((6.5*TILE-camera.y)/camera.h)*r.height}});
 if(device.hasTouch)await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
 await page.waitForFunction(()=>s.x===10&&s.y===6);
 await page.keyboard.press("ArrowDown");await page.waitForFunction(()=>s.y===7);
 await page.keyboard.press("Escape");assert.equal(await page.evaluate(()=>queue.length),0);
 const before=await page.evaluate(()=>[camera.w,camera.h]);await page.locator("#world").hover();await page.mouse.wheel(0,-500);assert.deepEqual(await page.evaluate(()=>[camera.w,camera.h]),before);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 await page.close();console.log("PASS",device.viewport);
}}finally{await browser.close()}
