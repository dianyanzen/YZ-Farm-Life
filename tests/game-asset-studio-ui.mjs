import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { buildA01Review } from "../scripts/game-assets/a01-review-data.mjs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "@playwright/test";
import { browserPath } from "./browser-path.mjs";


// Exercise selection against real catalog metadata with injected hash/preview fixtures.
const json = name => JSON.parse(readFileSync(new URL("../game-assets/catalog/"+name,import.meta.url),"utf8"));
const plan=json("yanzen-identity-v2-plan.json"), intake=json("yanzen-a01-production-intake.json");
const consumables=json("yanzen-a01-consumables-plan.json");
const batches=[json("yanzen-identity-v2-batch-001.json"),json("yanzen-identity-v2-batch-003.json")];
const hashes=new Map([...intake.candidates.map(a=>[a.sourcePath,a.sha256]),
  ...batches.flatMap(b=>b.files.map(f=>[f.path,f.sha256])),
  ...plan.entries.filter(e=>e.category==="activity-prop").map(e=>[e.existingRuntimeFile,e.runtimeSHA256]),
  ...consumables.entries.map(e=>[e.reference,"a".repeat(64)])]);
const project = (input=intake) => buildA01Review({plan,intake:input,consumables,batches,
  hash:p=>hashes.get(p)??null,preview:p=>"/fixture/"+p});
const projected=project();
assert.equal(projected.summary.bodyMotion,plan.entries.filter(e=>["motion","activity-body"].includes(e.category)).length);
assert.equal(projected.summary.items,consumables.entries.length);
assert.equal(projected.rows.length,new Set(projected.rows.map(r=>r.id)).size);
assert.ok(projected.rows.every(r=>r.runtimeApproved===false));
const retry=projected.rows.find(r=>r.id==="A01-sleep-2");
assert.ok(retry.eligible);
const latestAttempt=Math.max(...intake.candidates.filter(a=>a.assetId===retry.id).map(a=>a.attempt));
assert.equal(retry.history.find(a=>a.path===retry.candidate.path).attempt,latestAttempt);
assert.ok(retry.history.filter(a=>a.attempt<latestAttempt).every(a=>a.status!=="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING"));
assert.ok(retry.history.some(a=>a.status==="VISUAL_QA_REJECTED"));
hashes.set(retry.candidate.path,"b".repeat(64));
assert.equal(project().rows.find(r=>r.id===retry.id).eligible,false);
hashes.set(retry.candidate.path,retry.candidate.sha256);
const conflicting={...intake,candidates:[...intake.candidates,{...intake.candidates.find(a=>a.sourcePath===retry.candidate.path)}]};
assert.equal(project(conflicting).rows.find(r=>r.id===retry.id).sourceStatus,"AMBIGUOUS");

