import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const catalog = async name => JSON.parse(await readFile(`game-assets/catalog/${name}.json`, "utf8"));
const [plan, items, intake, masters] = await Promise.all([
  catalog("yanzen-identity-v2-plan"), catalog("yanzen-a01-consumables-plan"),
  catalog("yanzen-a01-production-intake"), catalog("yanzen-identity-v2-batch-003"),
]);
const output = "tmp/a01-runtime-qa";
await mkdir(output, { recursive: true });
const records = [];
// Source pixel density measured on standing references at each production
// resolution. All poses in a cohort retain the same source-to-world factor.
const standingReferenceHeight = {
  "1086x1448": 1407, // neutral basic/down
  "1248x1888": 1856, // standing eat/down entry pose
  "1024x1536": 1514, // full-standing canonical body-front master, alpha > 50
};
const canonicalHeight = 29;
async function exportImage(key, path, expected, size, anchor) {
  const source = await readFile(path);
  if (source.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error(`Expected PNG: ${path}`);
  const hash = createHash("sha256").update(source).digest("hex");
  if (hash !== expected) throw new Error(`Source hash mismatch: ${path}`);
  const { info, data } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] <= 50) continue;
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + 1); maxY = Math.max(maxY, y + 1);
  }
  if (minX >= maxX || minY >= maxY) throw new Error(`Empty artwork: ${path}`);
  const [w, h] = size;
  const referenceHeight = standingReferenceHeight[`${width}x${height}`];
  if (anchor && !referenceHeight) throw new Error(`Uncalibrated source resolution: ${path}`);
  const scale = anchor ? canonicalHeight / referenceHeight : Math.min(w / width, h / height);
  // Sleep-2 v02 uses the flank against the mattress as its contact. The
  // boot tips sit below that point in projection and are not the pivot.
  const reclining = key === "sleep-down-2";
  if (reclining && hash !== "48946d23af31807bacaf91c25391e29778ad55137d14e70727ea3109de8ccc25") {
    throw new Error("Sleep-2 contact needs recalibration for the changed PNG");
  }
  const sourceContact = reclining ? [490, 625] : [(minX + maxX) / 2, maxY];
  const targetContact = reclining ? [12, 14] : anchor;
  const x0 = targetContact ? targetContact[0] - sourceContact[0] * scale : (w - width * scale) / 2;
  const y0 = targetContact ? targetContact[1] - sourceContact[1] * scale : (h - height * scale) / 2;
  if (x0 + minX * scale < -0.5 || x0 + maxX * scale > w + 0.5 ||
      y0 + minY * scale < -0.5 || y0 + maxY * scale > h + 0.5) {
    throw new Error(`Visible pixels exceed target canvas at canonical scale: ${key}`);
  }
  const pixels = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.floor((x + 0.5 - x0) / scale);
    const sy = Math.floor((y + 0.5 - y0) / scale);
    if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;
    const offset = (sy * width + sx) * 4;
    data.copy(pixels, (y * w + x) * 4, offset, offset + 4);
  }
  let visibleBottom = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] > 50) visibleBottom = Math.floor(i / 4 / w) + 1;
  }
  if (!visibleBottom) throw new Error(`Invisible export: ${key}`);
  if (anchor && !reclining && Math.abs(visibleBottom - anchor[1]) > 1) throw new Error(`Foot contact mismatch: ${key}`);
  const png = await sharp(pixels, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  await writeFile(`${output}/${key}.png`, png);
  records.push({ key, path, sha256: hash, size, anchor: targetContact, scale, visibleBottom,
    contactKind: reclining ? "mattress" : key.startsWith("sit-") ? "uncalibrated-sitting" : anchor ? "standing-baseline" : null,
    sourceContact: targetContact ? sourceContact : null, sourceBounds: [minX, minY, maxX, maxY] });
}
const frames = plan.entries.filter(e => ["motion", "activity-body"].includes(e.category));
if (frames.length !== 185 || items.entries.length !== 12) throw new Error("Unexpected A01 inventory");
for (const entry of [...frames, ...items.entries]) {
  const pending = intake.candidates.filter(c => c.assetId === entry.assetId &&
    c.status === "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING" && c.runtimeApproved === false);
  if (pending.length !== 1) throw new Error(`Expected one QA candidate: ${entry.assetId}`);
  const [candidate] = pending;
  const key = entry.itemId ? `item-${entry.itemId}-${entry.state}`
    : `${entry.action}-${entry.direction}-${entry.frameIndex}`;
  await exportImage(key, candidate.sourcePath, candidate.sha256, entry.canvasSize, entry.footAnchor);
}
for (const master of masters.files.filter(m => !m.status.startsWith("SUPERSEDED"))) {
  await exportImage(`portrait-${master.filename.slice(0, -4)}`, master.path, master.sha256, [256, 256]);
}
if (new Set(records.map(r => r.key)).size !== records.length) throw new Error("Duplicate export keys");
await writeFile(`${output}/manifest.json`, JSON.stringify(records, null, 2) + "\n");
console.log(`A01 QA exports: ${frames.length} body frames, ${items.entries.length} item states, ${masters.files.length} portrait sources`);
