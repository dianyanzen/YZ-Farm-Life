import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source = file => readFileSync(file,"utf8").replaceAll("\r\n","\n");
const lab = source("experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html");
const bridge = source("scripts/deploy/psl02-game-runtime-bridge.js");
const builder = source("scripts/deploy/build-psl02-game-runtime.mjs");
const between = (s,a,b) => {
  const start=s.indexOf(a), end=s.indexOf(b,start);
  assert.ok(start>=0 && end>start,a);
  return s.slice(start,end);
};
// Run the canonical Lab route and tap motion with the actual authenticated patch.
// Use a small bounded floor to force the same corridor and detour every run.
const patch=between(builder,'html=replaceOnce(html,"x+=(a-x)*fraction;', 'const bridge = actors');
const replace=between(builder,'function replaceOnce(', 'function replaceRepeated(');
const patched=new Function("assert","html",replace+patch+"return html")(assert,lab);
const simulation=new Function("assert",`
  const TILE=20, FOOT_OFFSET=8, motionFrames=new Map([["loaded",true]]);
  const lowMotion={matches:false}, sharedActors={stepDuration:200};
  let scheduledResidents=[], walkers=[], pos={x:1,y:1},runtimePaused=false;
  let queue=[],pending=null,autoRun=false,s={x:1,y:1},gameMenu={open:false},corridor=false;
  const blocked=(x,y)=>x<0||x>8||y<0||y>6||(corridor&&y!==2);
  const staticGroundAt=()=>true, groundAt=(x,y)=>!occupiedByResident(x,y);
  ${between(lab,"const dirs=",", counts=")};
  const DIR=dirs;
  ${between(lab,"function route(","function selfTest(")}
  const core={route,blocked};
  ${between(lab,"const feet=","const center=")}
  const center=()=>feet(pos.x,pos.y);
  ${between(patched,"function segmentClear(","function slideStep(")}
  ${between(patched,"function updateWalk(","// The character is the sole camera target")}
  ${between(patched,"function cancel()","\n")}
  ${between(bridge,"function directionFromCore(","function directionToCore(")}
  ${between(bridge,"function nearStep(","function drawPlayerMotion(")}
  const goal=(x,y,id="C08",dir="down")=>({id,x,y,dir});
  const schedule=(...goals)=>{scheduledResidents=goals;syncWalkers()};
  const run=n=>{for(let i=0;i<n;i++){
    drawResidents(20);
    assert.equal(occupiedByResident(...center()),false,"player overlap");
    for(const w of walkers)for(const o of walkers)if(w!==o)
      assert.equal(residentBlocks(o,w.px??w.x,w.py??w.y),false,"resident overlap");
  }};

  schedule(goal(2,2));
  schedule(goal(3,2));
  run(2);
  assert.equal(walkers[0].px,2.2);
  assert.equal(occupiedByResident(...feet(2.6,2.4)),true);
  schedule(goal(4,2));
  assert.equal(walkers[0].px,2.2,"schedule change must not teleport");
  runtimePaused=true;run(10);runtimePaused=false;
  assert.equal(walkers[0].px,2.2);
  run(19);
  assert.ok(residentAt(4,2));
  assert.equal(walkers[0].dir,"down");

  pos={x:3,y:2};
  schedule(goal(2,2));
  run(50);
  assert.ok(residentAt(2,2),"walk around a player in the shortest path");
  corridor=true;
  schedule(goal(4,2));
  run(24);
  assert.equal(walkers[0].x,2);
  assert.equal(residentAt(2,2),undefined,"no interaction at stale coordinates");
  pos={x:3,y:1};
  run(42);
  assert.ok(residentAt(4,2),"resume when corridor clears");
  corridor=false;

  schedule();
  pos={x:3,y:3};
  schedule(goal(3,3));
  run(10);
  assert.equal(residentAt(3,3),undefined);
  pos={x:1,y:1};run(35);
  assert.ok(residentAt(3,3),"recover from spawn on the player");
  schedule(goal(3,3),goal(5,3,"C01"));
  schedule(goal(5,3),goal(3,3,"C01"));
  run(65);
  assert.equal(residentAt(5,3)?.id,"C08");
  assert.equal(residentAt(3,3)?.id,"C01");

  schedule();
  pos={x:1,y:3};
  queue=[feet(7,3)];pending={x:7,y:3};
  schedule(goal(3,3));
  updateWalk(920,null,false);
  assert.deepEqual(pos,{x:1,y:3},"cannot tunnel through an actor");
  assert.equal(queue.length,0);
  assert.equal(pending,null);
  schedule();
  queue=[feet(7,3)];
  updateWalk(920,null,false);
  assert.equal(pos.x,5);
`);
simulation(assert);
console.log("PASS HD moving reservations, pause, detour, retry, spawn, crossing and queued tap collision");
