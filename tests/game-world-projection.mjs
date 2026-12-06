import assert from "node:assert/strict";
import { cameraOrigin,screenFraction,pickWorldTile,pickCanvasTile } from "../src/lib/game/world-projection.mjs";
const legacy={width:32,height:16,tile:20},hd={width:48,height:24,tile:40};
const view={width:300,height:200};
let count=0;
for(const x of [0,1,12,12.25,30,31])for(const y of [0,1,10,10.75,14,15]){
  const expected={x:Math.round(Math.min(640-view.width,Math.max(0,(x+.5)*20-view.width/2))),y:Math.round(Math.min(320-view.height,Math.max(0,(y+.5)*20-view.height/2)))};
  assert.deepEqual(cameraOrigin(legacy,view,{x,y}),expected);count++;
}
assert.deepEqual(cameraOrigin(legacy,view,{x:0,y:0},{x:250,y:200}),{x:100,y:100});count++;
for(const [grid,size] of [[legacy,view],[hd,{width:640,height:360}],[hd,{width:360,height:480}]]){
  for(const camera of [{x:0,y:0},{x:12.5,y:10.25},{x:grid.width-1,y:grid.height-1}]){
    const origin=cameraOrigin(grid,size,camera);
    const bounds={left:13,top:27,width:size.width*1.5,height:size.height*1.5+80};
    const fraction=screenFraction(bounds,{x:13+size.width*.75,y:27+40+size.height*.75},size);
    assert.deepEqual(fraction,{x:.5,y:.5});count++;
    assert.deepEqual(pickCanvasTile(grid,size,origin,fraction),pickWorldTile(grid,{x:origin.x+size.width/2,y:origin.y+size.height/2}));count++;
    assert.equal(screenFraction(bounds,{x:bounds.left+10,y:bounds.top+1},size),null);count++;
  }
}
assert.deepEqual(cameraOrigin(hd,{width:2000,height:1000},{x:1,y:1}),{x:-40,y:-20});count++;
assert.equal(pickWorldTile(hd,{x:-.01,y:0}),null);count++;
assert.equal(pickWorldTile(hd,{x:1920,y:0}),null);count++;
assert.equal(pickWorldTile(hd,{x:0,y:960}),null);count++;
assert.equal(pickWorldTile(hd,{x:NaN,y:0}),null);count++;
assert.equal(screenFraction({left:0,top:0,width:0,height:100},{x:0,y:0}),null);count++;
assert.equal(screenFraction({left:0,top:0,width:100,height:100},{x:100,y:50}),null);count++;
assert.deepEqual(screenFraction({left:5,top:10,width:200,height:100},{x:105,y:60}),{x:.5,y:.5});count++;
console.log(`PASS: ${count} shared camera and pointer projection checks (legacy and HD fixtures)`);
