import assert from "node:assert/strict";
import fs from "node:fs";
import { audit, flood, inspectSpatialAsset, routeTo } from "./audit-spatial.mjs";

const contract = JSON.parse(fs.readFileSync(new URL("./banana-spatial-contract.json", import.meta.url)));
assert.deepEqual(inspectSpatialAsset(contract), []);
assert.ok(inspectSpatialAsset({...contract, worldScale: [0, 1]}).includes("INVALID_SCALE"));
assert.ok(inspectSpatialAsset({...contract, orientation: "cardinal", rotationDegrees: 45}).includes("INVALID_CARDINAL_ORIENTATION"));
assert.ok(inspectSpatialAsset({...contract, collisionPolygon: contract.visualBounds}).includes("CANOPY_USED_AS_COLLISION_REVIEW_REQUIRED"));
assert.ok(inspectSpatialAsset({...contract, collisionPolygon: [[0, 0], [1, 1], [0, 1], [1, 0]]}).includes("SELF_INTERSECTION_COLLISIONPOLYGON"));
const disconnected = flood(3, 3, (x) => x === 1, [0, 1]);
assert.equal(routeTo(disconnected, [2, 1]), null);
assert.equal(routeTo(disconnected, [0, 0]).length, 2);

const {report} = await audit();
assert.equal(report.legacy.farmPlots, 48);
assert.equal(report.legacy.plotsWithReachableApproach, 48);
assert.ok(report.legacy.routes.every(r => r.reachable));
const expectedActions = {home: "door", shed: "door", nursery: "nursery", faucet: "irrigate", feeder: "feed-chicken", nest: "collect-eggs"};
for (const r of report.legacy.routes) assert.equal(r.actualActionContext, expectedActions[r.id]);
assert.equal(report.hdFixture.audit.reachablePlots, 48);
assert.equal(report.hdFixture.audit.targets, 13);
assert.equal(report.hdFixture.audit.overlaps, 0);
assert.equal(report.hdFixture.footpath.conflicts.length, 0);
assert.equal(report.legacy.objectsWithMeasuredCanvas, report.legacy.objectInstances);
console.log(JSON.stringify({status: "PASS_SOURCE_NAVIGATION_AND_NEGATIVE_VALIDATOR_CHECKS", limits: "Not browser input, continuous motion, visual approval or gameplay release QA", legacyRoutes: 6, legacyPlots: 48, hdTargets: 13, hdPlots: 48}, null, 2));
