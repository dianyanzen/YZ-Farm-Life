import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(here, "../../..");
const sha = value => createHash("sha256").update(value).digest("hex");
const key = ([x, y]) => `${x},${y}`;
const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const round = n => Math.round(n * 10000) / 10000;

export function flood(width, height, blocked, start) {
  if (blocked(...start)) return new Map();
  const q = [start], found = new Map([[key(start), null]]);
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of steps) {
      const p = [x + dx, y + dy], k = key(p);
      if (p[0] >= 0 && p[0] < width && p[1] >= 0 && p[1] < height && !blocked(...p) && !found.has(k)) {
        found.set(k, key([x, y])); q.push(p);
      }
    }
  }
  return found;
}

export function routeTo(found, target) {
  if (!found.has(key(target))) return null;
  const result = [target];
  let k = key(target);
  while (found.get(k) !== null) { k = found.get(k); result.push(k.split(",").map(Number)); }
  return result.reverse();
}

export function inspectSpatialAsset(asset) {
  const issues = [];
  for (const name of ["groundAnchor", "depthAnchor"]) {
    if (!Array.isArray(asset[name]) || asset[name].length !== 2 || !asset[name].every(Number.isFinite)) issues.push(`INVALID_${name.toUpperCase()}`);
  }
  if (!Array.isArray(asset.worldScale) || asset.worldScale.length !== 2 || asset.worldScale.some(n => !Number.isFinite(n) || n <= 0)) issues.push("INVALID_SCALE");
  if (asset.orientation === "cardinal" && ![0, 90, 180, 270].includes(asset.rotationDegrees)) issues.push("INVALID_CARDINAL_ORIENTATION");
  for (const field of ["collisionPolygon", "footprint", "occlusionBounds", "navigationGeometry", "visualBounds"]) {
    const points = asset[field];
    if (points !== null && (!Array.isArray(points) || points.length < 3 || points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)))) { issues.push(`INVALID_${field.toUpperCase()}`); continue; }
    if (!points) continue;
    let area = 0;
    for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length]; area += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(area) < 1e-8) issues.push(`ZERO_AREA_${field.toUpperCase()}`);
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let i = 0; i < points.length; i++) for (let j = i + 2; j < points.length; j++) {
      if (i === 0 && j === points.length - 1) continue;
      const a = points[i], b = points[(i + 1) % points.length], c = points[j], d = points[(j + 1) % points.length];
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) issues.push(`SELF_INTERSECTION_${field.toUpperCase()}`);
    }
  }
  if (asset.collisionPolygon && asset.visualBounds && JSON.stringify(asset.collisionPolygon) === JSON.stringify(asset.visualBounds) && asset.assetCategory === "vegetation") issues.push("CANOPY_USED_AS_COLLISION_REVIEW_REQUIRED");
  return issues;
}

function pngSize(p) {
  if (!fs.existsSync(p) || !p.endsWith(".png")) return null;
  const f = fs.readFileSync(p);
  return f.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? [f.readUInt32BE(16), f.readUInt32BE(20)] : null;
}

