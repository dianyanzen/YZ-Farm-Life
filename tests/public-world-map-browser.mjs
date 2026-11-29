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
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    const response = await page.goto(`${origin}/maps`);
    if (response?.status() !== 200 || new URL(page.url()).pathname !== '/maps') throw new Error(`${name}: public /maps unavailable`);
    const publicData = await page.locator('#atlas-data').textContent().then(JSON.parse);
    if (publicData.districts.length !== 30 || publicData.villages.length !== 151 || publicData.cells.length !== 295 || publicData.roads.length !== 396) throw new Error(`${name}: incomplete citywide projection`);
    if (publicData.cells.filter(cell => cell[5]).length !== 4) throw new Error(`${name}: playable scope changed`);
    if (publicData.river.length !== 47 || publicData.river.indexOf('PSL-02') >= publicData.river.indexOf('WAT-01') || publicData.river.indexOf('WAT-01') >= publicData.river.indexOf('PSL-04')) throw new Error(`${name}: Cikapundung story route broken`);
    if (await page.locator('#map polyline').count() !== 1) throw new Error(`${name}: continuous river missing`);
    if (requests.some(url => /supabase|\/api\/|\/save(?:\/|\?)/i.test(url))) throw new Error(`${name}: map requested private service`);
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
    await page.locator('#district').selectOption('bdg/cibiru');
    if (await page.locator('#village option').count() !== 5) throw new Error(`${name}: Cibiru village filter incomplete`);
    await page.locator('#village').selectOption('bdg/cibiru/cipadung');
    if (await page.locator('g[data-zone][data-filtered="false"]').count() !== 1) throw new Error(`${name}: village filter did not isolate one zone`);
    await page.locator('#reset').click();
    if (await page.locator('g[data-zone][data-filtered="false"]').count() !== 295) throw new Error(`${name}: reset did not restore full city`);
    await page.screenshot({ path: `${process.env.TEMP || '/tmp'}/yz-map-${name}.png`, fullPage: true });
    console.log(`${name}: anonymous /maps 200, status visibility PASS`);
    await context.close();
  }
} finally {
  await browser.close();
}
