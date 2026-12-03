import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true});
try {
 for (const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport,hasTouch:viewport.width<500,isMobile:viewport.width<500});
  const errors=[],remote=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("request",req=>{if(/^https?:/.test(req.url()))remote.push(req.url())});
  await page.goto(new URL("index.html",import.meta.url).href);
  await page.waitForFunction(()=>document.querySelector("#stats").textContent.includes("19/19"));
  assert.equal(await page.locator("#modes button").count(),7);
  for(const name of ["Blueprint","Architecture","Environment","Collision","Gameplay","Comparison","HD Preview"]){
   await page.getByRole("button",{name,exact:true}).click();assert.match(await page.locator("#stats").textContent(),new RegExp(name));
  }
  await page.keyboard.press("ArrowDown");assert.match(await page.locator("#stats").textContent(),/\(6,5\)/);
  await page.getByRole("button",{name:"Barat",exact:true}).click();await page.getByRole("button",{name:"Selatan",exact:true}).click();
  await page.getByRole("button",{name:"Interaksi (E)",exact:true}).click();assert.match(await page.locator("#status").textContent(),/hoe/);
  await page.selectOption("#action","plant");await page.click("#use");assert.match(await page.locator("#status").textContent(),/plant/);
  for(let i=0;i<3;i++){await page.selectOption("#action","water");await page.click("#use");await page.click("#day")}
  await page.selectOption("#action","harvest");await page.click("#use");assert.match(await page.locator("#stats").textContent(),/Panen 1/);
  await page.click("#reset");assert.match(await page.locator("#stats").textContent(),/Hari 1 · Panen 0 · \(6,4\)/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  await page.close();console.log("PASS",viewport);
 }
}finally{await browser.close()}
