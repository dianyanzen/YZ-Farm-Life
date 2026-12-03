import test from "node:test";
import assert from "node:assert/strict";
import {buildReport,compareCatalogToTree} from "../scripts/game-assets/audit-asset-provenance.mjs";
const cols=["path","gitBlobSha","mediaKind","sourceLicense"];
const hash="a".repeat(40);
const catalog=rows=>({columns:cols,rows,baseCommit:"test"});
const run=rows=>buildReport(catalog(rows),{assets:[]},{records:[]});
test("duplicate bytes are candidates, never an automatic grant",()=>{
 const r=run([["a",hash,"image","project-original-artwork"],["b",hash,"image","origin-needs-record"]]);
 assert.equal(r.summary.exactBlobCandidates.rows,1);
 assert.equal(r.summary.pendingRows,1);
 assert.equal(r.summary.rightsApprovedByThisReport,0);
 assert.equal(r.entries[0].redistributionApproval,"NOT_ESTABLISHED_BY_THIS_REPORT");
});
test("conflicting labels are preserved and flagged",()=>{
 const r=run([["a",hash,"image","CC0-1.0"],["b",hash,"image","project-original-artwork"]]);
 assert.equal(r.summary.conflictingLabelGroups,1);
});
test("invalid hash and duplicate paths are rejected",()=>{
 assert.throws(()=>run([["a","bad","image","origin-needs-record"]]));
 assert.throws(()=>run([["a",hash,"image","origin-needs-record"],["a",hash,"image","origin-needs-record"]]));
});
test("tree check identifies stale or missing catalog rows",()=>{
 const c=catalog([["a",hash,"image","origin-needs-record"],["b",hash,"image","origin-needs-record"]]);
 const r=compareCatalogToTree(c,"100644 blob "+("b".repeat(40))+"\ta\0");
 assert.deepEqual(r.missing,["b"]);assert.deepEqual(r.mismatched,["a"]);
});
