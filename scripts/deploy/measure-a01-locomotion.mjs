// Actual browser playback in the existing lab, fixed 200 logical px, no network.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '@playwright/test';
import ts from 'typescript';
import {execFileSync} from 'node:child_process';
const output=resolve(process.argv[2]||'tmp/locomotion-calibration');mkdirSync(output,{recursive:true});
const report=JSON.parse(readFileSync(join(output,'calibration.json')));
const base='game-assets/candidates/characters/A01-v3/20261204/pilot25';
const manifestBytes=execFileSync('git',['show','HEAD:'+base+'/manifest.json']);
assert.deepEqual(JSON.parse(readFileSync(base+'/manifest.json')),JSON.parse(manifestBytes));
assert.equal(createHash('sha256').update(manifestBytes).digest('hex'),'711c7e6221c4bba4ebc56fd9443a60a06c07eab3808899251e5a83bac5703cfd');
const manifest=JSON.parse(manifestBytes);const images={};
for(const f of manifest.frames){const bytes=readFileSync(base+'/'+f.file);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);images[f.file]='data:image/png;base64,'+bytes.toString('base64');}
const executablePath=process.env.CHROMIUM_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser=await chromium.launch({headless:true,executablePath});const results=[];
try{
for(const [device,width,height] of [['desktop',1280,900],['mobile',390,844]]){
 const context=await browser.newContext({viewport:{width,height},isMobile:device==='mobile',deviceScaleFactor:1,recordVideo:{dir:join(output,'video'),size:{width,height}}});
 const page=await context.newPage();const errors=[];const outbound=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>{outbound.push(r.request().url());return r.abort()});
 await page.setContent('<!doctype html><meta charset="utf-8"><title>PSL-02 locomotion measurement fixture</title><body></body>');
 await page.addScriptTag({content:ts.transpileModule(readFileSync('src/lib/game/walking.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText.replace('Object.defineProperty(exports,','Object.defineProperty(window.walkingExports={},').replaceAll('exports.','window.walkingExports.')});
 await page.addScriptTag({content:readFileSync('experiments/pasirluyu-hd-vertical-slice/locomotion-calibration.mjs','utf8').replace('export function','window.calibratedPhase = function')});
 const measured=await page.evaluate(async({report,images})=>{
  const loaded={};for(const [key,url] of Object.entries(images)){const im=new Image();im.src=url;await im.decode();loaded[key]=im}
  const section=document.createElement('section');section.style='position:fixed;inset:0;background:#eee;color:#111;overflow:auto;z-index:99999';document.body.append(section);
  section.innerHTML='<h2>A01 ContactIK — 200 px — experimental</h2><p>Kecepatan gameplay tetap; bukan FootLock / belum disetujui.</p><canvas id="calibration" width="340" height="1160"></canvas><pre id="measurement"></pre>';
  const canvas=section.querySelector('canvas'),ctx=canvas.getContext('2d');const rows=[];
  for(const name of ['Walking','Running'])for(const direction of ['right','front']){
   const clip=report.clips[name],stepMs=name==='Walking'?window.walkingExports.STEP_MS:window.walkingExports.RUN_STEP_MS;
   const modes=['existing','source','distance','calibrated'];const stats=modes.map(mode=>({mode,slips:[],skipped:0,lastIndex:null,lastFoot:null,lastContact:false,lastCycle:null}));
   const walk=new window.walkingExports.WalkPath({x:0,y:0,dir:'right'});let target=0;let start=null,last=null;const intervals=[];
   await new Promise(resolve=>{function tick(now){
    if(start===null){start=last=now;requestAnimationFrame(tick);return}
    const dt=now-last;last=now;intervals.push(dt);walk.advance(dt,false,stepMs,()=>target<10?{x:++target,y:0,dir:'right'}:undefined);
    const distance=walk.distance*20;ctx.fillStyle='#e9eadb';ctx.fillRect(0,0,340,1160);
    for(let i=0;i<modes.length;i++){
     const stat=stats[i],mode=modes[i],phase=window.calibratedPhase({distancePx:distance,elapsedSeconds:(now-start)/1000,duration:clip.duration,strideGroundPx:clip.fittedStrideGroundPx,direction,mode,legacyStridePx:name==='Walking'?27:36});
     const count=mode==='existing'?6:8,index=Math.floor(phase*count),slot=mode==='existing'?Math.floor((index%6)*8/6):index%8;
     if(stat.lastIndex!==null)stat.skipped+=Math.max(0,index-stat.lastIndex-1);stat.lastIndex=index;
     const sample=clip.samples[Math.round(slot/8*240)],projection=direction==='front'?Math.sin(25*Math.PI/180):1;
     const axis=direction==='front'?1:0;const y=i*280+55;
     ctx.strokeStyle='#aaa';ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(235,y);ctx.stroke();ctx.fillStyle='#222';ctx.fillText(mode+' '+name+' '+direction,5,y-34);
     const file='A01-'+name.toLowerCase()+'-'+direction+'-'+String(slot).padStart(2,'0')+'.png';const im=loaded[file],scale=29/331;
     // Both screen axes retain actual logical-pixel travel; no direction-dependent resize.
     const x=direction==='front'?70:35+distance,py=direction==='front'?y+distance:y;

     ctx.drawImage(im,x-256*scale,py-448*scale,512*scale,512*scale);
     const foot=distance+sample.feet[0][2]*report.logicalPixelsPerModelUnit*projection;
     const contact=sample.heights[0]<=.02,cycle=Math.floor(phase);
     if(contact&&stat.lastContact&&cycle===stat.lastCycle)stat.slips.push(Math.abs(foot-stat.lastFoot));
     stat.lastFoot=foot;stat.lastContact=contact;stat.lastCycle=cycle;stat.phase=phase;
    }
    section.querySelector('pre').textContent=distance.toFixed(3)+' / 200 logical px';
    if(distance>=200-1e-8){resolve()}else requestAnimationFrame(tick)
   }requestAnimationFrame(tick)});
   for(const s of stats)rows.push({clip:name,direction,mode:s.mode,distancePx:walk.distance*20,elapsedSeconds:(last-start)/1000,cycles:s.phase,cyclesPerSecond:s.phase/((last-start)/1000),skippedPoseSlots:s.skipped,contactProxyIncrementMeanPx:s.slips.length?s.slips.reduce((a,b)=>a+b,0)/s.slips.length:null,contactProxyIncrementMaxPx:s.slips.length?Math.max(...s.slips):null,contactPairs:s.slips.length,meanFrameMs:intervals.reduce((a,b)=>a+b,0)/intervals.length,maxFrameMs:Math.max(...intervals)});
  }
  return rows;
 },{report,images});
 await page.locator('#calibration').screenshot({path:join(output,device+'.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);assert.ok(measured.every(r=>Math.abs(r.distancePx-200)<1e-6));results.push({device,viewport:{width,height},rows:measured,pageErrors:errors,outboundRequests:outbound});await context.close();
}
}finally{await browser.close()}
writeFileSync(join(output,'playback.json'),JSON.stringify({status:'EXPERIMENTAL_NOT_ADMITTED',sourceSHA256:report.sourceSHA256,results},null,2));console.log('Rendered desktop/mobile playback complete; evidence '+output);
