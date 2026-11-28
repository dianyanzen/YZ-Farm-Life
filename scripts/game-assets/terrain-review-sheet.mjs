import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { browserPath } from "../../tests/browser-path.mjs";

const registry = await readFile("src/lib/game/terrain-art.ts", "utf8");
const assets = [...registry.matchAll(/"(terrain-[^"]+)": "(terrain\/[^"]+\.svg)"/g)];
const browser = await chromium.launch({ executablePath: await browserPath() });
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 960 } });
  const cards = await Promise.all(assets.map(async ([, id, path]) => {
    const bytes = await readFile("public/game/assets/" + path);
    return `<figure><img src="data:image/svg+xml;base64,${bytes.toString("base64")}"><figcaption>${id}</figcaption></figure>`;
  }));
  await page.setContent(`<style>body{margin:8px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
    figure{margin:0;text-align:center;font:12px monospace}img{width:100%;height:125px;object-fit:contain;
    background:repeating-conic-gradient(#ddd 0% 25%,#fff 0% 50%) 0 0/12px 12px;image-rendering:pixelated}</style>${cards.join("")}`);
  await page.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.screenshot({ path: process.argv[2] ?? "../phase7-terrain-review.png", fullPage: true });
} finally {
  await browser.close();
}
