// Local QA for the isolated, no-NPC PSL-02 evaluation candidate.
// Serves only the checked-in static lab, blocks off-origin requests and never deploys.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { resolve, extname, relative, sep, dirname } from "node:path";
import { createHash } from "node:crypto";
import { chromium, expect } from "@playwright/test";

const root = resolve(process.env.YZ_PSL02_TESTER_ROOT || "experiments/pasirluyu-hd-vertical-slice/tester-lab");
const parameters = JSON.parse(readFileSync("docs/game-dev/PSL02_EVALUATION_PARAMETERS_20261207.json", "utf8"));
const entry = "/lab/psl02/";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json",
};
const args = process.argv.slice(2);
const evidenceDir = resolve(args[0] || "tmp/psl02-evaluation-evidence");
const configuredBaseUrl = process.env.PSL02_EVALUATION_BASE_URL;
const relativeEvidence = relative(root, evidenceDir);
assert.ok(
  relativeEvidence === ".." || relativeEvidence.startsWith(`..${sep}`) ||
    relativeEvidence.startsWith(`${sep}${sep}`),
  "Evidence must be outside the static Tester package",
);
mkdirSync(evidenceDir, { recursive: true });

function selectBrowser() {
  for (const candidate of [
    process.env.CHROMIUM_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].filter(Boolean)) {
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // Try the next already-installed browser.
    }
  }
  return undefined;
}

