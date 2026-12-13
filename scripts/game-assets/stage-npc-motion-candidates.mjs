#!/usr/bin/env node
import { createHash } from "node:crypto";
import { access, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import sharp from "sharp";

const actors = new Set(["A03", "A04", "C01", "C07", "C08"]);
const directions = ["down", "left", "right", "up"];
const actor = process.argv[2]?.toUpperCase();
const rebuild = actor === "--FROM-CATALOG";
if (!rebuild && !actors.has(actor)) throw new Error("Usage: node scripts/game-assets/stage-npc-motion-candidates.mjs <A03|A04|C01|C07|C08|--from-catalog>");

const handoffRoot = `tmp/npc-motion-handoff/${actor}/basic`;
const candidateRoot = `game-assets/candidates/characters/npc-motion/${actor}/basic`;
const qaRoot = "tmp/a01-runtime-qa";
const catalogPath = "game-assets/catalog/npc-motion-candidates.json";
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

async function alphaBounds(bytes, sourcePath) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let x0 = width, y0 = height, x1 = 0, y1 = 0, opaque = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] <= 50) continue;
    opaque++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
  }
  if (!opaque) throw new Error(`Empty visible artwork: ${sourcePath}`);
  return { data, width, height, bounds: [x0, y0, x1, y1], opaque };
}

async function exportQa(source, key, expected) {
  const { data, width, height, bounds } = source;
  const [x0, y0, x1, y1] = bounds;
  const visibleWidth = x1 - x0, visibleHeight = y1 - y0;
  const scale = 29 / visibleHeight;
  if (visibleWidth * scale > 20.5) throw new Error(`${key}: body would be too wide for a safe 24x32 QA canvas`);
  const targetX = 12, targetBottom = 30;
  const sourceX = (x0 + x1) / 2, sourceBottom = y1;
  const offsetX = targetX - sourceX * scale, offsetY = targetBottom - sourceBottom * scale;
  const pixels = Buffer.alloc(24 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 24; x++) {
    const sx = Math.floor((x + 0.5 - offsetX) / scale);
    const sy = Math.floor((y + 0.5 - offsetY) / scale);
    if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;
    const sourceOffset = (sy * width + sx) * 4;
    data.copy(pixels, (y * 24 + x) * 4, sourceOffset, sourceOffset + 4);
  }
  const png = await sharp(pixels, { raw: { width: 24, height: 32, channels: 4 } }).png().toBuffer();
  const inspected = await alphaBounds(png, key);
  const [tx0, ty0, tx1, ty1] = inspected.bounds;
  if (tx0 === 0 || ty0 === 0 || tx1 === 24 || ty1 === 32) throw new Error(`${key}: QA body touches canvas edge`);
  if (ty1 !== 30 || ty1 - ty0 < 28 || ty1 - ty0 > 30 || targetX < tx0 || targetX >= tx1) {
    throw new Error(`${key}: QA body misses the fixed [12,30] motion contract (${inspected.bounds.join(",")})`);
  }
  if (expected && (hash(png) !== expected.qaExportSHA256 ||
      JSON.stringify(inspected.bounds) !== JSON.stringify(expected.qaBounds) || scale !== expected.scale)) {
    throw new Error(`${key}: export differs from catalog`);
  }
  await writeFile(`${qaRoot}/${key}.png`, png);
  return { qaExportSHA256: hash(png), qaBounds: inspected.bounds, scale };
}

