import test from "node:test";
import assert from "node:assert/strict";
import { auditHdIntake } from "./audit-psl02-hd-intake.mjs";

const fixture=()=>{
 const d={objects:[["nursery","Nursery",15,1,1,1,"service"],["shed","Shed",10,1,3,3,"building"]],farms:[[2,8,8,3],[2,12,6,4]],spawn:[9,6],targets:Object.fromEntries(Array.from({length:13},(_,i)=>["t"+i,[i+1,7]]))};
 const html="const D="+JSON.stringify(d)+";\nconst reviewScenery="+JSON.stringify([["yard-fence",8,.88]])+";";
 const row={owner:"nursery",id:"FRM-09",sourceRef:"a".repeat(40),path:"game-assets/candidates/nursery.png",sha256:"b".repeat(64),canvas:[100,100],bounds:[10,20,90,80],maxW:18,maxH:17,at:null};
 const plan={schemaVersion:1,world:{tiles:[48,24],worldTile:40,internalTile:20,bodyWorld:58},rows:[row]};
 return {html,plan,row};
};
test("maps ground anchor, world scale and uncovered owner",()=>{
 const {html,plan}=fixture(),r=auditHdIntake(plan,html);
 assert.equal(r.status,"METADATA_PASS_REVIEW_REQUIRED");
 assert.deepEqual(r.rows[0].anchorWorld,[620,80]);
 assert.deepEqual(r.rows[0].displayWorld,[36,27]);
 assert.deepEqual(r.uncoveredSceneOwners,["shed"]);
 assert.equal(r.scene.farmCount,48);
});
test("rejects duplicate owner, ID, path and bytes",()=>{
 const {html,plan,row}=fixture();plan.rows.push({...row});
 assert.equal(auditHdIntake(plan,html).status,"FAIL");
 assert.equal(auditHdIntake(plan,html).errors.length,4);
});
test("rejects out-of-bounds alpha box and traversal",()=>{
 const {html,plan,row}=fixture();row.bounds=[0,0,101,100];row.path="game-assets/masters/../bad.png";
 assert.equal(auditHdIntake(plan,html).status,"FAIL");
});
test("scenery on locked edge is review-only, not approval",()=>{
 const {html,plan,row}=fixture();row.owner="yard-fence";
 const r=auditHdIntake(plan,html);
 assert.equal(r.status,"METADATA_PASS_REVIEW_REQUIRED");
 assert.ok(r.rows[0].flags.includes("LOCKED_EDGE_REVIEW"));
});
test("explicit scenery cannot lie outside world",()=>{
 const {html,plan,row}=fixture();row.owner="new";row.at=[48,1];
 assert.equal(auditHdIntake(plan,html).status,"FAIL");
});
test("rejects non-literal or duplicate scene source without executing it",()=>{
 const {html,plan}=fixture();
 assert.throws(()=>auditHdIntake(plan,html+"\nconst D={};"));
 assert.throws(()=>auditHdIntake(plan,"const D=doSomething();\nconst reviewScenery=[];"));
});
test("invalid pilot scale fails closed",()=>{
 const {html,plan}=fixture();plan.world.bodyWorld=29;
 assert.throws(()=>auditHdIntake(plan,html));
});