const server = createServer((request, response) => {
  let path;
  try {
    path = new URL(request.url || "/", "http://127.0.0.1").pathname;
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (path === "/" || path.endsWith("/")) path += "index.html";
  const file = resolve(root, `.${path}`);
  if (
    request.method !== "GET" ||
    !(file === root || file.startsWith(root + sep)) ||
    !statSync(file, { throwIfNoEntry: false })?.isFile()
  ) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    "Content-Type": mime[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(readFileSync(file));
});

const report = {
  status: "FAIL",
  candidate: entry,
  npcActors: 0,
  externalRequests: 0,
  consoleErrors: 0,
  game: null,
  desktop: null,
  mobile: null,
};
let browser;

try {
  let origin;
  if (configuredBaseUrl) {
    const parsed = new URL(configuredBaseUrl);
    assert.ok(parsed.protocol === "https:" || parsed.hostname === "127.0.0.1");
    assert.equal(parsed.pathname, "/");
    origin = parsed.origin;
  } else {
    await new Promise((resolveListen, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolveListen);
    });
    origin = `http://127.0.0.1:${server.address().port}`;
  }
  const landing = await fetch(origin + "/");
  assert.equal(landing.status, 200, "Tester landing page must be anonymous and available");
  const landingHtml = await landing.text();
  const landingRoutes = ["/lab/psl02/", "/lab/psl02-revitalization.html", "/lab/hd-rendering.html", "/lab/psl02-master-v2.png"];
  for (const route of landingRoutes) {
    assert.ok(landingHtml.includes(route), "Tester landing page missing a required route");
    const response = await fetch(origin + route);
    assert.equal(response.status, 200, "Tester route unavailable: " + route);
  }
  report.testerLandingRoutes = landingRoutes;
  let executablePath = selectBrowser();
  let portableArgs = [];
  if (!executablePath && process.env.YZ_PSL02_PORTABLE_CHROMIUM === "1") {
    const portable = (await import("@sparticuz/chromium")).default;
    executablePath = await portable.executablePath();
    portableArgs = portable.args;
  }
  browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: [...portableArgs, "--disable-extensions"],
  });

  const errors = [];
  const offOrigin = [];
  async function newPage(options) {
    const page = await browser.newPage(options);
    page.on("pageerror", (error) => errors.push(String(error.message)));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || route.request().method() !== "GET") {
        offOrigin.push(`${route.request().method()} ${url.origin}${url.pathname}`);
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(origin + entry);
    await page.waitForFunction(
      () => ["V3_READY", "V3_BLOCKED"].some((status) =>
        document.querySelector("#tester-ready")?.textContent.startsWith(status)
      ),
      null,
      { timeout: 120_000 },
    );
    assert.match(await page.locator("#tester-ready").innerText(), /^V3_READY/);
    await page.evaluate(async () => {await loadCodexSurfaces();await loadCodexCandidates();}); // Explicit all-owner preload for QA only.
    const surfaceStatus=await page.evaluate(()=>({state:codexSurfaceState.state,loaded:codexSurfaceState.loaded,errors:codexSurfaceState.errors}));
    assert.equal(surfaceStatus.state,"READY");assert.deepEqual(surfaceStatus.errors,[]);
    assert.deepEqual(surfaceStatus.loaded,["bank","footpath","grass","lush","road","shoulder","village-road","water","yard"]);
    await page.waitForFunction(() => codexCandidateState.state !== "PENDING", null, { timeout: 180_000 });
    const candidateStatus = await page.evaluate(() => ({state:codexCandidateState.state,loaded:codexCandidateState.loaded,errors:codexCandidateState.errors,geometry:codexCandidateRows.map(row=>({owner:row.owner,...codexCandidateGeometry(row)}))}));
    assert.equal(candidateStatus.state,"READY");
    assert.deepEqual(candidateStatus.loaded,["ambient-bee","ambient-butterfly","ambient-dragonfly","ambient-sparrow","banana","banana-leaf-east","benchN","benchS","bougainvillea-yard","chicken-waterer","coconut-west","compost","coop","fallen-leaf-yard","farm-weed","feeder","fern-river","fertilizer-sack","flower-shrub-warung","grass-farm-edge","guava-west","hibiscus-yard","home-pot","jackfruit-east","jasmine-yard","laundry-rack","low-shrub-west","mango-south","moss-river","nursery","papaya-west","porch-bench","rambutan-north","reed-river","river-pebble","scarecrow","seed-sack","shade-west","shed-crate","shed-woodpile","small-stone-west","straw-bundle","table","taro-river","tree1","tree2","tree3","tree4","warung-bin","wheelbarrow","wildflower-north"]);
    assert.deepEqual(candidateStatus.errors,[]);
    assert.equal(await page.evaluate(()=>ambientActorPositions(0).length),4);
    assert.equal(await page.evaluate(()=>ambientActorPositions(10).every(([,x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=MW&&y<=MH)),true);
    for(const g of candidateStatus.geometry){const limit=await page.evaluate(owner=>codexCandidateRows.find(row=>row.owner===owner),g.owner);assert.ok(g.visibleWidth<=limit.maxW+.000001);assert.ok(g.visibleHeight<=limit.maxH+.000001);}
    assert.equal(await page.locator("#psl-map").count(),0);
    assert.equal(await page.locator("#game-menu-button").isVisible(),true);
    assert.equal(await page.evaluate(()=>{const world=document.getElementById("world").getBoundingClientRect(),hud=document.getElementById("psl-hud").getBoundingClientRect(),menu=document.getElementById("game-menu-button").getBoundingClientRect();return hud.bottom<=world.top+1&&menu.top>=world.bottom-1}),true);

    return page;
  }

  const desktop = await newPage({ viewport: { width: parameters.uiUx.desktopViewport[0], height: parameters.uiUx.desktopViewport[1] } });
  assert.deepEqual(
    await desktop.evaluate(() => core.audit()),
    { footprints: 36, clear: 36, overlaps: 0, plots: 48, reachablePlots: 48, targets: 13, reachable: 797 },
  );
  assert.equal(await desktop.evaluate(() => core.audit().plots), parameters.gameLogic.plots);
  assert.equal(await desktop.evaluate(() => core.audit().reachablePlots), parameters.gameLogic.reachablePlots);
  assert.equal(await desktop.evaluate(() => core.audit().targets), parameters.characterEnvironment.interactionTargets);
  assert.deepEqual(
    await desktop.evaluate(() => core.D.objects.find(([id]) => id === "nursery").slice(2, 6)),
    parameters.characterEnvironment.nurseryFootprint,
  );
  assert.deepEqual(await desktop.evaluate(() => core.D.targets.nursery), parameters.characterEnvironment.nurseryInteractionTarget);
  const footpath = await desktop.evaluate(() => core.auditFootpath());
  assert.deepEqual(footpath, { tiles: 30, conflicts: [], throughFrontages: true, joinsRoad: true, startsAtHome: true });
  assert.equal(await desktop.evaluate(() => living.plants.every(p => core.pathTiles().every(([x,y]) => Math.hypot(p.x / TILE - x - .5, p.y / TILE - y - .5) >= .8))), true);
  report.game = {
    footpath,
    coreChecks: await desktop.evaluate(() => core.selfTest()),
    plots: 48,
    reachablePlots: 48,
    reachableTiles: 797,
    newNpcs: 0,
  };

  const tilePosition = (page, x, y) =>
    page.evaluate(([tileX, tileY]) => {
      const bounds = world.getBoundingClientRect();
      const x = ((tileX + 0.5) * TILE - camera.x) / camera.w * bounds.width;
      const y = ((tileY + 0.5) * TILE - camera.y) / camera.h * bounds.height;
      return { x, y, width: bounds.width, height: bounds.height };
    }, [x, y]);
  const isVisibleTile = ({x, y, width, height}) => x >= 0 && x < width && y >= 0 && y < height;
  const waitForCamera = page => page.waitForFunction(() => {
    const [x, y] = center();
    return !queue.length && !pending && Math.abs(pos.x - s.x) < 0.01 && Math.abs(pos.y - s.y) < 0.01 &&
      Math.abs(camera.x - clamp(x - camera.w / 2, 0, MW - camera.w)) < 0.1 &&
      Math.abs(camera.y - clamp(y - camera.h / 2, 0, MH - camera.h)) < 0.1;
  }, null, {timeout: 5000});
  const clickTile = async (page, x, y) => {
    await waitForCamera(page);
    let position = await tilePosition(page, x, y);
    if (!isVisibleTile(position)) {
      // Navigate with real input when the previous action moved the camera away.
      const path = await page.evaluate(([x, y]) => {
        const approaches = Object.values(core.dirs).map(([dx, dy]) => [x - dx, y - dy]);
        return core.route(s, approaches.filter(([tx, ty]) => !core.blocked(tx, ty)));
      }, [x, y]);
      assert.ok(path?.length, `No keyboard approach to tile ${x},${y}`);
      const keys = {front: "ArrowDown", back: "ArrowUp", left: "ArrowLeft", right: "ArrowRight"};
      await page.locator("#world").focus();
      for (const step of path) {
        const start = await page.evaluate(() => ({x: s.x, y: s.y}));
        await page.keyboard.press(keys[step]);
        await page.waitForFunction(({x, y}) => s.x !== x || s.y !== y, start, {timeout: 5000});
        await waitForCamera(page);
        position = await tilePosition(page, x, y);
        if (isVisibleTile(position)) break;
      }
    }
    assert.ok(isVisibleTile(position), `Tile ${x},${y} is outside the camera`);
    await page.locator("#world").click({position: {x: position.x, y: position.y}});
  };
  const waitForCrop = async (page, stage, day, harvest) => {
    await page.waitForFunction(({ stage, day, harvest }) =>
      s.day === day &&
      s.plots["9,8"]?.stage === stage &&
      (harvest === undefined || s.harvest === harvest),
    { stage, day, harvest }, { timeout: 20_000 }).catch(error => { throw new Error(`Expected crop stage ${stage} on day ${day}`, {cause: error}); });
  };

  const shedTile = await desktop.evaluate(() => {
    const [,,x,y] = core.D.objects.find(([id]) => id === "shed");
    return [x,y];
  });
  const openShed = async () => {
    await clickTile(desktop, ...shedTile);
    await expect(desktop.locator("#warehouse")).toBeVisible({timeout:15000});
  };
  await openShed();
  await desktop.getByRole("button", {name:"Simpan Cangkul", exact:true}).click();
  await desktop.locator("#warehouse-save").click();
  await expect(desktop.locator("#warehouse-feedback")).toHaveText("Isi tas dan rak disimpan di browser ini.");
  await desktop.reload();
  await expect(desktop.locator("#tester-ready")).toHaveText(/^V3_READY/, {timeout:120000});
  await expect(desktop.locator('[data-tool="hoe"]')).toBeDisabled();
  await openShed();
  await desktop.getByRole("button", {name:"Ambil Cangkul", exact:true}).click();
  await desktop.locator("#warehouse-exit").click();
  await desktop.locator('[data-tool="hoe"]').click();
  await clickTile(desktop, 9, 8); // hoe adjacent plot
  await desktop.waitForFunction(() => s.plots["9,8"]?.stage === -1);
  await clickTile(desktop, 9, 8); // plant
  await desktop.waitForFunction(() => s.plots["9,8"]?.stage === 0 && s.seeds === 11);
  await desktop.locator('[data-tool="water"]').click();
  assert.equal(await desktop.evaluate(()=>document.activeElement===world),true,"tool selection returns keyboard focus to the playfield");
  const keyStep=await desktop.evaluate(()=>Object.entries(core.dirs).find(([,d])=>!core.blocked(s.x+d[0],s.y+d[1]))[0]);
  const keyStart=await desktop.evaluate(()=>({x:s.x,y:s.y}));
  await desktop.keyboard.press({front:"ArrowDown",back:"ArrowUp",left:"ArrowLeft",right:"ArrowRight"}[keyStep]);
  await desktop.waitForFunction(({x,y})=>s.x!==x||s.y!==y,keyStart,{timeout:5000});
  await desktop.locator("#game-menu-button").click();
  assert.equal(await desktop.locator("#game-menu").evaluate(d=>d.open),true);
  await desktop.locator("#resume-game").click();
  assert.equal(await desktop.evaluate(()=>document.activeElement===world),true);
  for (const [day, stage] of [[2, 1], [3, 2], [4, 3]]) {
    await clickTile(desktop, 9, 8); // water current growth stage
    await desktop.waitForFunction(() => s.plots["9,8"]?.wet === true);
    await clickTile(desktop, ...parameters.gameLogic.restTargetTile); // rest at the existing home entrance
    await waitForCrop(desktop, stage, day);
  }
  assert.match(await desktop.locator("#interaction").innerText(), /beristirahat di rumah/i);
  await desktop.screenshot({ path: resolve(evidenceDir, "desktop-ripe-crop.png"), fullPage: true });
  await clickTile(desktop, 9, 8); // harvest
  await desktop.waitForFunction(() => s.harvest === 1 && s.plots["9,8"]?.stage === 1);
  assert.deepEqual(await desktop.evaluate(()=>s.canonicalPlots.map(p=>[p.x,p.y,p.stage,p.harvests])),[[10,8,1,1]]);
  const objectTile = id => desktop.evaluate(id => {
    const [,,x,y] = core.D.objects.find(([owner]) => owner === id);
    return [x,y];
  }, id);
  await clickTile(desktop, ...await objectTile("feeder"));
  await expect.poll(() => desktop.evaluate(() => [s.poultry.feed, s.poultry.fedDay, s.day]), {message:"Feeding consumes one portion on day four"}).toEqual([2,4,4]);
  await expect(desktop.locator("#psl-feed")).toHaveText("2");
  await clickTile(desktop, ...parameters.gameLogic.restTargetTile);
  await expect.poll(() => desktop.evaluate(() => [s.day, s.poultry.nest]), {message:"The nest contains one egg on day five"}).toEqual([5,1]);
  await clickTile(desktop, ...await objectTile("coop"));
  await expect.poll(() => desktop.evaluate(() => [s.poultry.eggs, s.poultry.nest]), {message:"Collecting transfers the egg to the bag"}).toEqual([1,0]);
  await expect(desktop.locator("#psl-eggs")).toHaveText("1");
  await openShed();
  await desktop.getByRole("button", {name:"Simpan Cangkul", exact:true}).click();
  await desktop.locator("#warehouse-exit").click();
  await expect(desktop.locator('[data-tool="hoe"]')).toBeDisabled();
  report.desktop = {status:"PASS", loop:"hoe → plant → water → rest ×3 → ripe → harvest", harvest:1, warehouse:{status:"PASS", inventoryReload:true}, coop:{status:"PASS", feed:2, eggs:1}};
  await desktop.close();

  const mobile = await newPage({
    viewport: { width: parameters.uiUx.mobileViewport[0], height: parameters.uiUx.mobileViewport[1] },
    hasTouch: true,
    isMobile: true,
  });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await mobile.locator("#stick").isVisible(), true);
  assert.equal(await mobile.locator("#action-button").isVisible(), true);
  const start = await mobile.evaluate(() => ({ x: s.x, y: s.y }));
  const stick = await mobile.locator("#stick").boundingBox();
  assert.ok(stick);
  const cx = stick.x + stick.width / 2;
  const cy = stick.y + stick.height / 2;
  const touch=await mobile.context().newCDPSession(mobile);
  await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:cx,y:cy,id:1}]});
  try{
    await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:cx+stick.width*.42,y:cy,id:1}]});
    await mobile.waitForFunction(({x,y})=>s.x!==x||s.y!==y,start,{timeout:5000});
  }finally{
    await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await touch.detach();
  }
  await mobile.waitForFunction(({ x, y }) => s.x !== x || s.y !== y, start, { timeout: 5_000 });
  await mobile.screenshot({ path: resolve(evidenceDir, "mobile-390x844.png"), fullPage: true });
  await mobile.locator("#game-menu-button").tap();
  await expect(mobile.locator("#game-menu")).toHaveJSProperty("open", true);
  await mobile.locator("#resume-game").tap();
  await expect(mobile.locator("#game-menu")).toHaveJSProperty("open", false);
  report.mobile = { status: "PASS", viewport: "390x844", joystick: "movement event observed", overflow: false };
  report.npcActors = await mobile.locator("[data-npc], .npc-actor, .npc-sprite").count();
  await mobile.close();
  const landscape=await newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  assert.equal(await landscape.evaluate(()=>{const w=document.getElementById("world").getBoundingClientRect(),c=document.getElementById("mobile-controls").getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth&&w.height>=120&&c.top>=w.bottom-1&&c.bottom<=innerHeight+1}),true,"landscape keeps controls outside the playfield");
  await landscape.screenshot({path:resolve(evidenceDir,"mobile-844x390.png"),fullPage:true});
  report.landscape={status:"PASS",viewport:"844x390"};
  await landscape.close();
  assert.equal(report.npcActors, 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(offOrigin, []);
  report.consoleErrors = errors.length;
  report.externalRequests = offOrigin.length;
  report.status = "PASS";
} catch (error) {
  report.error = String(error?.message || error);
  console.error("PSL02_EVALUATION=FAIL | " + report.error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server.listening) await new Promise((resolveClose) => server.close(resolveClose));
  report.completedAt = new Date().toISOString();
  const reportPath = resolve(evidenceDir, "psl02-evaluation.json");
  mkdirSync(dirname(reportPath), { recursive: true });
  await import("node:fs/promises").then(({ writeFile }) =>
    writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { flag: "w" })
  );
  console.log(`PSL02_EVALUATION=${report.status} | CORE=${report.game?.coreChecks ?? 0} | DESKTOP=${report.desktop?.status ?? "NOT_RUN"} | MOBILE=${report.mobile?.status ?? "NOT_RUN"} | NPC=${report.npcActors} | EXTERNAL=${report.externalRequests}`);
}
