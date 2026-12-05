#!/usr/bin/env node
import { sha256Bytes as hash } from "./asset-hash.mjs";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { expectedMotionSlots, inspectMotionPixels } from "./motion-frame-contract.mjs";
import { decodeMotionPng } from "./motion-png.mjs";

const catalog = JSON.parse(await readFile("game-assets/catalog/npc-motion-candidates.json", "utf8"));
const slots = expectedMotionSlots().filter(slot => slot.ownerId !== "legacy:A01");
if (slots.length !== 60 || catalog.candidates.length !== 60) {
  throw new Error(`Expected 60 NPC slots/candidates, got ${slots.length}/${catalog.candidates.length}`);
}

const sourceHashes = new Map(), exportFingerprints = new Map(), results = [];
for (const slot of slots) {
  const matches = catalog.candidates.filter(row => row.assetId === slot.assetId);
  if (matches.length !== 1) throw new Error(`${slot.assetId}: expected one candidate, got ${matches.length}`);
  const [row] = matches;
  if (row.status !== "TECHNICAL_CANDIDATE_VISUAL_QA_PENDING" || row.runtimeApproved !== false) {
    throw new Error(`${slot.assetId}: candidate must remain non-production pending visual QA`);
  }
  if (row.ownerId !== slot.ownerId || row.action !== slot.action || row.direction !== slot.direction ||
      row.frameIndex !== slot.frameIndex || JSON.stringify(row.targetCanvasSize) !== JSON.stringify(slot.canvasSize) ||
      JSON.stringify(row.footAnchor) !== JSON.stringify(slot.footAnchor)) {
    throw new Error(`${slot.assetId}: catalog metadata does not match motion contract`);
  }
  const source = await readFile(row.sourcePath);
  if (hash(source) !== row.sha256) throw new Error(`${slot.assetId}: source hash mismatch`);
  if (sourceHashes.has(row.sha256)) throw new Error(`${slot.assetId}: duplicate HD source with ${sourceHashes.get(row.sha256)}`);
  sourceHashes.set(row.sha256, slot.assetId);
  const meta = await sharp(source).metadata();
  if (JSON.stringify([meta.width, meta.height]) !== JSON.stringify(row.sourceCanvasSize) || meta.hasAlpha !== true) {
    throw new Error(`${slot.assetId}: source dimensions/alpha mismatch`);
  }

  const key = `npc-${slot.ownerId.slice(7).toLowerCase()}-basic-${slot.direction}-${slot.frameIndex}`;
  const qa = await readFile(`tmp/a01-runtime-qa/${key}.png`);
  if (hash(qa) !== row.qaExportSHA256) throw new Error(`${slot.assetId}: QA export hash mismatch`);
  const decoded = decodeMotionPng(qa, slot);
  const inspection = inspectMotionPixels(slot, decoded.width, decoded.height, decoded.rgba);
  if (inspection.errors.length) throw new Error(`${slot.assetId}: ${inspection.errors.join("; ")}`);
  if (JSON.stringify(inspection.bbox) !== JSON.stringify(row.qaBounds)) throw new Error(`${slot.assetId}: stale QA bounds`);
  const fingerprint = hash(Buffer.concat([Buffer.from(inspection.visibleSize.join("x") + ":"), Buffer.from(inspection.visible)]));
  if (exportFingerprints.has(fingerprint)) throw new Error(`${slot.assetId}: duplicate runtime pixels with ${exportFingerprints.get(fingerprint)}`);
  exportFingerprints.set(fingerprint, slot.assetId);
  results.push({ assetId: slot.assetId, sourcePath: row.sourcePath, qaBounds: row.qaBounds,
    status: "TECHNICAL_CANDIDATE_PASS_VISUAL_APPROVAL_PENDING" });
}
const ownerScales = [...new Set(catalog.candidates.map(row => row.ownerId))].map(ownerId => {
  const scales = catalog.candidates.filter(row => row.ownerId === ownerId).map(row => row.scale);
  if (!scales.every(scale => Number.isFinite(scale) && scale > 0)) throw new Error(`${ownerId}: invalid source scale`);
  const minimum = Math.min(...scales), maximum = Math.max(...scales);
  return { ownerId, minimum, maximum, ratio: maximum / minimum,
    status: maximum - minimum <= 1e-12 ? "FIXED_SCALE" : "PER_FRAME_SCALE_REVIEW_REQUIRED" };
});
const scaleBlocked = ownerScales.filter(row => row.status !== "FIXED_SCALE").length;
if (process.argv.includes("--admission") && scaleBlocked) process.exitCode = 1;
console.log(JSON.stringify({ scaleBlocked, ownerScales, expected: 60, technicalCandidatePass: results.length, blocked: 0,
  productionApproved: 0, scope: "Five complete independent NPC owner packs; QA exports only", results }, null, 2));
