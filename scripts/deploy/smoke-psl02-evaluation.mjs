// Local QA for the isolated, no-NPC PSL-02 evaluation candidate.
// Serves only the checked-in static lab, blocks off-origin requests and never deploys.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { resolve, extname, relative, sep, dirname } from "node:path";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";

const root = resolve(process.env.YZ_PSL02_TESTER_ROOT || "experiments/pasirluyu-hd-vertical-slice/tester-lab");
const parameters = JSON.parse(readFileSync("docs/game-dev/PSL02_EVALUATION_PARAMETERS_20261207.json", "utf8"));
const entry = "/lab/psl02/";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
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
  collision: null,
  desktop: null,
  mobile: null,
};
let browser;
let phase = "initialization";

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
  const launchBrowser = () => chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: [...portableArgs, "--disable-extensions"],
  });
  // Portable Chromium runs in one process: don't reuse it after closing a device context.
  const openDeviceBrowser = async () => {
    if (browser) await browser.close();
    browser = await launchBrowser();
  };

  const errors = [];
  const offOrigin = [];
  async function newPage(options) {
    const page = await browser.newPage(options);
    let observedHeldAsset = false;
    const exerciseColdBoot = !options.hasTouch;
    const startup = { pageErrors: [], failed: [], inFlight: new Set(), completedByGroup: {} };
    const assetGroup = (request) => new URL(request.url()).pathname.match(/^\/lab\/psl02\/assets\/([^/]+)\//)?.[1] || "page";
    page.on("pageerror", (error) => {
      const message = String(error.message);
      errors.push(message);
      if (startup.pageErrors.length < 10) startup.pageErrors.push(message);
    });
    page.on("request", (request) => startup.inFlight.add(request));
    page.on("requestfinished", (request) => {
      startup.inFlight.delete(request);
      const group = assetGroup(request);
      startup.completedByGroup[group] = (startup.completedByGroup[group] || 0) + 1;
    });
    page.on("requestfailed", (request) => {
      startup.inFlight.delete(request);
      if (startup.failed.length < 10) startup.failed.push(new URL(request.url()).pathname + ": " + request.failure()?.errorText);
    });
    page.on("response", (response) => {
      if (response.status() >= 400 && startup.failed.length < 10) startup.failed.push(new URL(response.url()).pathname + ": " + response.status());
    });
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || route.request().method() !== "GET") {
        offOrigin.push(`${route.request().method()} ${url.origin}${url.pathname}`);
        return route.abort();
      }
      if (exerciseColdBoot && url.pathname.endsWith("/ANI-04-house-sparrow.png") && !observedHeldAsset) {
        // Hold one late scene asset while the page is covered. No asset is stubbed.
        await new Promise(resolve => setTimeout(resolve, 650));
        observedHeldAsset = await page.evaluate(() =>
          document.getElementById("world")?.hidden === true &&
          document.getElementById("boot-splash")?.hidden === false);
      }
      return route.continue();
    });
    // Runtime startup is measured by the explicit V3_READY signal below. Do not
    // make navigation wait for every large candidate image's load event first.
    await page.goto(origin + entry, { waitUntil: "domcontentloaded", timeout: 120_000 });
    try {
      // Asset loading is asynchronous I/O: don't rely on render frames to observe startup.
      await page.waitForFunction(
        () => /^(V3_READY|V3_BLOCKED)/.test(document.querySelector("#tester-ready")?.textContent ?? ""),
        null,
        { timeout: 120_000, polling: 250 },
      );
    } catch (error) {
      console.error("PSL02_STARTUP_DIAGNOSTIC=" + JSON.stringify({
        phase: await page.locator("#tester-ready").textContent({timeout: 2000}).catch(() => "status unavailable"),
        completedByGroup: startup.completedByGroup,
        pending: [...startup.inFlight].slice(0, 12).map(request => new URL(request.url()).pathname),
        failed: startup.failed,
        pageErrors: startup.pageErrors,
      }));
      throw error;
    }
    assert.match(await page.locator("#tester-ready").textContent(), /^V3_READY/);
    const firstScene = await page.evaluate(() => ({
      props: codexCandidateState.loaded.length, surfaces: codexSurfaceState.loaded.length,
      splashHidden: document.getElementById("boot-splash").hidden,
      worldVisible: !world.hidden, firstFrame: last > 0,
    }));
     assert.deepEqual(firstScene,{props:54,surfaces:9,splashHidden:true,worldVisible:true,firstFrame:true},
      "reveal waits for an entire rendered area");
    if(exerciseColdBoot) assert.equal(observedHeldAsset,true,"splash covers the world with an area asset pending");
    await page.evaluate(async () => {await loadCodexSurfaces();await loadCodexCandidates();}); // Explicit all-owner preload for QA only.
    const surfaceStatus=await page.evaluate(()=>({state:codexSurfaceState.state,loaded:codexSurfaceState.loaded,errors:codexSurfaceState.errors}));
    assert.equal(surfaceStatus.state,"READY");assert.deepEqual(surfaceStatus.errors,[]);
    assert.deepEqual(surfaceStatus.loaded,["bank","footpath","grass","lush","road","shoulder","village-road","water","yard"]);
    await page.waitForFunction(() => codexCandidateState.state !== "PENDING", null, { timeout: 180_000 });
    const candidateStatus = await page.evaluate(() => ({state:codexCandidateState.state,loaded:codexCandidateState.loaded,errors:codexCandidateState.errors,geometry:codexCandidateRows.map(row=>({owner:row.owner,...codexCandidateGeometry(row)}))}));
    assert.equal(candidateStatus.state,"READY");
    assert.deepEqual(candidateStatus.loaded,["ambient-bee","ambient-butterfly","ambient-dragonfly","ambient-sparrow","banana","banana-leaf-east","benchN","benchS","bougainvillea-yard","chicken-waterer","coconut-west","compost","coop","fallen-leaf-yard","farm-weed","feeder","fern-river","fertilizer-sack","flower-shrub-warung","grass-farm-edge","guava-west","hibiscus-yard","home-pot","jackfruit-east","jasmine-yard","laundry-rack","low-shrub-west","mango-south","moss-river","nursery","papaya-west","plot-rim","porch-bench","rambutan-north","reed-river","river-pebble","scarecrow","seed-sack","shade-west","shed-crate","shed-woodpile","small-stone-west","straw-bundle","table","taro-river","tree1","tree2","tree3","tree4","warung-bin","wheelbarrow","wildflower-north","yard-fence","yard-fence-west"]);
    assert.deepEqual(candidateStatus.errors,[]);
    const fenceCalibration=await page.evaluate(()=>{const n=codexCandidateGeometry(codexCandidateRows.find(r=>r.owner==="yard-fence")),w=codexCandidateGeometry(codexCandidateRows.find(r=>r.owner==="yard-fence-west"));return {tilePx:TILE,playerReferencePx:BODY,renderedPlayerHeightPx:BODY/2,north:{visibleWidthPx:n.visibleWidth,visibleHeightPx:n.visibleHeight,playerHeightRatio:n.visibleHeight/(BODY/2)},west:{visibleWidthPx:w.visibleWidth,visibleHeightPx:w.visibleHeight,playerHeightRatio:w.visibleWidth/(BODY/2)}}});
    assert.ok(fenceCalibration.north.visibleWidthPx>=39&&fenceCalibration.north.visibleWidthPx<=40);assert.ok(fenceCalibration.north.visibleHeightPx>=10&&fenceCalibration.north.visibleHeightPx<=10.5);assert.ok(fenceCalibration.west.visibleWidthPx>=12&&fenceCalibration.west.visibleWidthPx<=13);assert.ok(fenceCalibration.west.visibleHeightPx>=59&&fenceCalibration.west.visibleHeightPx<=60);
    assert.ok(fenceCalibration.north.playerHeightRatio<0.5&&fenceCalibration.west.playerHeightRatio<0.5);report.fenceCalibration={status:"PASS",cameraContract:"25-degree front elevation; no left/right yaw; visual angle still requires human review",...fenceCalibration};
    assert.equal(await page.evaluate(()=>ambientActorPositions(0).length),4);
    assert.equal(await page.evaluate(()=>ambientActorPositions(10).every(([,x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=MW&&y<=MH)),true);
    for(const g of candidateStatus.geometry){const limit=await page.evaluate(owner=>codexCandidateRows.find(row=>row.owner===owner),g.owner);assert.ok(g.visibleWidth<=limit.maxW+.000001);assert.ok(g.visibleHeight<=limit.maxH+.000001);}
    assert.equal(await page.locator("#psl-map").count(),0);
    assert.equal(await page.locator("#game-menu-button").isVisible(),true);
    assert.equal(await page.evaluate(()=>{const world=document.getElementById("world").getBoundingClientRect(),hud=document.getElementById("psl-hud").getBoundingClientRect(),menu=document.getElementById("game-menu-button").getBoundingClientRect();return hud.bottom<=world.top+1&&menu.top>=world.bottom-1}),true);

    // Run the same world-space checks with the real sprites loaded on each device.
    const route = await page.evaluate(() => {
      const stops = core.footpath.map(point => feet(...point));
      const walkableFootpath = core.pathTiles().every(point => groundAt(...feet(...point))) &&
        stops.every((point, index) => index === 0 || segmentClear(stops[index - 1], point));
      const deckY = core.D.deck[0][1] * MH;
      const bridgeStart = core.D.deck[0][0] * MW - 24;
      const bridgeEnd = core.D.deck[3][0] * MW - 28;
      const bridgeContinuous = segmentClear([bridgeStart, deckY], [bridgeEnd, deckY]);
      const bankY = 340;
      const riverCenter = closestBoundary(MW / 2, bankY, riverBoundary).pointX;
      let bank = null;
      for (let x = riverCenter - 90; x < riverCenter; x += .25) {
        const edge = closestBoundary(x, bankY, riverBoundary);
        const clearance = edge.distance - edge.segment.radius;
        if (clearance >= FOOT_RADIUS && clearance <= FOOT_RADIUS + .5 && groundAt(x, bankY)) {
          bank = [x, bankY];
          break;
        }
      }
      const westApproach = bank !== null && segmentClear([bank[0] - 14, bankY], bank);
      let slide = bank, keptFeetDry = bank !== null;
      if (bank) for (let step = 0; step < 30; step++) {
        slide = slideStep(...slide, .65, -.60);
        keptFeetDry &&= groundAt(...slide);
      }
      const shoreSlide = keptFeetDry && bank[1] - slide[1] > 10;
      const waterStopsMovement = !groundAt(riverCenter, bankY) &&
        bank !== null && !segmentClear(bank, [riverCenter, bankY]);
      return {walkableFootpath, bridgeContinuous, westApproach, shoreSlide, waterStopsMovement};
    });
    assert.deepEqual(route, {
      walkableFootpath: true, bridgeContinuous: true, westApproach: true,
      shoreSlide: true, waterStopsMovement: true,
    }, "house–shed–bank–bridge respects loaded world geometry");
    const collision = await page.evaluate(() => {
      const maxChord = segments => Math.max(...segments.map(segment => Math.hypot(segment.dx, segment.dy)));
      const tree = core.D.objects.find(object => object[0] === "tree2");
      const sprite = tree && objectSprite(tree);
      let alphaOpaqueHit = false, alphaTransparentPassThrough = false;
      let alphaOpaqueFootBlocked = false, alphaTransparentFootWalkable = false;
      if (sprite) {
        const mask = alphaMask(sprite.image, sprite.width, sprite.height);
        const threshold = Math.min(ALPHA_HIT, sprite.threshold ?? ALPHA_HIT);
        const pointForPixel = (x, y) => [sprite.left + (x + 0.5) / mask.scaleX, sprite.top + (y + 0.5) / mask.scaleY];
        let opaque = null, transparent = null;
        for (let y = 0; y < mask.height && (!opaque || !transparent); y++) {
          for (let x = 0; x < mask.width && (!opaque || !transparent); x++) {
            const alpha = mask.alpha[y * mask.width + x];
            if (!opaque && alpha >= threshold) opaque = pointForPixel(x, y);
            if (!transparent && alpha < threshold) transparent = pointForPixel(x, y);
          }
        }
        if (opaque) alphaOpaqueHit = objectAt(Math.floor(opaque[0] / TILE), Math.floor(opaque[1] / TILE), opaque) === tree;
        if (transparent) alphaTransparentPassThrough = objectAt(Math.floor(transparent[0] / TILE), Math.floor(transparent[1] / TILE), transparent) === null;

        const kind = tree[6], visibleBottom = sprite.top + sprite.pivotY;
        const depth = Math.min(kind === "tree" ? 9 : 7, Math.max(kind === "tree" ? 4 : 2.5, sprite.visibleHeight * (kind === "tree" ? 0.22 : 0.3)));
        let opaqueFoot = null, transparentFoot = null;
        for (let y = visibleBottom - depth; y <= visibleBottom + 1 && (!opaqueFoot || !transparentFoot); y += 0.6) {
          for (let x = sprite.left + 0.5; x < sprite.left + sprite.width - 0.5 && (!opaqueFoot || !transparentFoot); x += 0.6) {
            const blocked = spriteFootBlocked(sprite, x, y, kind);
            if (!opaqueFoot && blocked) opaqueFoot = [x, y];
            if (!transparentFoot && !blocked && !spriteContains(sprite, x, y, threshold)) transparentFoot = [x, y];
          }
        }
        if (opaqueFoot) alphaOpaqueFootBlocked = !groundAt(opaqueFoot[0], opaqueFoot[1]);
        if (transparentFoot) alphaTransparentFootWalkable = groundAt(transparentFoot[0], transparentFoot[1]);
      }
      return {
        riverSegments: riverBoundary.length,
        deckSegments: deckBoundary.length,
        maxRiverChord: maxChord(riverBoundary),
        maxDeckChord: maxChord(deckBoundary),
        alphaOpaqueHit,
        alphaTransparentPassThrough,
        alphaOpaqueFootBlocked,
        alphaTransparentFootWalkable,
      };
    });
    assert.ok(collision.riverSegments > 256 && collision.maxRiverChord <= 0.75, "river curve uses sub-pixel world-space collision segments");
    assert.ok(collision.deckSegments > 128 && collision.maxDeckChord <= 0.75, "bridge collision follows its authored line at sub-pixel precision");
    for (const key of ["alphaOpaqueHit", "alphaTransparentPassThrough", "alphaOpaqueFootBlocked", "alphaTransparentFootWalkable"]) {
      assert.equal(collision[key], true, "PNG silhouette regression: " + key);
    }
    report.collision = { ...collision, ...route };
    const roadVisualRules = await page.evaluate(() => {
      const junctionX = core.D.roads[2].c[3][0] * MW;
      ctx.save();
      try {
        ctx.setTransform(1,0,0,1,0,0);
        return {
          asphaltKeepsJunction: !ctx.isPointInPath(villageRoadClip, junctionX, mainRoadY),
          bothApproachesPainted: [-1,1].every(side =>
            ctx.isPointInPath(villageRoadClip, junctionX, mainRoadY+side*(mainRoadHalfWidth+2))),
          laneNarrower: roadArtWidths[2]*MW < roadArtWidths[0]*MH,
          extraTrailRemoved: typeof paintConnectedFootpath === "undefined",
          papayaTallerThanA01: codexCandidateImages.get("papaya-west").geometry.visibleHeight >= BODY,
        };
      } finally { ctx.restore(); }
    });
    assert.deepEqual(roadVisualRules, {
      asphaltKeepsJunction:true, bothApproachesPainted:true, laneNarrower:true,
      extraTrailRemoved:true, papayaTallerThanA01:true,
    }, "road hierarchy, front yard and papaya scale visual preflight");
    return page;
  }

  await openDeviceBrowser();
  const desktop = await newPage({ viewport: { width: parameters.uiUx.desktopViewport[0], height: parameters.uiUx.desktopViewport[1] } });
  phase = "desktop soil and geometry verification";
  const soilCheck = await desktop.evaluate(() => {
    const rows = [{ stage: -1 }, { stage: -1, wet: true }];
    const textures = ["dry","tilled","wet"].map(flatSoil);
    const opaque = textures.every(layer => {
      const rgba=layer.getContext("2d").getImageData(0,0,layer.width,layer.height).data;
      return rgba.every((value,index)=>index%4!==3||value===255);
    });
    const keys = Object.keys(s.plots);
    let tiles = 0, draws = 0, bedRims = 0, mismatches = 0, expected;
    const rim = codexCandidateImages.get("plot-rim");
    const drawImage = ctx.drawImage;
    ctx.drawImage = (image, x, y, w, h) => {
      if (image === rim?.image) { bedRims++; const g=rim.geometry; if(x!==tx*TILE-g.pivotX||y!==ty*TILE+TILE-g.pivotY||w!==g.width||h!==g.height)mismatches++; return; }
      draws++;
      if (!expected || image !== expected || x !== tx*TILE || y !== ty*TILE || w !== TILE || h !== TILE) mismatches++;
    };
    let tx, ty;
    try {
      for (const [a,b,w,h] of core.D.farms) for (let y=b;y<b+h;y++) for (let x=a;x<a+w;x++) {
        tx=x; ty=y; tiles++;
        paintPlot(x,y,undefined); // Plain cells use the continuous underlayer, not a sprite stamp.
        rows.forEach((plot,i) => { expected=textures[i+1]; paintPlot(x,y,plot); });
      }
    } finally { ctx.drawImage = drawImage; }
    return { tiles, draws, bedRims, mismatches, opaque, textures: new Set(textures).size, savedPlotsUntouched: keys.join() === Object.keys(s.plots).join() };
  });
  assert.deepEqual(soilCheck, { tiles: 48, draws: 96, bedRims:144, mismatches: 0, opaque: true, textures: 3, savedPlotsUntouched: true }, "plain soil is continuous with shared tilled and wet overrides plus one art rim per plot");
  report.soil = soilCheck;
  const irrigationCheck=await desktop.evaluate(()=>{
    const current=s, sides=[];
    const oldStroke=ctx.stroke;
    const source=[faucetTile[2],faucetTile[3]-1];
    const seed=sharedProjection.toLegacy({x:2,y:8});
    const before=core.withFarm({...core.initial(),x:source[0],y:source[1],dir:"front"},[{...seed,stage:0,watered:false}]);
    const opened=core.action(before,"irrigation"),closed=core.action(opened,"irrigation");
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    let squarePlots,channelOutside,cropImages,plotHits;
    try{
      const [[left,top,w,h]]=core.D.farms;
      const all=sharedProjection.tiles("hd");
      squarePlots=core.D.farms.length===1&&w===8&&h===6&&all.length===w*h&&all.every(({x,y},i)=>
        x===left+i%w&&y===top+Math.floor(i/w)&&[[.01,.01],[.99,.01],[.01,.99],[.99,.99]].every(([dx,dy])=>
        ctx.isPointInPath(gardenBed,(x+dx)*TILE,(y+dy)*TILE)&&ctx.isPointInPath(gardenGrid,(x+dx*.94+.03)*TILE,(y+dy*.94+.03)*TILE)));
      cropImages=all.every(({x,y})=>[0,1,2,3].every(stage=>proceduralImages.has(cropImageKey(x,y,stage))));
      plotHits=all.every(({x,y})=>[[.05,.05],[.95,.05],[.05,.95],[.95,.95]]
        .every(([dx,dy])=>context(x,y,[(x+dx)*TILE,(y+dy)*TILE])==="farm"));
      channelOutside=irrigationBranches.every(branch=>branch.slice(1).every(([x,y],i)=>{
        const [x0,y0]=branch[i];
        return Array.from({length:33},(_,k)=>k/32).every(t=>[[-3,0],[3,0],[0,-3],[0,3]].every(([dx,dy])=>
          !ctx.isPointInPath(gardenBed,x0+(x-x0)*t+dx,y0+(y-y0)*t+dy)));
      }));
      ctx.stroke=()=>sides.push(ctx.strokeStyle);
      s=opened;paintGardenIrrigation();
      s=closed;paintGardenIrrigation();
    }finally{s=current;ctx.stroke=oldStroke;ctx.restore();}
    return {squarePlots,cropImages,plotHits,channelOutside,open:opened.irrigation,closed:!closed.irrigation,
      wet:opened.plots["2,8"].wet,keptMoist:closed.plots["2,8"].wet,
      openStroke:sides.includes("#538d86")&&sides.includes("#b4ded0"),
      dryStroke:sides.includes("#a28861")};
  });
  assert.deepEqual(irrigationCheck,{squarePlots:true,cropImages:true,plotHits:true,channelOutside:true,open:true,closed:true,wet:true,
    keptMoist:true,openStroke:true,dryStroke:true},"one visual bed and a working dry/wet channel outside planting cells");
  report.irrigation=irrigationCheck;
  phase="river intake, paired fixture states and buried supply";
  const irrigationNetwork=await desktop.evaluate(()=>{
    const bank=(x,y)=>closestBoundary(x,y,riverBoundary);
    const wetPoint=bank(...riverIntake),landPoint=bank(...bankRiser);
    const assets=Array.from(irrigationArt.keys()).sort();
    const open=irrigationSprite("open",...tapPipeEnd,tapSockets.open,tapK);
    const closed=irrigationSprite("closed",...tapPipeEnd,tapSockets.closed,tapK);
    const within=(p)=>ctx.isPointInPath(gardenBed,...p);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    try {
      return {assets,sourceInRiver:wetPoint.distance<wetPoint.segment.radius,
        riserOnBank:landPoint.distance>landPoint.segment.radius,
        fixtureStatesAligned:!!open&&!!closed&&open.left===closed.left&&open.top+open.pivotY===closed.top+closed.pivotY,
        chainContinuous:buriedSupply[0]===bankRiser&&buriedSupply.at(-1)===tankInlet&&
          valveSupply[0]===tankOutlet&&valveSupply.at(-1)===tapPipeEnd&&irrigationBranches[0][0]===irrigationSource,
        allOutsideBed:[riverIntake,bankRiser,...buriedSupply,...valveSupply,...irrigationBranches.flat()].every(p=>!within(p))};
    }finally{ctx.restore()}
  });
  assert.deepEqual(irrigationNetwork,{assets:["closed","elbow","open","ribbon","ripple","stand","tank"],
    sourceInRiver:true,riserOnBank:true,fixtureStatesAligned:true,chainContinuous:true,allOutsideBed:true});
  report.irrigationNetwork=irrigationNetwork;
  phase="river movement, reduced motion and geometry";
  const dynamicRiver=await desktop.evaluate(()=>{
    const samples=riverParticles.length;
    const direction=riverParticles.every(p=>{
      const a=riverFlowSample(p,1),b=riverFlowSample(p,2);return b.y>a.y||a.y>MH-14&&b.y<14;
    });
    const positions=riverParticles.flatMap(p=>[0,4,14,35,51].map(t=>riverFlowSample(p,t)));
    const withinWater=positions.every(p=>{
      const g=closestBoundary(p.x,p.y,riverBoundary);return g.distance<g.segment.radius;
    });
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    const clipped=positions.every(({x,y})=>ctx.isPointInPath(riverSurfaceClip,x,y));
    ctx.restore();
    return {samples,direction,withinWater,clipped,
      bankUntouched:!groundAt(...riverIntake)&&groundAt(...bankRiser),
      foamNearRock:reviewScenery.some(([id,x,y])=>id==="river-rock"&&riverWakeAnchor(x*TILE,y*TILE)!==null)};
  });
  assert.deepEqual(dynamicRiver,{samples:56,direction:true,withinWater:true,clipped:true,bankUntouched:true,foamNearRock:true});
  await desktop.emulateMedia({reducedMotion:"reduce"});
  await desktop.waitForFunction(()=>lowMotion.matches,null,{timeout:5000});
  const frozenTime=await desktop.evaluate(()=>ambientTime);
  await desktop.waitForTimeout(160);
  assert.equal(await desktop.evaluate(()=>ambientTime),frozenTime,"reduced motion freezes the river animation");
  await desktop.emulateMedia({reducedMotion:"no-preference"});
  report.dynamicRiver={...dynamicRiver,reducedMotion:true};

  phase="west embankment, road clearance and visual evidence";
  async function auditWestBank(page, label) {
    const result=await page.evaluate(()=>{
      const samples=[145,151,160,198,214,237,244,258,273,292,301,320,330,358,374];
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      const visibleFaceMatchesCollision=samples.every(y=>{
        const x=westBankX(y);
        return ctx.isPointInPath(westBankFace,x-1,y)&&!groundAt(x-1,y)&&
          !ctx.isPointInPath(westBankFace,x+2,y)&&groundAt(x+2,y);
      });
      ctx.restore();
      const roadY=core.D.roads[0].c[0][1]*MH;
      const roadStaysOpen=westBankEnd<roadY-mainRoadHalfWidth&&
        segmentClear([TILE+FOOT_RADIUS+.2,roadY],[TILE*5,roadY]);
      const decorCanOverhang=westBankPlanting.some(([id,y])=>{
        const sp=spriteDescriptor(id,westBankX(y)-3.5,y);
        for(let sy=y-14;sy<y-2;sy++)for(let sx=Math.ceil(westBankX(sy)+2);sx<28;sx++){
          if(spriteContains(sp,sx,sy)&&groundAt(sx,sy))return true;
        }
        return false;
      });
      const x=westBankX(237)+4;
      const stop=slideStep(x,237,-8,0);
      const doesNotCross=stop[0]>=westBankX(stop[1])+FOOT_RADIUS&&groundAt(...stop);
      return {samples:samples.length,visibleFaceMatchesCollision,roadStaysOpen,decorCanOverhang,doesNotCross};
    });
    assert.deepEqual(result,{samples:15,visibleFaceMatchesCollision:true,roadStaysOpen:true,
      decorCanOverhang:true,doesNotCross:true},label);
    const previous=await page.evaluate(()=>{
      const previous={...pos};release();pos={x:2,y:11};follow(true);return previous;
    });
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.screenshot({path:resolve(evidenceDir,`west-embankment-${label}.png`),fullPage:true});
    await page.evaluate(previous=>{pos=previous;follow(true)},previous);
    return result;
  }
  report.westBoundary={desktop:await auditWestBank(desktop,"desktop")};

  phase="garden west lane, irrigation margin and coop utility placement";
  const placement = await desktop.evaluate(()=>{
    const get=id=>core.D.objects.find(row=>row[0]===id);
    const borderZones=sceneryZones.filter(zone=>zone.id.endsWith("-vegetation-border")||zone.id==="north-forest-border");
    const borderAnchors=borderZones.flatMap(zone=>zone.placements),north=borderZones.find(zone=>zone.id==="north-forest-border").placements;
    const east=borderZones.find(zone=>zone.id==="east-vegetation-border").placements;
    const overhang=east.filter(([,x])=>x>=core.W),fence=sceneryZones.find(zone=>zone.id==="house-garden-fence").placements;
    const northFence=fence.filter(([id,,y])=>id==="yard-fence"&&y===8);
    const westFence=fence.filter(([id,x,y])=>id==="yard-fence-west"&&x===1.4&&(y===11||y===14));
    const canopy=north.filter(([,x,y])=>y===2.35),understory=north.filter(([,x,y])=>y===3.35);
    const borderOwners=new Set(["tree1","shade-west","fern-river","low-shrub-west","taro-river","reed-river","jasmine-yard","grass-farm-edge","hibiscus-yard","flower-shrub-warung","farm-weed","banana-leaf-east","bougainvillea-yard"]);
    const forestBorder={northCanopyTrees:canopy.length,northUnderstory:understory.length,
      westBankPlants:westBankPlanting.length,
      eastPlants:east.length-overhang.length,eastOverhangs:overhang.length,
      canopySpansWorld:Math.min(...canopy.map(([,x])=>x))<3.1&&Math.max(...canopy.map(([,x])=>x))>47,
      partlyOffMap:overhang.every(([id,x])=>id==="shade-west"&&x>core.W&&x-core.W<.5),
      vegetationOnly:borderAnchors.every(([id])=>borderOwners.has(id)),
      gardenFence:{northSegments:northFence.length,westRuns:westFence.length,otherSides:fence.length-northFence.length-westFence.length,
        northRunsAcrossBeds:northFence.length===4,westRunsBesideBeds:westFence.length===2,westUsesOwnOrientation:westFence.length===2}};
    // Probe the exact continuous west lane alongside the former scarecrow.
    const westLane=segmentClear([1.5*TILE,10.5*TILE+FOOT_OFFSET],[1.5*TILE,14.75*TILE+FOOT_OFFSET]);
    const scarecrow=get("scarecrow"),waterer=get("chicken-waterer"),coop=get("coop");
    const outsidePlanting=core.D.objects.every(row=>core.D.farms.every(([x,y,w,h])=>
      row[2]>=x+w||row[2]+row[4]<=x||row[3]>=y+h||row[3]+row[5]<=y));
    const unobstructedTargets=Object.values(core.D.targets).every(([x,y])=>groundAt((x+.5)*TILE,(y+.5)*TILE+FOOT_OFFSET));
    return {westLane,outsidePlanting,unobstructedTargets,
      scarecrowSouth:scarecrow[3]>=15,watererByCoop:waterer[2]===coop[2]+coop[4]&&waterer[3]<coop[3]+coop[5],
      stoneOutOfChannel:reviewScenery.find(([id])=>id==="small-stone-west")[1]*TILE>channelX+10,
      wheelbarrowClearOfChannel:get("wheelbarrow")[2]*TILE>xRight+20,
      treetrunkClearOfBed:(get("shade-west")[3]+1)*TILE<yTop,
      plantMarginClear:living.plants.every(({x,y})=>x<xLeft-10||x>xRight+10||y<yTop-10||y>yBottom+10),
      authoredObjects:core.D.objects.length,sceneryAnchors:reviewScenery.length,
      addedAnchors:addedScenery.length,addedAnchorsClear:addedScenery.every(({x,y})=>living.safe(x*TILE,y*TILE)),
      unsafeAnchors:addedScenery.filter(({x,y})=>!living.safe(x*TILE,y*TILE)),
       forestBorder,
      zoneCounts:Object.fromEntries(sceneryZones.map(zone=>[zone.id,zone.placements.length+zone.additions.length]))};
  });
  assert.deepEqual(placement,{westLane:true,outsidePlanting:true,unobstructedTargets:true,scarecrowSouth:true,
    watererByCoop:true,stoneOutOfChannel:true,wheelbarrowClearOfChannel:true,treetrunkClearOfBed:true,plantMarginClear:true,
     authoredObjects:34,sceneryAnchors:120,addedAnchors:12,addedAnchorsClear:true,
    unsafeAnchors:[],
     forestBorder:{northCanopyTrees:19,northUnderstory:32,westBankPlants:14,eastPlants:31,eastOverhangs:2,canopySpansWorld:true,partlyOffMap:true,vegetationOnly:true,
       gardenFence:{northSegments:4,westRuns:2,otherSides:0,northRunsAcrossBeds:true,westRunsBesideBeds:true,westUsesOwnOrientation:true}},
     zoneCounts:{"house-garden":7,"west-boundary":5,"working-field-margin":5,"riverbank-habitat":9,"east-orchard-edge":4,"north-forest-border":51,"east-vegetation-border":33,"house-garden-fence":6}});
  report.placement=placement;

  assert.deepEqual(
    await desktop.evaluate(() => core.audit()),
    { footprints: 35, clear: 35, overlaps: 0, plots: 48, reachablePlots: 48, targets: 13, reachable: 797 },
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

  const clickTile = async (page, x, y) => {
    const canvas=page.locator("#world");
    await canvas.scrollIntoViewIfNeeded();
    const point=await page.evaluate(([tx,ty])=>{
      const box=world.getBoundingClientRect();
      const fx=((tx+.5)*TILE-camera.x)/camera.w,fy=((ty+.5)*TILE-camera.y)/camera.h;
      const px=world.clientLeft+fx*world.clientWidth,py=world.clientTop+fy*world.clientHeight;
      const hit=document.elementFromPoint(box.left+px,box.top+py);
      return { x:px,y:py,hit:hit?.id||hit?.tagName,fx,fy };
    },[x,y]);
    assert.ok(point.fx>=0&&point.fx<1&&point.fy>=0&&point.fy<1,
      "tile must be in the visible camera: "+JSON.stringify({x,y,point}));
    assert.equal(point.hit,"world","tile pointer must hit the game canvas: "+JSON.stringify({x,y,point}));
    await canvas.click({position:{x:point.x,y:point.y}});
  };
  const waitForCrop = async (page, stage, day, harvest) => {
    try {
      await page.waitForFunction(({ stage, day, harvest }) =>
        s.day === day &&
        s.plots["9,8"]?.stage === stage &&
        (harvest === undefined || s.harvest === harvest),
      { stage, day, harvest }, { timeout: 20_000 });
    } catch (error) {
      const state = await page.evaluate(() => ({
        day: s.day, x: s.x, y: s.y, dir: s.dir,
        plot: s.plots["9,8"], interaction: document.querySelector("#interaction")?.textContent,
        queueLength: queue.length, pending,
      }));
      throw new Error(`${error.message}; crop wait state=${JSON.stringify(state)}`);
    }
  };
  // Use visible world targets to follow the camera north before tapping the home entrance.
  // This exercises actual input; it never relocates the player or forces the camera.
  const restAtHome = async (page) => {
    const [x,y]=parameters.gameLogic.restTargetTile;
    const homeVisible=()=>page.evaluate(([tx,ty])=>{
      const px=(tx+.5)*TILE,py=(ty+.5)*TILE;
      return px>=camera.x+3&&px<=camera.x+camera.w-3&&py>=camera.y+3&&py<=camera.y+camera.h-3;
    },[x,y]);
    for(let n=0;n<5&&!(await homeVisible());n++){
      const waypoint=await page.evaluate(([tx,ty])=>{
        const from=center(),goal=[(tx+.5)*TILE,(ty+.5)*TILE],dist=(p)=>Math.hypot(p[0]-goal[0],p[1]-goal[1]);
        const rect=world.getBoundingClientRect();
        let best=null;
        for(let py=camera.y+10;py<camera.y+camera.h-10;py+=7)
         for(let px=camera.x+10;px<camera.x+camera.w-10;px+=7){
          const p=[px,py],cell=[Math.floor(px/TILE),Math.floor(py/TILE)],d=dist(p);
          const sx=(px-camera.x)/camera.w*world.clientWidth,sy=(py-camera.y)/camera.h*world.clientHeight;
          if(d+8>dist(from)||best&&d>=best.d||
             document.elementFromPoint(rect.left+sx,rect.top+sy)!==world||
             context(...cell,p)||!groundAt(...p)||!segmentClear(from,p))continue;
          best={x:sx,y:sy,d};
         }
        return best;
      },[x,y]);
      assert.ok(waypoint,"visible continuous walking waypoint towards the house");
      const before=await page.evaluate(()=>center());
      await page.locator("#world").click({position:{x:waypoint.x,y:waypoint.y}});
      await page.waitForFunction(before=>{
        const point=center();
        return !queue.length&&Math.hypot(point[0]-before[0],point[1]-before[1])>5;
      },before,{timeout:8_000,polling:100});
      await page.waitForFunction(()=> {
        const [x,y]=center();
        const nextX=clamp(x-camera.w/2,0,MW-camera.w),nextY=clamp(y-camera.h/2,0,MH-camera.h);
        return Math.abs(camera.x-nextX)+Math.abs(camera.y-nextY)<1.5;
      },null,{timeout:3_000,polling:100});
    }
    assert.equal(await homeVisible(),true,"home entrance must be in the playable viewport");
    const day=await page.evaluate(()=>s.day);
    await clickTile(page,x,y);
    try{
      await page.waitForFunction(day=>s.day!==day||pending?.kind==="home",day,{timeout:3500,polling:100});
    }catch(error){
      const diag=await page.evaluate(()=>({fingerCount:ids.size,held,padId,menu:gameMenu.open,
        state:[s.x,s.y,s.dir,s.day],queueLength:queue.length,pending,notice:document.getElementById("interaction").textContent}));
      throw Error("Home tap did not enter the rest route: "+JSON.stringify(diag)+"; "+error.message);
    }
  };

  phase = "desktop farming interaction: hoe and plant";
  await clickTile(desktop, 9, 8); // hoe adjacent plot
  await desktop.waitForFunction(() => s.plots["9,8"]?.stage === -1);
  await clickTile(desktop, 9, 8); // plant
  await desktop.waitForFunction(() => s.plots["9,8"]?.stage === 0 && s.seeds === 11);
  await desktop.locator('[data-tool="water"]').click();
  assert.equal(await desktop.evaluate(()=>document.activeElement===world),true,"tool selection returns keyboard focus to the playfield");
  const keyStep=await desktop.evaluate(()=>Object.entries(core.dirs).find(([,d])=>!core.blocked(s.x+d[0],s.y+d[1]))[0]);
  const keyStart=await desktop.evaluate(()=>({x:s.x,y:s.y}));
  // Continuous movement is applied on animation frames while the key is held.
  const movementKey={front:"s",back:"w",left:"a",right:"d"}[keyStep];
  await desktop.keyboard.down(movementKey);
  try {
    await desktop.waitForFunction(({x,y})=>s.x!==x||s.y!==y,keyStart,{timeout:5000});
  } finally {
    await desktop.keyboard.up(movementKey);
  }
  await desktop.locator("#game-menu-button").click();
  assert.equal(await desktop.locator("#game-menu").evaluate(d=>d.open),true);
  await desktop.locator("#resume-game").click();
  assert.equal(await desktop.evaluate(()=>document.activeElement===world),true);
  for (const [day, stage] of [[2, 1], [3, 2], [4, 3]]) {
    phase = `desktop crop growth to stage ${stage}, day ${day}`;
    await clickTile(desktop, 9, 8); // water current growth stage
    try{
      await desktop.waitForFunction(() => s.plots["9,8"]?.wet === true,null,{timeout:12_000,polling:100});
    }catch(error){
      const state=await desktop.evaluate(()=>({x:s.x,y:s.y,day:s.day,plot:s.plots["9,8"],pending,queueLength:queue.length,notice:$("interaction").textContent}));
      throw Error("Watering reachable plot failed: "+JSON.stringify(state)+"; "+error.message);
    }
    await restAtHome(desktop); // navigate to the home approach and use the action control
    await waitForCrop(desktop, stage, day);
  }
  assert.match(await desktop.locator("#interaction").innerText(), /beristirahat di rumah/i);
  phase = "desktop harvest verification";
  await desktop.screenshot({ path: resolve(evidenceDir, "desktop-ripe-crop.png"), fullPage: true });
  await clickTile(desktop, 9, 8); // harvest
  await desktop.waitForFunction(() => s.harvest === 1 && s.plots["9,8"]?.stage === 1);
  assert.deepEqual(await desktop.evaluate(()=>s.canonicalPlots.map(p=>[p.x,p.y,p.stage,p.harvests])),[[10,8,1,1]]);
  phase="desktop tap opens irrigation and closes without losing moisture";
  const testTap=await desktop.evaluate(()=>{
    const [x,y]=core.D.targets.faucet;
    release();pos={x,y};s={...s,x,y,dir:"left"};follow(true);
    return faucetTile.slice(2,4);
  });
  await clickTile(desktop,...testTap);
  await desktop.waitForFunction(()=>s.irrigation&&s.plots["9,8"].wet,null,{timeout:6500});
  await clickTile(desktop,...testTap);
  await desktop.waitForFunction(()=>!s.irrigation&&s.plots["9,8"].wet,null,{timeout:6500});
  report.irrigationNetwork.realTapToggle=true;
  report.desktop = { status: "PASS", loop: "hoe → plant → water → rest ×3 → ripe → harvest", harvest: 1 };
  await openDeviceBrowser();

  const mobile = await newPage({
    viewport: { width: parameters.uiUx.mobileViewport[0], height: parameters.uiUx.mobileViewport[1] },
    hasTouch: true,
    isMobile: true,
  });
  report.westBoundary.mobile=await auditWestBank(mobile,"mobile");
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await mobile.locator("#stick").count(),0);
  assert.equal(await mobile.locator("#wasd-pad button").count(),4);
  assert.equal(await mobile.locator("#action-button").isVisible(),true);
  async function testTouchDirections(page) {
    const buttons = {};
    for (const [letter,key] of [["W","back"],["A","left"],["S","front"],["D","right"]]) {
      const node=page.locator(`#wasd-pad [data-move="${key}"]`);
      const box=await node.boundingBox();
      assert.ok(box&&box.width>=44&&box.height>=44,letter+" target size");
      buttons[letter]={node,x:box.x+box.width/2,y:box.y+box.height/2};
    }
    await page.evaluate(()=>{
      // Start in a verified clear patch so nearby collision cannot mask a held-input bug.
      const cell=Array.from({length:48},(_,i)=>[2+i%8,8+Math.floor(i/8)]).find(([x,y])=>{
        const origin=[(x+.5)*TILE,(y+.5)*TILE+FOOT_OFFSET];
        return Object.values(DIR).every(([dx,dy])=>segmentClear(origin,[origin[0]+dx*8,origin[1]+dy*8]));
      });
      if(!cell)throw Error("No clear four-way start");
      release();pos={x:cell[0],y:cell[1]};s={...s,x:cell[0],y:cell[1]};follow(true);
      // Regression: emulate the old failure mode where the button never saw pointerup.
      for(const type of ["pointerup","lostpointercapture"])window.addEventListener(type,event=>{
        if(event.pointerType==="touch"&&event.target instanceof Element&&event.target.closest("#wasd-pad"))event.stopImmediatePropagation();
      },{capture:true});
    });
    const session=await page.context().newCDPSession(page);
    const send=(type,letter,id=1)=>session.send("Input.dispatchTouchEvent",{
      type,touchPoints:letter?[{x:buttons[letter].x,y:buttons[letter].y,id}]:[],
    });
    const noMovement=async(label)=>{
      assert.deepEqual(await page.locator('#wasd-pad [aria-pressed="true"]').count(),0,label+" pressed UI cleared");
      const point=await page.evaluate(()=>[...center()]);
      await page.waitForTimeout(160);
      assert.deepEqual(await page.evaluate(()=>[...center()]),point,label+" character comes to a full stop");
    };
    try {
      for (const [letter,axis,sign] of [["A",0,-1],["D",0,1],["W",1,-1],["S",1,1]]) {
        const before=await page.evaluate(()=>[...center()]);
        await send("touchStart",letter);
        await page.waitForFunction(({before,axis,sign})=>(center()[axis]-before[axis])*sign>3,{before,axis,sign},{timeout:4000});
        assert.equal(await buttons[letter].node.getAttribute("aria-pressed"),"true");
        await send("touchEnd");
        await noMovement(letter+" release without pointerup");
      }
      await send("touchStart","A");
      await send("touchCancel");
      await noMovement("browser touch cancellation");
      await send("touchStart","S");
      const start=await page.evaluate(()=>[...center()]);
      await send("touchMove","D");
      await page.waitForFunction(start=>center()[0]>start[0]+3,start,{timeout:4000});
      assert.equal(await buttons.S.node.getAttribute("aria-pressed"),"false");
      assert.equal(await buttons.D.node.getAttribute("aria-pressed"),"true");
      await send("touchEnd");
      await noMovement("slide and release on another direction");
    } finally {
      await send("touchCancel").catch(()=>{});
      await session.detach();
    }
    return {directions:["W","A","S","D"],releaseWithoutPointerUp:true,cancel:true,slide:true};
  }
  phase="portrait four-direction touch regression";
  const portraitControls=await testTouchDirections(mobile);
  const cameraContinuity=await mobile.evaluate(()=>{
    const previous={...pos},before={x:camera.x,y:camera.y};
    const [[fx,fy,fw,fh]]=core.D.farms;
    const l=fx*TILE,t=fy*TILE,r=(fx+fw)*TILE,b=(fy+fh)*TILE;
    const midX=(l+r)/2,midY=(t+b)/2;
    const setFeet=(x,y)=>{pos={x:x/TILE-.5,y:(y-FOOT_OFFSET)/TILE-.5}};
    const beforeScale=[world.width,world.height,camera.w,camera.h].join();
    try{
      setFeet(midX,midY);follow(true);
      const fullFieldFromCenter=camera.x<=l-4&&camera.y<=t-4&&camera.x+camera.w>=channelX+3&&camera.y+camera.h>=channelSouth+3;
      // Cross each former framing threshold in both directions. One unit of
      // character travel can never produce a camera leap or a zoom change.
      const pairs=[
        [[l-8.5,midY],[l-7.5,midY]],[[r+9.5,midY],[r+10.5,midY]],
        [[midX,t-8.5],[midX,t-7.5]],[[midX,b+9.5],[midX,b+10.5]],
      ];
      let crossings=0;
      for(const pair of pairs)for(const [from,to] of [pair,[pair[1],pair[0]]]){
        setFeet(...from);follow(true);
        const [x,y]=[camera.x,camera.y];
        setFeet(...to);follow();
        const expectedX=clamp(to[0]-camera.w/2,0,MW-camera.w),expectedY=clamp(to[1]-camera.h/2,0,MH-camera.h);
        if(Math.hypot(camera.x-x,camera.y-y)>.181||
           Math.abs(camera.x-(x+(expectedX-x)*.18))>.0001||
           Math.abs(camera.y-(y+(expectedY-y)*.18))>.0001)return {fullFieldFromCenter,crossings,stableScale:false};
        crossings++;
      }
      return {fullFieldFromCenter,crossings,stableScale:[world.width,world.height,camera.w,camera.h].join()===beforeScale};
    }finally{pos=previous;camera.x=before.x;camera.y=before.y;}
  });
  assert.deepEqual(cameraContinuity,{fullFieldFromCenter:true,crossings:8,stableScale:true},
    "character remains the only portrait camera focus while crossing field boundaries");
  await mobile.screenshot({ path: resolve(evidenceDir, "mobile-390x844.png"), fullPage: true });
  report.mobile = { status: "PASS", viewport: "390x844", controls: portraitControls, cameraContinuity, fullFieldInPortrait:cameraContinuity.fullFieldFromCenter, overflow: false };
  await mobile.locator("#game-menu-button").tap();
  assert.equal(await mobile.locator("#game-menu").evaluate(d=>d.open),true);
  await mobile.locator("#resume-game").tap();
  assert.equal(await mobile.locator("#game-menu").evaluate(d=>d.open),false);
  report.npcActors = await mobile.locator("[data-npc], .npc-actor, .npc-sprite").count();
  await openDeviceBrowser();
  const landscape=await newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  phase = "landscape controls verification";
  assert.equal(await landscape.evaluate(()=>{const w=document.getElementById("world").getBoundingClientRect(),c=document.getElementById("mobile-controls").getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth&&w.height>=120&&c.top>=w.bottom-1&&c.bottom<=innerHeight+1}),true,"landscape keeps controls outside the playfield");
  assert.equal(await landscape.locator("#wasd-pad button:visible").count(),4);
  const landscapeControls=await testTouchDirections(landscape);
  await landscape.screenshot({path:resolve(evidenceDir,"mobile-844x390.png"),fullPage:true});
  report.landscape={status:"PASS",viewport:"844x390",controls:landscapeControls};
  await openDeviceBrowser();
  const scaleLab = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  scaleLab.on("pageerror",error=>errors.push(String(error.message)));
  scaleLab.on("request",request=>{if(new URL(request.url()).origin!==origin)offOrigin.push(request.url());});
  const labResponse = await scaleLab.goto(origin+"/lab/psl02-asset-scale.html");
  assert.equal(labResponse.status(),200);
 await scaleLab.waitForFunction(() => document.querySelector("#asset")?.options.length===256,null,{timeout:30_000,polling:100});
  await scaleLab.locator("#query").fill("PSL02-WO-403");
  await scaleLab.waitForFunction(() => document.querySelector("#metrics")?.textContent.includes("PSL02-WO-403"),null,{timeout:20_000,polling:100});
  assert.equal(await scaleLab.locator("#asset option").count(),1);
  assert.equal(await scaleLab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await scaleLab.screenshot({path:resolve(evidenceDir,"mobile-asset-scale-lab.png"),fullPage:true});
   report.assetScaleLab={status:"PASS",assets:256,check:"filter, compare with A01, no overflow"};
   phase="north canopy and east vegetation border screenshot";
   await openDeviceBrowser();
   const borderPage=await newPage({viewport:{width:1280,height:720}});
   const borderResponse=await borderPage.goto(origin+"/lab/psl02/");assert.equal(borderResponse.status(),200);
   await borderPage.waitForFunction(()=>document.getElementById("world")?.getBoundingClientRect().width>0,null,{timeout:15_000});
   await borderPage.evaluate(()=>{pos={x:45,y:3.2};s={...s,x:45,y:3};follow(true);loadVisibleCodexCandidates();});
   await borderPage.waitForFunction(()=>["tree1","shade-west","fern-river","low-shrub-west","reed-river"].every(owner=>codexCandidateImages.has(owner)),null,{timeout:20_000,polling:100});
   await borderPage.screenshot({path:resolve(evidenceDir,"north-canopy-east-vegetation-desktop.png"),fullPage:true});
   report.forestBorderPreview={status:"PASS",viewport:"1280x720",northCanopyTrees:19,northUnderstory:32,eastVegetationClusters:31,westBankVegetation:14,eastOverhangTrees:2,gameplayCollisionChanged:false};
   phase="north and west bamboo fence around home garden screenshot";
   await openDeviceBrowser();
   const fencePage=await newPage({viewport:{width:1280,height:720}});
   const fenceResponse=await fencePage.goto(origin+"/lab/psl02/");assert.equal(fenceResponse.status(),200);
   await fencePage.waitForFunction(()=>document.getElementById("world")?.getBoundingClientRect().width>0,null,{timeout:15_000});
   await fencePage.evaluate(()=>{pos={x:5.5,y:10};s={...s,x:5,y:10};follow(true);loadVisibleCodexCandidates();});
   await fencePage.waitForFunction(()=>["yard-fence","yard-fence-west"].every(owner=>codexCandidateImages.has(owner)),null,{timeout:20_000,polling:100});
   await fencePage.screenshot({path:resolve(evidenceDir,"home-garden-north-west-fence-desktop.png"),fullPage:true});
   report.homeGardenFencePreview={status:"PASS",viewport:"1280x720",candidates:{north:"HOM-20",west:"HOM-19"},northSegments:4,westRuns:2,eastAndSouthOpen:true,gameplayCollisionChanged:false};
  assert.equal(report.npcActors, 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(offOrigin, []);
  report.consoleErrors = errors.length;
  report.externalRequests = offOrigin.length;
  report.status = "PASS";
} catch (error) {
  report.error = String(error?.message || error);
  report.phase = phase;
  console.error("PSL02_EVALUATION=FAIL | phase="+phase+" | "+report.error);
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
