import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [bundle] = process.argv.slice(2);
assert.ok(bundle, 'Usage: node apply-waterways.mjs <PSL-02 review bundle>');
const entry = join(bundle, 'lab', 'psl02', 'index.html');
let page = readFileSync(entry, 'utf8');
const eol = page.includes('\r\n') ? '\r\n' : '\n';

function replaceOnce(marker, value) {
  assert.equal(page.split(marker).length, 2, 'Expected exactly one source marker: ' + marker);
  page = page.replace(marker, () => value.replaceAll('\n', eol));
}

replaceOnce('ctx.globalAlpha=.65;ctx.fillStyle=artMaterial("grass"', 'ctx.globalAlpha=.52;ctx.fillStyle=artMaterial("grass"');
replaceOnce('pattern.setTransform(new DOMMatrix([normalized?1/(MW*4):.25,0,0,normalized?1/(MH*4):.25,0,0]))',
  'const scale=name==="grass"?.35:.25;pattern.setTransform(new DOMMatrix([normalized?1/(MW*4):scale,0,0,normalized?1/(MH*4):scale,0,0]))');
const start = 'function curve(c,w,color,dash=[]){ctx.save();ctx.scale(MW,MH);ctx.beginPath();ctx.moveTo(...c[0]);ctx.bezierCurveTo(...c[1],...c[2],...c[3]);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.stroke();ctx.restore()}';
replaceOnce(start, `function curve(c,w,color,dash=[],continueAtWorldEdge=false){
  ctx.save();ctx.scale(MW,MH);ctx.beginPath();
  if(continueAtWorldEdge){
   const [start,control]=c;
   ctx.moveTo(start[0]+(start[0]-control[0])*.35,start[1]+(start[1]-control[1])*.35);
   ctx.lineTo(...start);
  }else ctx.moveTo(...c[0]);
  ctx.bezierCurveTo(...c[1],...c[2],...c[3]);
  if(continueAtWorldEdge){
   const [, ,control,end]=c;
   ctx.lineTo(end[0]+(end[0]-control[0])*.35,end[1]+(end[1]-control[1])*.35);
  }
  ctx.lineWidth=w;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.stroke();ctx.restore();
 }`);
const fixture = 'curve(D.water,.14,"#66884b");curve(D.water,.124,artMaterial("bank","#a0ac77",true));curve(D.water,.108,"#456f70");curve(D.water,.10,artMaterial("water","#508b96",true));curve(D.water,.075,"#65a3a8");ctx.save();ctx.lineDashOffset=-ambientTime*.006;curve(D.water,.0025,"#a7d1c6aa",[.016,.039]);ctx.restore();paintRoadSurfaces(D.roads);curve(D.deck,.095,"#796a4c");curve(D.deck,.083,"#b3a27b");curve(D.deck,.068,"#c7b38a");curve(D.deck,.002,"#806c4d66",[.004,.012]);for(const r of D.roads.slice(0,2))curve(r.c,.0025,"#e1d8b1b0",[.018,.012]);';
replaceOnce(fixture, `
 curve(D.water,.14,"#719052",[],true);
 curve(D.water,.13,artMaterial("bank","#a0ac77",true),[],true);
 curve(D.water,.111,"#336b68",[],true);
 curve(D.water,.101,artMaterial("water","#508b96",true),[],true);
 paintRoadSurfaces(D.roads);
 for(const road of D.roads.slice(0,2))curve(road.c,.0025,"#e1d8b198",[.018,.012]);
 curve(D.deck,.095,"#665d49");
 curve(D.deck,.086,"#a49774");
 curve(D.deck,.077,artMaterial("bridge","#c7b38a",true));
`);
new Function(page.match(/<script>([\s\S]+)<\/script>/)[1]);
writeFileSync(entry, page);
console.log(JSON.stringify({status:'PSL02_WATERWAYS_APPLIED',entry}));

