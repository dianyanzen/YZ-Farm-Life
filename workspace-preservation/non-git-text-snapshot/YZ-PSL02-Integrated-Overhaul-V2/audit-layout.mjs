import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const input=process.argv[2],output=process.argv[3];
const html=readFileSync(input,'utf8');
const code=html.match(/const core=\(function core\(\)\{[\s\S]*?\}\)\(\);/u)[0];
const core=Function(code+'return core;')();
const {D,W,H,T}=core;
const sha=createHash('sha256').update(code).digest('hex');
assert.equal(sha,'d765f8fbf55f6f225680996c18642c3ffb2defdeaba869f0013a467494876c08');
const baseline=core.audit();
assert.deepEqual(baseline,{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:814});
const waterAt=(curve,t)=>curve[0].map((_,i)=>(1-t)**3*curve[0][i]+3*(1-t)**2*t*curve[1][i]+3*(1-t)*t*t*curve[2][i]+t**3*curve[3][i]);
const samples=curve=>Array.from({length:1001},(_,i)=>waterAt(curve,i/1000));
const water=samples(D.water),deck=samples(D.deck);
const within=(points,x,y,r)=>points.some(([a,b])=>Math.hypot(x-a,y-b)<=r);
let wetMask=0,deckTiles=0,blockedWet=0,boundary=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(x===0||x===W-1||y===0||y===H-1){assert(core.blocked(x,y));boundary++;}
  if(!within(water,(x+.5)/W,(y+.5)/H,.07))continue;
  wetMask++;
  if(core.blocked(x,y)){blockedWet++;continue;}
  assert(within(deck,(x+.5)/W,(y+.5)/H,.0475));
  deckTiles++;
}
let city=core.initial();
const route=core.route(city,[D.targets.warung]);
assert(route);
const crossings=[];
for(const direction of route){
 city=core.move(city,direction);
 if(within(water,(city.x+.5)/W,(city.y+.5)/H,.07))crossings.push([city.x,city.y]);
}
assert.deepEqual([city.x,city.y],D.targets.warung);
assert(crossings.length>0);
const approaches=Object.fromEntries(Object.entries(D.targets).map(([name,point])=>{
 const steps=core.route(core.initial(),[point]);
 assert(steps);return [name,{point,steps:steps.length}];
}));
const clearances=D.roads.slice(2).map((road,index)=>{
 let minimum=Infinity;
 for(const [x,y] of samples(road.c))for(const [a,b] of water)minimum=Math.min(minimum,Math.sqrt((x-a)**2+(y-b)**2));
 return {side:index===0?'north':'south',sampledCenterlineDistance:minimum,pilotEnvelopeClearance:minimum-road.w/2-.07};
});
assert(clearances.every(r=>r.pilotEnvelopeClearance>0));
let irrigate={...core.initial(),x:9,y:12,dir:'right',plots:{'2,8':{wet:false,stage:1},'2,9':{wet:false,stage:-1}}};
irrigate=core.action(irrigate,'irrigation');
assert(irrigate.irrigation&&irrigate.plots['2,8'].wet&&!irrigate.plots['2,9'].wet);
assert(!core.action(irrigate,'irrigation').irrigation);
writeFileSync(output,JSON.stringify({
 status:'GAME_GEOMETRY_PASS',sourceCommit:'5bd896744b8daa3b5d725f10c731a68c127c4b4e',
 runtimeCoreSha256:sha,dimensions:[W*T,H*T],audit:baseline,lockedBoundaryCells:boundary,
 approaches,river:{ports:[D.water[0],D.water.at(-1)],wetMask,blockedWet,deckTiles},farmToWarung:{steps:route.length,crossings},
 neighborhoodRoads:clearances,pilotIrrigationToggle:'PASS',physicalChecks:'REVIEW_REQUIRED: elevation, intake, gravity/pump sizing, drainage outlet, setbacks, structure and approaches'
},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({baseline,wetMask,deckTiles,boundary,crossings,clearances,routeSteps:route.length}));

