#!/usr/bin/env node
/** Verify the exact A01 identity-v2 master binaries and optionally reconcile metadata. */
import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { inflateSync } from "node:zlib";

const batches = [
  "game-assets/catalog/yanzen-identity-v2-batch-001.json",
  "game-assets/catalog/yanzen-identity-v2-batch-003.json",
];
const planPath = "game-assets/catalog/yanzen-identity-v2-plan.json";
const write = process.argv.includes("--write");
const strict = process.argv.includes("--strict") || process.argv.includes("--write");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const signature = "89504e470d0a1a0a";

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
const paeth = (a, b, c) => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

function decodeRgbaPng(bytes) {
  if (bytes.length > 24 * 1024 * 1024 || bytes.subarray(0, 8).toString("hex") !== signature) {
    throw new Error("invalid PNG signature or file exceeds 24 MiB");
  }
  let width, height, seenHeader = false, ended = false;
  const data = [];
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const size = bytes.readUInt32BE(offset), end = offset + 12 + size;
    if (end > bytes.length) throw new Error("truncated PNG chunk");
    const name = bytes.toString("ascii", offset + 4, offset + 8);
    const chunk = bytes.subarray(offset + 8, offset + 8 + size);
    if (crc32(bytes.subarray(offset + 4, offset + 8 + size)) !== bytes.readUInt32BE(offset + 8 + size)) {
      throw new Error("PNG CRC mismatch in " + name);
    }
    if (!seenHeader && name !== "IHDR") throw new Error("IHDR is not the first chunk");
    if (name === "IHDR") {
      if (seenHeader || size !== 13) throw new Error("invalid IHDR");
      seenHeader = true;
      width = chunk.readUInt32BE(0); height = chunk.readUInt32BE(4);
      if (!width || !height || width > 4096 || height > 4096 || chunk[8] !== 8 || chunk[9] !== 6 ||
          chunk[10] !== 0 || chunk[11] !== 0 || chunk[12] !== 0) {
        throw new Error("expected noninterlaced 8-bit RGBA PNG, maximum dimension 4096");
      }
    } else if (["acTL", "fcTL", "fdAT"].includes(name)) {
      throw new Error("animated PNG is not a single master image");
    } else if (name === "IDAT") data.push(chunk);
    else if (name === "IEND") {
      if (size || end !== bytes.length) throw new Error("invalid IEND or trailing bytes");
      ended = true; break;
    }
    offset = end;
  }
  if (!ended || !data.length) throw new Error("incomplete PNG");
  const stride = width * 4, expected = (stride + 1) * height;
  const raw = inflateSync(Buffer.concat(data), { maxOutputLength: expected });
  if (raw.length !== expected) throw new Error("invalid decoded scanline length");
  const rgba = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (filter > 4) throw new Error("unknown PNG scanline filter " + filter);
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x;
      const left = x >= 4 ? rgba[at - 4] : 0;
      const up = y ? rgba[at - stride] : 0;
      const upperLeft = y && x >= 4 ? rgba[at - stride - 4] : 0;
      const predictor = [0, left, up, Math.floor((left + up) / 2), paeth(left, up, upperLeft)][filter];
      rgba[at] = (raw[y * (stride + 1) + 1 + x] + predictor) & 255;
    }
  }
  let left = width, top = height, right = -1, bottom = -1, alpha0 = 0, alpha255 = 0, alphaEdgeNonzero = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const alpha = rgba[(y * width + x) * 4 + 3];
    if (alpha === 0) alpha0++;
    if (alpha === 255) alpha255++;
    if ((x === 0 || y === 0 || x === width - 1 || y === height - 1) && alpha > 0) alphaEdgeNonzero++;
    if (alpha > 1) { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); }
  }
  return {
    width, height,
    alphaBoundsThresholdGreaterThanOne: right < 0 ? null : [left, top, right + 1, bottom + 1],
    alphaZeroPixels: alpha0,
    alpha255Pixels: alpha255,
    alphaEdgeNonzeroPixels: alphaEdgeNonzero,
  };
}