const studio = spawn(process.execPath, ["scripts/game-assets/asset-studio.mjs"]);
let browser;
try {
  const [address] = await Promise.race([
    once(studio.stdout, "data"),
    once(studio, "exit").then(([code]) => { throw new Error("Studio exited: " + code); }),
  ]);
  const base = address.toString().trim();
  browser = await chromium.launch({ executablePath: await browserPath() });
  const page = await browser.newPage();
  await page.goto(base);
  await page.locator("#gallery button").first().waitFor({ timeout: 10000 });
  assert.equal(await page.locator("#gallery button").count(), 24);
  await page.locator("#search").fill("shed-front-trim");
  await page.locator("#gallery button").first().click();
  assert.match(await page.locator("#inspect").innerText(), /exactDuplicates/);
  await page.waitForFunction(() => [...document.querySelectorAll("#inspect img")]
    .some(image => image.naturalWidth > 0), null, { timeout: 10000 });
  await page.locator("#sequence").selectOption("legacy:A01 / basic / down");
  await page.locator("#scaleComparison").check();
  await page.waitForFunction(() => document.querySelector("#scaleInfo").textContent.includes("trim 200×12"));
  if (process.env.FARM_STUDIO_SCREENSHOT) {
    await page.locator("#scaleCanvas").screenshot({ path: process.env.FARM_STUDIO_SCREENSHOT });
  }
  await page.locator("#scaleComparison").uncheck();
  for (const direction of ["down", "left", "right", "up"]) {
    await page.locator("#sequence").selectOption("legacy:A01 / basic / " + direction);
    const rendered = new Set();
    for (const index of [0, 1, 2]) {
      await page.waitForFunction(() => {
        const canvas = document.querySelector("#frame");
        const pixels = canvas.getContext("2d").getImageData(24, 4, 48, 44).data;
        return pixels.some((value, offset) => offset % 4 === 3 && value === 255);
      }, null, { timeout: 10000 });
      assert.match(await page.locator("#motion").innerText(), new RegExp("frame-0" + index));
      rendered.add(await page.locator("#frame").evaluate(canvas => canvas.toDataURL()));
      if (index < 2) await page.locator("#step").click();
    }
    assert.equal(rendered.size, 3, direction + " must render three distinct poses");
  }
  await page.locator("#sequence").selectOption("legacy:A01 / walk / down");
  assert.match(await page.locator("#motion").innerText(), /File belum tersedia/);
  assert.equal((await page.request.get(base + "/png/%2e%2e%2fpackage.json")).status(), 404);
  assert.equal((await page.request.post(base + "/data")).status(), 404);
  const data = await (await fetch(base + "/data")).json();
  const terrain = data.graph.filter(asset => asset.review?.category === "terrain");
  assert.equal(terrain.length, 29);
  assert.ok(terrain.every(asset => asset.visual === "reviewed" && asset.retention === "KEEP"));
  const groups = new Map();
  for (const asset of data.graph) groups.set(asset.gitBlobSha, (groups.get(asset.gitBlobSha) ?? 0) + 1);
  // A01 review is read-only and does not promote runtime artwork.
  const reviewResponse=await page.request.get(base+"/a01-data");
  assert.equal(reviewResponse.status(),200);
  const review=await reviewResponse.json();
  assert.equal(review.rows.length,projected.rows.length);
  assert.equal(review.rows.length,228);
  assert.ok(review.rows.every(row=>row.eligible && row.candidate.integrity==="MATCH"),
    review.rows.filter(row=>!row.eligible).map(row=>row.id).join(", "));
  const pngs=new Map();
  for(const row of review.rows){
    for(const ref of [row.candidate,...row.references,row.legacy].filter(ref=>ref?.preview)){
      pngs.set(ref.preview,ref);
    }
  }
  const files=[...pngs.values()];
  for(let offset=0;offset<files.length;offset+=12){
    const batch=files.slice(offset,offset+12);
    await Promise.all(batch.map(async ref=>{
      const response=await fetch(base+ref.preview);
      assert.equal(response.status,200,ref.path);
      const bytes=Buffer.from(await response.arrayBuffer());
      assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a",ref.path);
      assert.equal(createHash("sha256").update(bytes).digest("hex"),ref.sha256,ref.path);
    }));
    const failed=await page.evaluate(async urls=>{
      const results=await Promise.all(urls.map(async url=>{
        const image=new Image();
        image.src=url;
        try{await image.decode();return image.naturalWidth&&image.naturalHeight?null:url}
        catch{return url}
      }));
      return results.filter(Boolean);
    },batch.map(ref=>ref.preview));
    assert.deepEqual(failed,[]);
  }
  console.log(`Verified ${review.rows.length} review rows across ${files.length} distinct PNG URLs by byte hash and browser decode.`);
  assert.equal(review.summary.runtimeApproved,0);
  assert.equal((await page.request.post(base+"/a01-data")).status(),404);
  await page.goto(base+"/a01-review");
  await page.locator("#group").selectOption("sleep / down");
  await page.locator('#frames button[title="A01-sleep-2"]').click();
  assert.equal(await page.locator("#name").innerText(),"A01-sleep-2");
  await page.waitForFunction(()=>document.querySelector("#images img")?.naturalWidth>0);
  await page.waitForFunction(()=>document.querySelector("#runtimeInfo").textContent.includes("24×32 px"));
  const preview=page.locator("#runtimeCurrent");
  assert.equal(await preview.getAttribute("width"),"24");
  assert.equal(await preview.getAttribute("height"),"32");
  const beforeOnion=await preview.evaluate(canvas=>canvas.toDataURL());
  await page.locator("#onion").check();
  await page.waitForFunction(before=>document.querySelector("#runtimeCurrent").toDataURL()!==before,beforeOnion);
  await page.locator("#note").fill("Fixture: periksa posisi kaki");
  await page.locator("#revise").click();
  assert.equal(await page.locator("#decision").innerText(),"revise");
  const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#export").click()]);
  const draft=JSON.parse(readFileSync(await download.path(),"utf8"));
  assert.equal(draft.decisions.length,1);
  assert.equal(draft.decisions[0].sha256,retry.candidate.sha256);
  assert.equal(draft.decisions[0].runtimeApproved,false);
  assert.equal(draft.runtimeApproved,false);
  await page.locator("#clear").click();
  await page.locator("#import").setInputFiles({name:"review.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(draft))});
  await page.waitForFunction(()=>document.querySelector("#decision").textContent==="revise");
  const stale={...draft,decisions:[{...draft.decisions[0],sha256:"c".repeat(64)}]};
  await page.locator("#clear").click();
  await page.locator("#import").setInputFiles({name:"stale.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(stale))});
  await page.waitForFunction(()=>document.querySelector("#message").textContent.includes("1 dilewati"));
  assert.equal(await page.locator("#decision").innerText(),"Belum diputuskan");
  console.log({
    media: data.graph.length,
    png: data.graph.filter(asset => asset.preview).length,
    declaredConsumers: data.graph.filter(asset => asset.references.length > 1).length,
    duplicateGroups: [...groups.values()].filter(size => size > 1).length,
    missingFrames: data.slots.filter(slot => !slot.preview).length,
    legacy: data.legacy.length,
  });
} finally {
  studio.kill();
  await browser?.close();
}