let catalog = { schemaVersion: 1, scope: "Issue #10 independent NPC motion candidates", candidates: [] };
try { catalog = JSON.parse(await readFile(catalogPath, "utf8")); } catch (error) {
  if (error?.code !== "ENOENT") throw error;
}
await mkdir(qaRoot, { recursive: true });
if (rebuild) {
  // Reproduce the pinned exports without a private handoff directory or catalog writes.
  const rows = catalog.candidates;
  if (rows.length !== actors.size * 12) throw new Error("Incomplete NPC inventory");
  for (const owner of actors) for (const direction of directions) for (let i=0; i<3; i++) {
    const id = owner + "/basic/" + direction + "/frame-0" + i;
    const row = rows.find(r => r.assetId === "motion:" + id);
    if (!row || row.ownerId !== "legacy:" + owner || row.runtimeApproved !== false ||
        row.status !== "TECHNICAL_CANDIDATE_VISUAL_QA_PENDING" ||
        !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.sourcePath !== "game-assets/candidates/characters/npc-motion/" + id + "-" + row.sha256.slice(0,16) + ".png") {
      throw new Error(id + ": invalid catalog entry");
    }
    const bytes = await readFile(row.sourcePath);
    if (hash(bytes) !== row.sha256) throw new Error(id + ": source hash mismatch");
    const source = await alphaBounds(bytes, id);
    if (JSON.stringify(source.bounds) !== JSON.stringify(row.sourceAlphaBounds)) throw new Error(id + ": bounds drift");
    await exportQa(source, "npc-" + owner.toLowerCase() + "-basic-" + direction + "-" + i, row);
  }
  await writeFile(qaRoot + "/npc-manifest.json", JSON.stringify(rows, null, 2) + "\n");
  console.log("Reproduced 60 catalog exports for QA only");
  process.exit(0);
}
const newRows = [], visibleHashes = new Map();
for (const direction of directions) for (let frame = 0; frame < 3; frame++) {
  const frameName = `frame-${String(frame).padStart(2, "0")}`;
  const sourcePath = `${handoffRoot}/${direction}/${frameName}.png`;
  const bytes = await readFile(sourcePath);
  if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error(`Expected PNG: ${sourcePath}`);
  const sha256 = hash(bytes);
  const inspected = await alphaBounds(bytes, sourcePath);
  const visible = await sharp(bytes).extract({ left: inspected.bounds[0], top: inspected.bounds[1],
    width: inspected.bounds[2] - inspected.bounds[0], height: inspected.bounds[3] - inspected.bounds[1] }).png().toBuffer();
  const visibleHash = hash(visible);
  if (visibleHashes.has(visibleHash)) throw new Error(`${sourcePath}: duplicate visible art with ${visibleHashes.get(visibleHash)}`);
  visibleHashes.set(visibleHash, sourcePath);
  const candidatePath = `${candidateRoot}/${direction}/${frameName}-${sha256.slice(0, 16)}.png`;
  await mkdir(dirname(candidatePath), { recursive: true });
  try {
    await access(candidatePath);
    if (hash(await readFile(candidatePath)) !== sha256) throw new Error(`Existing candidate hash mismatch: ${candidatePath}`);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await copyFile(sourcePath, candidatePath);
  }
  const assetId = `motion:${actor}/basic/${direction}/${frameName}`;
  const key = `npc-${actor.toLowerCase()}-basic-${direction}-${frame}`;
  const qa = await exportQa(inspected, key);
  newRows.push({ assetId, ownerId: `legacy:${actor}`, action: "basic", direction, frameIndex: frame,
    pose: ["left-step", "neutral", "right-step"][frame], sourcePath: candidatePath, sha256,
    sourceCanvasSize: [inspected.width, inspected.height], sourceAlphaBounds: inspected.bounds,
    targetCanvasSize: [24, 32], footAnchor: [12, 30], ...qa,
    status: "TECHNICAL_CANDIDATE_VISUAL_QA_PENDING", runtimeApproved: false });
}

const activeIds = new Set(newRows.map(row => row.assetId));
catalog.candidates = [...catalog.candidates.filter(row => !activeIds.has(row.assetId)), ...newRows]
  .sort((a, b) => a.assetId.localeCompare(b.assetId));
await writeFile(catalogPath, JSON.stringify(catalog, null, 2) + "\n");
await writeFile(`${qaRoot}/npc-manifest.json`, JSON.stringify(catalog.candidates, null, 2) + "\n");
console.log(`${actor}: staged 12 independent HD candidates and 12 non-production 24x32 QA exports`);
