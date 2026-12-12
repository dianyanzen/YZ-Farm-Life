import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {transformSync} from 'esbuild';
import assert from 'node:assert/strict';

const {code}=transformSync(readFileSync('src/lib/game/walking.ts','utf8'),{loader:'ts',format:'esm'});
const {WalkPath,STEP_MS,RUN_STEP_MS}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const registry=JSON.parse(readFileSync('game-assets/catalog/a01-v3-scale-registry-pilot.json','utf8'));
const pilot=JSON.parse(readFileSync('game-assets/candidates/characters/A01-v3/20261204/pilot25/manifest.json','utf8'));
const {logicalTilePx,cameraElevationDeg}=registry.coordinateSystems;
const travelTiles=10;
const results=[];
for(const [clip, stepMs, stridePx] of [['Walking',STEP_MS,17.357843],['Running',RUN_STEP_MS,36]]){
 const sourceSeconds=pilot.durations[clip];
 const slots=new Set(pilot.frames.filter(f=>f.clip===clip && f.direction==='front').map(f=>f.index)).size;
 const durationSeconds=travelTiles*stepMs/1000;
 const distancePx=travelTiles*logicalTilePx;
 for(const refreshHz of [30,60,120]){
  const path=new WalkPath({x:0,y:0,dir:'right'});
  let target=0, elapsed=0, lastSource=0, lastDistance=0, sourceSkipped=0, distanceSkipped=0;
  const next=()=>target<travelTiles?{x:++target,y:0,dir:'right'}:undefined;
  while(elapsed<durationSeconds*1000-1e-7){
   const dt=Math.min(1000/refreshHz,durationSeconds*1000-elapsed);
   path.advance(dt,false,stepMs,next);
   elapsed+=dt;
   const sourceSlot=Math.floor(elapsed/1000/sourceSeconds*slots);
   const distanceSlot=Math.floor(path.distance*logicalTilePx/stridePx*slots);
   sourceSkipped+=Math.max(0,sourceSlot-lastSource-1);
   distanceSkipped+=Math.max(0,distanceSlot-lastDistance-1);
   lastSource=sourceSlot;
   lastDistance=distanceSlot;
  }
  assert.ok(Math.abs(path.distance-travelTiles)<1e-8);
  results.push({clip,refreshHz,distancePx,durationSeconds,speedPxPerSecond:distancePx/durationSeconds,
   sourceSeconds,documentedCorrectedStridePx:stridePx,sourceTimeImpliedStridePx:sourceSeconds*distancePx/durationSeconds,
   sourceCycles:durationSeconds/sourceSeconds,distanceCycles:distancePx/stridePx,
   playbackMultiplier:sourceSeconds*distancePx/durationSeconds/stridePx,slots,sourceSkipped,distanceSkipped});
 }
}
const report={status:'ANALYTICAL_COMPARISON_ONLY',cameraElevationDeg,standingLogicalPx:registry.character.standingLogicalPx,
 logicalTilePx,results,limitations:[
 'WalkPath is the actual runtime interpolation; closed-form timing and discrete phase-slot sampling do not render a sprite.',
 'Corrected stride distances are from A01_V3_POST_MERGE_ANIMATION_QA.md; source durations and frame counts are from the tracked ContactIK pilot.',
 'The projected stride at source timing is a consistency requirement; it is not a measured biological stride or a physical slip result.',
 'No gameplay speed or asset admission was changed.'
 ]};
writeFileSync(join(process.env.YZ_QUALITY_EVIDENCE,'runtime-cadence.json'), JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(results.filter(r=>r.refreshHz===60)));
