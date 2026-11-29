#!/usr/bin/env node
/** Stage one exact, individually generated A01 PNG as a non-runtime candidate. */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { inflateSync } from "node:zlib";

const plan = JSON.parse(readFileSync("game-assets/catalog/yanzen-identity-v2-plan.json", "utf8"));
const consumablesPlan = JSON.parse(readFileSync("game-assets/catalog/yanzen-a01-consumables-plan.json", "utf8"));
const [assetId, inputPath] = process.argv.slice(2);
if (!assetId || !inputPath) {
  console.error("Usage: node scripts/game-assets/stage-a01-frame.mjs <assetId> <individual.png>");
  process.exit(2);
}
const entry = plan.entries.find(item => item.assetId === assetId && ["motion", "activity-body"].includes(item.category))
  ?? consumablesPlan.entries.find(item => item.assetId === assetId && item.category === "consumption-item-state");
if (!entry) throw new Error("Asset ID is not an A01 individual artwork entry in the production plans");
const input = resolve(inputPath), tmpRoot = resolve("tmp") + sep;
if (!input.startsWith(tmpRoot)) throw new Error("Input PNG must be supplied from the repository tmp/ handoff folder");
if (!existsSync(input) || lstatSync(input).isSymbolicLink()) throw new Error("Input is missing or is a symlink");
const bytes = readFileSync(input), signature = "89504e470d0a1a0a";
const sha256 = buffer => createHash("sha256").update(buffer).digest("hex");
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); }
  return (crc ^ 0xffffffff) >>> 0;
}
if (bytes.length > 16 * 1024 * 1024 || bytes.subarray(0, 8).toString("hex") !== signature) throw new Error("Expected an individual PNG under 16 MiB");
let width, height, header = false, ended = false, idat = [];
for (let offset = 8; offset + 12 <= bytes.length;) {
  const length = bytes.readUInt32BE(offset), end = offset + length + 12;
  if (end > bytes.length) throw new Error("Truncated PNG chunk");
  const type = bytes.toString("ascii", offset + 4, offset + 8), data = bytes.subarray(offset + 8, offset + 8 + length);
  if (crc32(bytes.subarray(offset + 4, offset + 8 + length)) !== bytes.readUInt32BE(offset + 8 + length)) throw new Error("PNG CRC mismatch: " + type);
  if (!header && type !== "IHDR") throw new Error("IHDR must be first");
  if (type === "IHDR") {
    if (header || length !== 13) throw new Error("Invalid IHDR");
    header = true; width = data.readUInt32BE(0); height = data.readUInt32BE(4);
    if (!width || !height || width > 4096 || height > 4096 || data[8] !== 8 || data[9] !== 6 || data[10] || data[11] || data[12]) throw new Error("Expected noninterlaced RGBA8 PNG with dimensions at most 4096x4096");
  } else if (["acTL", "fcTL", "fdAT"].includes(type)) throw new Error("Animated PNG is not an individual static frame");
  else if (type === "IDAT") idat.push(data);
  else if (type === "IEND") { if (length || end !== bytes.length) throw new Error("Invalid IEND or trailing data"); ended = true; break; }
  offset = end;
}
if (!ended || !idat.length) throw new Error("Incomplete PNG");
const targetRatio=entry.canvasSize[0]/entry.canvasSize[1], sourceRatio=width/height;
// Source canvases may carry extra transparent padding. Preserve the exact PNG bytes;
// later runtime export must fit proportionally inside the target without cropping.
if(Math.abs(sourceRatio-targetRatio)>0.15)throw new Error(`Source aspect ${sourceRatio.toFixed(4)} is too far from target ${targetRatio.toFixed(4)}; no crop or distortion is allowed`);
const raw = inflateSync(Buffer.concat(idat), { maxOutputLength: (width * 4 + 1) * height });
if (raw.length !== (width * 4 + 1) * height) throw new Error("Invalid PNG scanline length");
let visible = false, transparentPixels = 0, minX=width, minY=height, maxX=-1, maxY=-1;
const stride = width * 4, pixels = Buffer.alloc(stride * height);
const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
for (let y = 0; y < height; y++) {
  const filter = raw[y * (width * 4 + 1)];
  if (filter > 4) throw new Error("Unknown PNG filter");
  for (let x = 0; x < stride; x++) {
    const at = y * stride + x, left = x >= 4 ? pixels[at - 4] : 0, up = y ? pixels[at - stride] : 0;
    const upperLeft = y && x >= 4 ? pixels[at - stride - 4] : 0;
    const predictor = [0, left, up, Math.floor((left + up) / 2), paeth(left, up, upperLeft)][filter];
    pixels[at] = (raw[y * (stride + 1) + 1 + x] + predictor) & 255;
  }
}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const alpha=pixels[(y*width+x)*4+3];
  if(alpha===0)transparentPixels++;
  if(alpha>1){visible=true;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
}
if (!visible) throw new Error("PNG is fully transparent");
if(transparentPixels/(width*height)<0.01)throw new Error("PNG must retain a transparent background around the character");
const intakePath = "game-assets/catalog/yanzen-a01-production-intake.json";
const intake = existsSync(intakePath) ? JSON.parse(readFileSync(intakePath, "utf8")) : { schemaVersion: 1, characterId: "A01", candidates: [] };
if (intake.candidates.some(item => item.sha256 === sha256(bytes))) throw new Error("Identical artwork is already assigned to another A01 frame");
const idHash = sha256(Buffer.from(assetId));
const attempt = intake.candidates.filter(item => item.assetId === assetId).length + 1;
const candidatePath = `game-assets/candidates/characters/A01-v2/individual/${idHash.slice(0, 24)}-v${String(attempt).padStart(2,"0")}.png`;
if (existsSync(candidatePath)) throw new Error("Candidate destination already exists; generated work will not be overwritten");
const absoluteTarget = resolve(candidatePath);
if (!absoluteTarget.startsWith(resolve("game-assets/candidates") + sep)) throw new Error("Candidate destination escaped A01 candidate storage");
mkdirSync(dirname(absoluteTarget), { recursive: true });
writeFileSync(absoluteTarget, bytes, { flag: "wx" });
const stagedAt = new Date().toISOString();
for (const previous of intake.candidates.filter(item => item.assetId === assetId && item.status === "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING")) {
  previous.status = "SUPERSEDED_BY_NEWER_CANDIDATE";
  previous.supersededAt = stagedAt;
  previous.supersededBy = candidatePath;
}
intake.candidates.push({ assetId, category: entry.category, action: entry.action, direction: entry.direction,
  frameIndex: entry.frameIndex, itemId: entry.itemId, state: entry.state, attempt, sourcePath: candidatePath, sha256: sha256(bytes), gitBlobSha: createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"),
  sourceCanvasSize: [width,height], sourceAlphaBounds: [minX,minY,maxX+1,maxY+1],
  targetCanvasSize: entry.canvasSize, footAnchor: entry.footAnchor, attachmentAnchor: entry.attachmentAnchor, status: "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING",
  runtimeApproved: false, stagedAt });
