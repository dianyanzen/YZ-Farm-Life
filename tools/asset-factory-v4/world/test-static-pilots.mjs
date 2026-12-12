import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { inspectSpatialAsset } from "./audit-spatial.mjs";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../../..");
const pilots = JSON.parse(fs.readFileSync(path.join(here, "existing-static-pilots.json")));
const report = JSON.parse(fs.readFileSync(path.join(root, "docs/3d/ASSET_PLACEMENT_AUDIT.json")));
for (const asset of pilots.candidates) {
  const bytes = fs.readFileSync(path.join(root, asset.sourceFile));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sourceSha256);
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], asset.sourceCanvas);
  assert.deepEqual(inspectSpatialAsset(asset), []);
  const source = report.legacy.objects.find(o => o.instanceId === asset.sourceInstanceId);
  assert.equal(source.assetId, asset.sourceRuntimeKey);
  assert.deepEqual(source.groundAnchor, asset.groundAnchor);
  assert.deepEqual(source.worldScale, asset.worldScale);
  assert.deepEqual(source.visualRect, asset.visualBounds);
  assert.equal(source.depth, asset.depth);
  assert.equal(asset.collisionPolygon, null);
  assert.equal(asset.ownerApproved, false);
}
console.log(JSON.stringify({status: "PASS_EXACT_SOURCE_STATIC_CONTRACTS", candidates: pilots.candidates.map(p => p.assetId), limits: "Runtime registry integration must be measured separately; registration of existing bytes is not an artistic improvement."}, null, 2));
