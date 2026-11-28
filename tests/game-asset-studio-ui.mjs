import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "@playwright/test";
import { browserPath } from "./browser-path.mjs";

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
