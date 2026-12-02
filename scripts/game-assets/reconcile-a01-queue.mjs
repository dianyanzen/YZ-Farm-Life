#!/usr/bin/env node
/** Reconcile A01 production plan statuses with current files without admitting art. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { expectedMotionSlots } from "./motion-frame-contract.mjs";
import { applyCandidateMetadata } from "./a01-candidate-metadata.mjs";

const planPath = "game-assets/catalog/yanzen-identity-v2-plan.json";
const plan = JSON.parse(readFileSync(planPath, "utf8"));
const consumablesPath = "game-assets/catalog/yanzen-a01-consumables-plan.json";
const consumables = JSON.parse(readFileSync(consumablesPath, "utf8"));
const intakePath = "game-assets/catalog/yanzen-a01-production-intake.json";
const sha = path => createHash("sha256").update(readFileSync(path)).digest("hex");
const intake = existsSync(intakePath)
  ? JSON.parse(readFileSync(intakePath, "utf8")) : { schemaVersion: 1, characterId: "A01", candidates: [] };
const intakeCandidates = intake.candidates;
if (process.argv.includes("--write")) {
  const stagedAt = new Date().toISOString();
  for (const assetId of new Set(intakeCandidates.map(item => item.assetId))) {
    const pending = intakeCandidates.filter(item => item.assetId === assetId && item.status === "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING")
      .sort((a, b) => a.attempt - b.attempt);
    const latest = pending.at(-1);
    if (!latest) continue;
    for (const previous of pending.slice(0, -1)) {
      previous.status = "SUPERSEDED_BY_NEWER_CANDIDATE";
      previous.supersededAt ??= stagedAt;
      previous.supersededBy ??= latest.sourcePath;
    }
    const entry = [...plan.entries, ...consumables.entries].find(item => item.assetId === assetId);
    if (entry) applyCandidateMetadata(entry, latest);
  }
  writeFileSync(intakePath, JSON.stringify(intake, null, 2) + "\n", "utf8");
  writeFileSync(consumablesPath, JSON.stringify(consumables, null, 2) + "\n", "utf8");
}
const activeById = new Map();
for (const candidate of intakeCandidates.filter(item => item.status === "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING")) {
  if (activeById.has(candidate.assetId)) throw new Error("Ambiguous pending candidate: " + candidate.assetId);
  if (!existsSync(candidate.sourcePath) || sha(candidate.sourcePath) !== candidate.sha256) throw new Error("Missing or changed candidate: " + candidate.assetId);
  activeById.set(candidate.assetId, candidate);
}
const generated = new Set(intakeCandidates
  .filter(item => item.status === "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING").map(item => item.assetId));
const rejected = new Set(intakeCandidates.filter(item => item.status === "VISUAL_QA_REJECTED").map(item => item.assetId));
const pilotSlots = new Map(expectedMotionSlots().filter(slot => slot.ownerId === "legacy:A01").map(slot => [slot.assetId, slot]));
const motionRequired = plan.entries.filter(entry => entry.category === "motion").length;
const activityRequired = plan.entries.filter(entry => entry.category === "activity-body").length;
const activeProductionIds = new Set(plan.entries.filter(entry => ["motion", "activity-body"].includes(entry.category)).map(entry => entry.assetId));
const result = { productionRequired: { basic: 12, walk: 24, run: 24, weight: 24, activityBody: activityRequired, total: motionRequired + activityRequired },
  motion: { total: 0, existingCandidates: 0, missing: 0 }, activityBody: { total: 0, legacyPresent: 0, missing: 0 },
  props: { total: 0, present: 0 }, staged: [...generated].filter(id => activeProductionIds.has(id)).length, errors: [] };
for (const entry of plan.entries ?? []) {
  if (entry.category === "motion") {
    result.motion.total++;
    const slot = pilotSlots.get(entry.assetId);
    const sourceExists = !!slot && existsSync(slot.sourceFile), runtimeExists = !!slot && existsSync(slot.runtimeFile);
    entry.existingSourceFile = slot?.sourceFile ?? entry.existingSourceFile;
    entry.existingRuntimeFile = slot?.runtimeFile ?? entry.existingRuntimeFile;
    entry.status = sourceExists && runtimeExists ? "EXISTING_CANDIDATE_QA_PENDING" : "ARTWORK_NOT_AVAILABLE";
    if (sourceExists && runtimeExists) {
      result.motion.existingCandidates++;
      entry.existingSourceSHA256 = sha(slot.sourceFile); entry.existingRuntimeSHA256 = sha(slot.runtimeFile);
      if (entry.existingSourceSHA256 !== entry.existingRuntimeSHA256) result.errors.push({ assetId: entry.assetId, issue: "master/runtime bytes differ" });
      const image = readFileSync(slot.runtimeFile);
      const w = image.readUInt32BE(16), h = image.readUInt32BE(20);
      if (w !== slot.canvasSize[0] || h !== slot.canvasSize[1]) result.errors.push({ assetId: entry.assetId, issue: "runtime dimension mismatch" });
    } else result.motion.missing++;
    if (generated.has(entry.assetId)) {
      applyCandidateMetadata(entry, activeById.get(entry.assetId));
      delete entry.runtimeSHA256; // legacy evidence has its own fields; no promoted export yet
    }
    else if (rejected.has(entry.assetId)) entry.status = "REJECTED_CANDIDATE_REGEN_REQUIRED";
  } else if (entry.category === "activity-body") {
    result.activityBody.total++;
    const source = entry.existingSourceFile, runtime = entry.existingRuntimeFile;
    const sourceExists = !!source && existsSync(source), runtimeExists = !!runtime && existsSync(runtime);
    entry.status = sourceExists && runtimeExists ? "LEGACY_FRAME_ART_REVIEW_PENDING" : "ARTWORK_NOT_AVAILABLE";
    if (sourceExists && runtimeExists) {
      result.activityBody.legacyPresent++;
      entry.existingSourceSHA256 = sha(source); entry.existingRuntimeSHA256 = sha(runtime);
      if (entry.existingSourceSHA256 !== entry.existingRuntimeSHA256) result.errors.push({ assetId: entry.assetId, issue: "legacy source/runtime bytes differ" });
    } else result.activityBody.missing++;
    if (generated.has(entry.assetId)) {
      applyCandidateMetadata(entry, activeById.get(entry.assetId));
      delete entry.runtimeSHA256; // legacy evidence has its own fields; no promoted export yet
    }
    else if (rejected.has(entry.assetId)) entry.status = "REJECTED_CANDIDATE_REGEN_REQUIRED";
  } else if (entry.category === "activity-prop") {
    result.props.total++;
    const path = entry.existingRuntimeFile;
    if (path && existsSync(path)) {
      result.props.present++;
      entry.status = "EXISTING_PROP_VISUAL_AND_ATTACHMENT_REVIEW_PENDING";
      entry.runtimeSHA256 = sha(path);
    } else entry.status = "PROP_BINARY_NOT_AVAILABLE";
  } else if (entry.category === "avatar") {
    entry.status = "NO_ACTIVE_CONSUMER_FOUND_BY_CODE_AUDIT";
  }
}
// Pending authored candidates and admitted source/runtime pairs are different stages.
// Active intake bytes have already been checked above. Do not infer approval here.
const coverageFor = entries => {
  const staged = entries.filter(entry => activeById.has(entry.assetId)).length;
  return { required: entries.length, staged, missing: entries.length - staged };
};
result.candidateCoverage = {
  motion: coverageFor(plan.entries.filter(entry => entry.category === "motion")),
  activityBody: coverageFor(plan.entries.filter(entry => entry.category === "activity-body")),
  consumables: coverageFor(consumables.entries),
};
result.coverageSemantics = {
  motion: "existingCandidates/missing count canonical source/runtime file pairs, not authored intake",
  activityBody: "legacyPresent/missing count existing source/runtime file pairs, not authored intake",
  candidateCoverage: "hash-verified pending intake only; does not establish visual approval or production admission",
};
if (process.argv.includes("--write")) {
  plan.lastProductionQueueReconciliation = { at: new Date().toISOString(), ...result,
    artisticallyApprovedFrames: 0, runtimePromotedFrames: 0 };
  writeFileSync(planPath, JSON.stringify(plan, null, 2) + "\n", "utf8");
}
console.log(JSON.stringify(result, null, 2));
if (result.errors.length) process.exitCode = 1;