const report = { expected: 15, verified: 0, errors: [], masters: [], visualQA: "NOT REVIEWED BY OWNER" };
const manifests = batches.map(path => ({ path, json: JSON.parse(readFileSync(path, "utf8")) }));
const seen = new Set();
for (const { path: manifestPath, json: manifest } of manifests) {
  let changed = false;
  for (const file of manifest.files ?? []) {
    if (file.status === "SUPERSEDED_LOCAL_CANDIDATE") continue;
    const relativePath = file.path;
    try {
      if (seen.has(relativePath)) throw new Error("duplicate manifest path");
      seen.add(relativePath);
      if (!/^game-assets\/masters\/characters\/A01\/identity-v2\/(?:expressions\/)?[a-z-]+\.png$/.test(relativePath)) {
        throw new Error("path is outside the A01 identity-v2 master allowlist");
      }
      if (!existsSync(relativePath) || lstatSync(relativePath).isSymbolicLink()) throw new Error("master is missing or a symlink");
      const bytes = readFileSync(relativePath), inspection = decodeRgbaPng(bytes);
      const gitBlobSha = execFileSync("git", ["hash-object", "--", relativePath], { encoding: "utf8" }).trim();
      const digest = sha(bytes);
      const declaredSize = file.bytes;
      const declaredDimensions = file.width && file.height ? [file.width, file.height] : file.targetCanvas;
      if (!write && declaredSize !== bytes.length) throw new Error(`byte size mismatch: declared ${declaredSize}, found ${bytes.length}`);
      if (file.gitBlobSha !== gitBlobSha) throw new Error(`Git blob SHA mismatch: declared ${file.gitBlobSha}, found ${gitBlobSha}`);
      if (!write && declaredDimensions && (declaredDimensions[0] !== inspection.width || declaredDimensions[1] !== inspection.height)) {
        throw new Error(`dimension mismatch: declared ${declaredDimensions.join("x")}, found ${inspection.width}x${inspection.height}`);
      }
      if (file.sha256 && file.sha256 !== digest) throw new Error("declared SHA-256 mismatch");
      const exact = {
        sha256: digest, width: inspection.width, height: inspection.height,
        alphaBoundsThresholdGreaterThanOne: inspection.alphaBoundsThresholdGreaterThanOne,
        format: "PNG RGBA8", binaryVerified: true, gitBlobShaVerified: true,
      };
      if (write) {
        for (const [key, value] of Object.entries(exact)) file[key] = value;
        file.binaryAudit = { checkedAt: new Date().toISOString(), bytes: bytes.length,
          sha256: digest, gitBlobSha, dimensions: [inspection.width, inspection.height] };
        changed = true;
      }
      report.verified++;
      report.masters.push({ assetId: file.assetId ?? file.role + ":" + file.filename, path: relativePath,
        bytes: bytes.length, gitBlobSha, ...exact, ...inspection });
    } catch (error) {
      report.errors.push({ path: relativePath, error: String(error.message ?? error) });
    }
  }
  if (write && changed) {
    manifest.lastBinaryAudit = { checkedAt: new Date().toISOString(), expected: report.expected,
      verified: report.verified, visualQA: report.visualQA, errors: report.errors.length };
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  }
}

const plan = JSON.parse(readFileSync(planPath, "utf8"));
if (write) {
  const byPath = new Map(report.masters.map(master => [master.path, master]));
  for (const entry of plan.entries ?? []) {
    const sourcePath = entry.proposedSourceFile ?? entry.path;
    const master = byPath.get(sourcePath);
    if (!master) continue;
    entry.sha256 = master.sha256;
    entry.canvasSize = [master.width, master.height];
    entry.alphaBoundsThresholdGreaterThanOne = master.alphaBoundsThresholdGreaterThanOne;
    entry.binaryVerified = true;
    entry.gitBlobShaVerified = true;
  }
  plan.lastMasterBinaryAudit = { checkedAt: new Date().toISOString(), expected: report.expected,
    verified: report.verified, visualQA: report.visualQA, errors: report.errors.length };
  writeFileSync(planPath, JSON.stringify(plan, null, 2) + "\n", "utf8");
} else {
  for (const entry of plan.entries ?? []) {
    const sourcePath = entry.proposedSourceFile ?? entry.path;
    const master = report.masters.find(item => item.path === sourcePath);
    if (!master) continue;
    if (entry.sha256 && entry.sha256 !== master.sha256) report.errors.push({ path: sourcePath, error: "plan SHA-256 mismatch" });
    if (entry.binaryVerified === true && entry.sha256 !== master.sha256) report.errors.push({ path: sourcePath, error: "plan binaryVerified claim mismatch" });
  }
}
report.complete = report.verified === report.expected && report.errors.length === 0;
console.log(JSON.stringify(report, null, 2));
if (strict && !report.complete) process.exitCode = 1;
