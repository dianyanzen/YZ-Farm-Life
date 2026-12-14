import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';

const mod={exports:{}};
new Function('module',buildSync({stdin:{resolveDir:process.cwd(),contents:
  "export * from './src/lib/game/model'; export {planTapRoute} from './src/lib/game/tap-navigation'"},
  bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text)(mod);
const {homeBlocked,planTapRoute,movePlayer,getActionContext,newGame,safeLoad}=mod.exports;
const layout=JSON.parse(readFileSync('src/lib/game/yanzen-room-layout.json'));
const {minX,maxX,minY,maxY}=layout.bounds;
const keys=new Set();
for(const location of ['home','shed']){
  const solid=new Map();
  const targets=[[12,13,'door'],...(location==='home'?[[9,7,'sleep'],[14,9,'inspect'],[15,7,'inspect']]:[[9,7,'storage']])];
  for(const item of layout[location]){
    const {x,y,width,height,depth,key,tiles}=item;
    assert(!keys.has(key),key); keys.add(key);
    assert(x>=150 && x+width<=350 && y>=62 && y+height<=292 && width>0 && height>0,key);
    if(!tiles.length)continue;
    assert.equal(depth,y+height,key);
    assert(Math.abs((x+width/2)/20-.5-tiles.reduce((s,t)=>s+t[0],0)/tiles.length)<.51,key);
    assert.equal(Math.floor((depth-1)/20),Math.max(...tiles.map(t=>t[1])),key);
    for(const [a,b] of tiles){
      assert(!solid.has(a+','+b),key);
      solid.set(a+','+b,key);
      assert(homeBlocked(a,b,location),key);
    }
  }
  const original={...newGame(),location,hdPosition:{x:3,y:5,dir:'up'}};
  let routes=0;
  for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++){
    const state={...original,player:{x,y,dir:'up'}};
    const restored=safeLoad(state);
    assert(restored && !homeBlocked(restored.player.x,restored.player.y,location));
    for(const key of ['coins','hdPosition','bonds','day','plots','carriedTools','storedTools'])
      assert.deepEqual(restored[key],state[key],key);
    if(homeBlocked(x,y,location))continue;
    assert.deepEqual(restored.player,state.player);
    for(const [tx,ty,kind] of targets){
      const route=planTapRoute(state,tx,ty);
      assert(route?.interact,location+' '+[x,y,tx,ty]);
      let cursor=state;
      for(const dir of route.steps){
        const next=movePlayer(cursor,dir);
        assert.equal(Math.abs(next.player.x-cursor.player.x)+Math.abs(next.player.y-cursor.player.y),1);
        assert.equal(next.location,location);
        cursor=next;
      }
      assert.equal(getActionContext({...cursor,player:{...cursor.player,dir:route.face}}).kind,kind);
      routes++;
    }
  }
  console.log('PASS',location,solid.size,'solid tiles,',routes,'routes, all save positions');
}