writeFileSync(intakePath, JSON.stringify(intake, null, 2) + "\n", "utf8");
entry.status = "STAGED_CANDIDATE_QA_PENDING";
entry.runtimeApproved = false;
entry.candidatePath = candidatePath;
entry.candidateSHA256 = sha256(bytes);
entry.sourceSHA256 = entry.candidateSHA256;
if (entry.runtimeSHA256) {
  entry.existingRuntimeSHA256 ??= entry.runtimeSHA256;
  delete entry.runtimeSHA256;
}
entry.sourceCanvasSize = [width, height];
entry.sourceAlphaBounds = [minX, minY, maxX + 1, maxY + 1];
const catalogPath = entry.category === "consumption-item-state"
  ? "game-assets/catalog/yanzen-a01-consumables-plan.json"
  : "game-assets/catalog/yanzen-identity-v2-plan.json";
writeFileSync(catalogPath, JSON.stringify(entry.category === "consumption-item-state" ? consumablesPlan : plan, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ assetId, path: candidatePath, sha256: sha256(bytes), canvasSize: entry.canvasSize,
  sourceCanvasSize:[width,height],sourceAlphaBounds:[minX,minY,maxX+1,maxY+1],targetCanvasSize:entry.canvasSize,
  status: "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING", runtimeChanged: false }, null, 2));
