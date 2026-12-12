import {readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import assert from 'node:assert/strict';
const dir=process.env.YZ_MOTION_EVIDENCE;
const previous=JSON.parse(readFileSync('../YZ-Quality-Evidence-20261205-113331/runtime-cadence.json','utf8'));
const engine=readFileSync('src/lib/game/field-engine.ts','utf8');
const stride=engine.match(/stride=running\?([\d.]+):([\d.]+);/);
const slots=engine.match(/Math\.floor\(phase\*(\d+)\)%\1/);
assert.ok(stride&&slots);
const rows=[];
for(const x of previous.results.filter(row=>row.refreshHz===60)){
 const currentStride=Number(stride[x.clip==='Running'?1:2])*previous.logicalTilePx;
 const cyclesFor=stridePx=>x.distancePx/stridePx;
 const measured=(mode,stridePx,poseSlots)=>({mode,stridePx,cycles:cyclesFor(stridePx),
  cyclesPerSecond:x.speedPxPerSecond/stridePx,secondsPerCycle:stridePx/x.speedPxPerSecond,
  poseChangesPerSecond:poseSlots*x.speedPxPerSecond/stridePx,
  originalClipRate:x.sourceSeconds*x.speedPxPerSecond/stridePx});
 rows.push({clip:x.clip,distancePx:x.distancePx,elapsedSeconds:x.durationSeconds,
  modes:[measured('current runtime distance phase',currentStride,Number(slots[1])),
  measured('original source clip clock',x.sourceTimeImpliedStridePx,x.slots),
  {...measured('documented corrected distance phase',x.documentedCorrectedStridePx,x.slots),
   simulatedSkippedAt60Hz:x.distanceSkipped}],
  exactPostMergeRendered:'BLOCKED_PACKAGE_NOT_RECOVERED'});
}
writeFileSync(join(dir,'cadence-readiness.json'),JSON.stringify({scope:'Deterministic comparison from prior WalkPath samples and current field-engine constants. No new rendering, physical contact, joint or performance claims.',rows},null,2)+'\n');
console.log(JSON.stringify(rows));