async function runtimeSource(root) {
  const require = createRequire(path.join(root, "package.json"));
  const esbuild = require("esbuild");
  const result = await esbuild.build({stdin: {contents: 'export * as model from "./src/lib/game/model.ts"; export * as outdoor from "./src/lib/game/modular-outdoor.ts";', resolveDir: root}, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent"});
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
}

function extractHdCore(text) {
  const start = text.indexOf("const core=(function core(){"), end = text.indexOf("})();const manifest", start);
  if (start < 0 || end < 0) throw new Error("HD source core marker changed; audit must be adapted explicitly.");
  const context = vm.createContext({});
  vm.runInContext(text.slice(start, end + 4).replace("const core=", "globalThis.core="), context, {timeout: 3000});
  return context.core;
}

function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }

function svgOverlay(profile, blockedCells, props, plots, targets, routes) {
  const {width, height, tile} = profile;
  const box = (x, y, w, h, fill, opacity = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity="${opacity}"/>`;
  const glyph = `<style>text{font:7px sans-serif;fill:#112d28}</style>`;
  const solids = blockedCells.map(([x, y]) => box(x * tile, y * tile, tile, tile, "#a1594e", .65)).join("");
  const farm = plots.map(([x, y]) => box(x * tile + 1, y * tile + 1, tile - 2, tile - 2, "#b88c47", .7)).join("");
  const bounds = props.filter(p => p.visualRect).map(p => `<polygon points="${p.visualRect.map(q => q.join(",")).join(" ")}" fill="none" stroke="#387f55" stroke-width=".5"/>`).join("");
  const paths = routes.filter(r => r.path).map(r => `<polyline points="${r.path.map(([x, y]) => [(x + .5) * tile, (y + .5) * tile].join(",")).join(" ")}" fill="none" stroke="#2a69ae" stroke-width="1" opacity=".6"/>`).join("");
  const labels = Object.entries(targets).map(([name, [x, y]]) => `<circle cx="${(x + .5) * tile}" cy="${(y + .5) * tile}" r="3" fill="#fff1a4"/><text x="${(x + .5) * tile + 4}" y="${(y + .5) * tile}">${name}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width * tile} ${height * tile}" width="${width * tile * 2}" height="${height * tile * 2}">${glyph}${box(0, 0, width * tile, height * tile, "#d3dfb9")}${farm}${solids}${bounds}${paths}${labels}</svg>`;
}

export async function audit(root = defaultRoot) {
  const {model: m, outdoor: o} = await runtimeSource(root);
  const profile = {...m.WORLD, profileId: "shared-model-legacy", units: "logical-pixels"};
  const state = m.newGame(), blocked = (x, y) => m.areaBlocked("field", x, y, state);
  const found = flood(m.WORLD.width, m.WORLD.height, blocked, [state.player.x, state.player.y]);
  const blockedCells = [], plots = [], roads = [];
  for (let y = 0; y < m.WORLD.height; y++) for (let x = 0; x < m.WORLD.width; x++) {
    if (blocked(x, y)) blockedCells.push([x, y]);
    if (m.isFarm(x, y)) plots.push([x, y]);
    if (m.isRenderedRoad("field", x, y)) roads.push([x, y]);
  }
  const targets = {home: [m.HOME.door.x, m.HOME.door.y + 1], shed: [m.SHED.door.x, m.SHED.door.y + 1], nursery: [m.NURSERY_BENCH.x, m.NURSERY_BENCH.y + 1], faucet: [2, 7], feeder: [m.POULTRY.feeder.x, m.POULTRY.feeder.y + 1], nest: [m.POULTRY.nest.x, m.POULTRY.nest.y - 1]};
  const routes = Object.entries(targets).map(([id, tile]) => ({id, tile, reachable: found.has(key(tile)), steps: routeTo(found, tile)?.length - 1 || 0, path: routeTo(found, tile)}));
  const props = o.outdoorObjects("field", state.minutes, false, false).map((p, index) => {
    const source = o.outdoorSources[p.asset], dimensions = source ? pngSize(path.join(root, "public/game/assets", source)) : null;
    const size = p.displayW && p.displayH ? [p.displayW, p.displayH] : dimensions ? dimensions.map(n => n * (p.scale ?? 1)) : null;
    return {instanceId: `legacy-field-${index}`, assetId: p.asset, source: source ?? null, groundAnchor: [p.x, p.groundY ?? p.y], imageBottomAnchor: [p.x, p.y], worldScale: [p.scale ?? 1, p.scale ?? 1], displayDimensions: size?.map(round) ?? null, visualRect: size ? rect(p.x - size[0] / 2, p.y - size[1], ...size).map(q => q.map(round)) : null, boundsKind: "full PNG canvas, not measured alpha silhouette", depth: 1000 + (p.groundY ?? p.y) - m.WORLD.tile, visible: p.visible !== false, groundAnchorOutsideMap: p.x < 0 || p.x > profile.width * profile.tile || (p.groundY ?? p.y) < 0 || (p.groundY ?? p.y) > profile.height * profile.tile};
  });
  const hdPath = "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html";
  const hd = extractHdCore(fs.readFileSync(path.join(root, hdPath), "utf8"));
  const hdFound = flood(hd.W, hd.H, hd.blocked, hd.D.spawn), hdRoutes = Object.entries(hd.D.targets).map(([id, tile]) => ({id, tile, reachable: hdFound.has(key(tile)), steps: routeTo(hdFound, tile)?.length - 1 || 0, path: routeTo(hdFound, tile)}));
  const hdBlocked = [];
  for (let y = 0; y < hd.H; y++) for (let x = 0; x < hd.W; x++) if (hd.blocked(x, y)) hdBlocked.push([x, y]);
  const plotApproaches = plots.map(tile => ({tile, approaches: steps.map(([dx, dy]) => [tile[0] + dx, tile[1] + dy]).filter(p => found.has(key(p)))}));
  const directionByTarget = {home: "up", shed: "up", nursery: "up", faucet: "down", feeder: "up", nest: "down"};
  for (const r of routes) {
    r.actionDirection = directionByTarget[r.id];
    r.actualActionContext = m.getActionContext({...state, player: {x: r.tile[0], y: r.tile[1], dir: r.actionDirection}}).kind;
  }
  const sourcePaths = ["src/lib/game/model.ts", "src/lib/game/modular-outdoor.ts", "src/lib/game/phaser-world.ts", "src/lib/game/farm-projection.mjs", hdPath];
  const report = {schemaVersion: 1, capturedDate: "2026-12-12", status: "MEASURED_SOURCE_AUDIT_NOT_RUNTIME_APPROVAL", sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], {cwd: root, encoding: "utf8"}).trim(), sources: sourcePaths.map(source => ({path: source, sha256: sha(fs.readFileSync(path.join(root, source)))})), legacy: {profile, spawn: [state.player.x, state.player.y], tiles: profile.width * profile.height, blockedTiles: blockedCells.length, reachableTiles: found.size, walkableTiles: profile.width * profile.height - blockedCells.length, blockedCells, farmPlots: plots.length, reachablePlotCells: plots.filter(p => found.has(key(p))).length, plotsWithReachableApproach: plotApproaches.filter(p => p.approaches.length).length, plotApproaches, roadTiles: roads.length, roadsOverlappingCollisionTiles: roads.filter(p => blocked(...p)), targets, routes, objectInstances: props.length, visibleObjectInstances: props.filter(p => p.visible).length, objectsWithMeasuredCanvas: props.filter(p => p.visualRect).length, groundAnchorsOutsideMap: props.filter(p => p.groundAnchorOutsideMap), objects: props}, hdFixture: {profileId: "hd-canvas-fixture", width: hd.W, height: hd.H, tile: hd.T, audit: hd.audit(), footpath: hd.auditFootpath(), blockedTiles: hdBlocked.length, routes: hdRoutes, sourceObjects: hd.D.objects, sourceWaterBezier: hd.D.water, sourceDeckBezier: hd.D.deck, continuousCollision: "Separate renderer geometry; source tile paths do not validate continuous swept movement."}, limitations: ["This executes audited repository modules locally; it is not a browser or game walkthrough.", "PNG canvas dimensions are read from actual PNG headers; alpha silhouette and current screenshot appearance are not inferred.", "The shared 32x16 model and 48x24 HD fixture are separate coordinate profiles; no coordinate remapping is claimed.", "Road-collision intersection can be an expected doorway, bridge, or navigation marker; each must be inspected before changing geometry.", "Visual overhang and outside-map decoration are review findings, not automatic requests to delete props.", "Legacy physical collision remains model.areaBlocked. New asset contracts must not turn foliage bounds into solid roots."]};
  return {report, legacySvg: svgOverlay(profile, blockedCells, props, plots, targets, routes), hdSvg: svgOverlay({width: hd.W, height: hd.H, tile: 20}, hdBlocked, [], [], hd.D.targets, hdRoutes)};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] ?? defaultRoot), {report, legacySvg, hdSvg} = await audit(root);
  const out = path.resolve(process.argv[3] ?? path.join(root, "docs/3d/ASSET_PLACEMENT_AUDIT.json"));
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  const evidence = path.join(root, "tools/asset-factory-v4/world/evidence"); fs.mkdirSync(evidence, {recursive: true});
  fs.writeFileSync(path.join(evidence, "legacy-spatial-source-overlay.svg"), legacySvg);
  fs.writeFileSync(path.join(evidence, "hd-fixture-spatial-source-overlay.svg"), hdSvg);
  console.log(JSON.stringify({status: report.status, sourceCommit: report.sourceCommit, legacy: {plots: report.legacy.farmPlots, reachable: report.legacy.reachableTiles, blocked: report.legacy.blockedTiles, routes: report.legacy.routes.map(r => ({id: r.id, reachable: r.reachable, steps: r.steps})), props: report.legacy.objectInstances}, hd: report.hdFixture.audit, output: path.relative(root, out)}, null, 2));
}
