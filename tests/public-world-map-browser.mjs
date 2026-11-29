import { chromium, devices } from 'playwright';

const origin = process.env.YZ_MAP_QA_ORIGIN || 'http://localhost:3147';
const browser = await chromium.launch({ headless: true, channel: process.env.YZ_MAP_QA_BROWSER || 'chrome' });
try {
  for (const [name, options] of [
    ['desktop', { viewport: { width: 1440, height: 900 } }],
    ['mobile', devices['iPhone 13']],
  ]) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    const response = await page.goto(`${origin}/maps`);
    if (response?.status() !== 200 || new URL(page.url()).pathname !== '/maps') throw new Error(`${name}: public /maps unavailable`);
    const zone = page.locator('g[data-zone="ANC-01"]');
    await zone.waitFor();
    const label = zone.locator('.zone-status');
    if (await label.evaluate(el => getComputedStyle(el).visibility) !== 'hidden') throw new Error(`${name}: Coming Soon shown at rest`);
    if (name === 'desktop') {
      await zone.hover();
      if (await label.evaluate(el => getComputedStyle(el).visibility) !== 'visible') throw new Error('desktop: hover status absent');
      await page.mouse.move(0, 0);
      await zone.focus();
      if (await label.evaluate(el => getComputedStyle(el).visibility) !== 'visible') throw new Error('desktop: focus status absent');
    } else {
      await zone.tap();
      if (await label.evaluate(el => getComputedStyle(el).visibility) !== 'visible') throw new Error('mobile: tap status absent');
    }
    await page.screenshot({ path: `${process.env.TEMP || '/tmp'}/yz-map-${name}.png`, fullPage: true });
    console.log(`${name}: anonymous /maps 200, status visibility PASS`);
    await context.close();
  }
} finally {
  await browser.close();
}
