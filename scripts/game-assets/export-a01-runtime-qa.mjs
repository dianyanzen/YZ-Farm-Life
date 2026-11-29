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
  const contactX = (minX + maxX) / 2;
  // Scale the full source canvas uniformly. Padding stays in the transform,
  // and the canvas is positioned so no visible source pixels are clipped.
  const scale = anchor
    ? Math.min(w / (maxX - minX), 29 / (maxY - minY),
      anchor[0] / (contactX - minX), (w - anchor[0]) / (maxX - contactX),
      anchor[1] / (maxY - minY))
    : Math.min(w / width, h / height);
  const x0 = anchor ? anchor[0] - contactX * scale : (w - width * scale) / 2;
  const y0 = anchor ? anchor[1] - maxY * scale : (h - height * scale) / 2;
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
  if (anchor && visibleBottom !== anchor[1]) throw new Error(`Foot contact mismatch: ${key}`);
  const png = await sharp(pixels, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  await writeFile(`${output}/${key}.png`, png);
  records.push({ key, path, sha256: hash, size, anchor, scale, visibleBottom, sourceBounds: [minX, minY, maxX, maxY] });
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
