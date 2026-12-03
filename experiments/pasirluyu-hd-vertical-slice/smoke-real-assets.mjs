import assert from 'node:assert/strict';
import {readFile, realpath, mkdir, copyFile, writeFile} from 'node:fs/promises';
import {resolve, dirname, relative, isAbsolute, sep, join, basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const root=fileURLToPath(new URL('../../',import.meta.url));
assert.ok(process.argv.length===3||process.argv.length===4,
 'Usage: node experiments/pasirluyu-hd-vertical-slice/smoke-real-assets.mjs <new-external-report-directory> [frame-folder]');
const requested=resolve(process.argv[2]);
const out=join(await realpath(dirname(requested)),basename(requested));
const rel=relative(await realpath(root),out);
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Report must be outside checkout');
const frames=await realpath(process.argv[3]||join(root,'game-assets/candidates/characters/A01-v2/hd-2d/20261202'));
const mf=JSON.parse(await readFile(join(frames,'manifest.json'),'utf8'));
const hd=mf.frames.length===384;
assert.ok(hd||mf.frames.length===128,'Expected 128 legacy or 384 v0.9 frames');
assert.equal(new Set(mf.frames.map(r=>r.file)).size,mf.frames.length,'Unique manifest files');
const names=new Set(Object.entries({idle_9:8,walking:12,running:12}).flatMap(([clip,n])=>
 ['front','back','left','right'].flatMap(d=>Array.from({length:n},(_,i)=>'A01-'+clip+'-'+d+'-'+String(i).padStart(2,'0')+'.png'))));
const expected=hd?new Set([0,15,25].flatMap(e=>[...names].map(n=>'camera-'+String(e).padStart(2,'0')+'/'+n))):names;
assert.ok(mf.frames.every(r=>expected.has(r.file)),'Unexpected frame path');
await mkdir(out,{recursive:false});
const bad=join(out,'negative-incomplete');
await mkdir(bad);
await copyFile(join(frames,'manifest.json'),join(bad,'manifest.json'));
const result={scope:'Real PNG experimental Lab smoke; not production admission or visual approval',
 frameSet:hd?'v0.9 (camera 25)':'legacy v0.1',framesPerCamera:128,results:[],visualApproval:'PENDING'};
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
let failed=false;
try{
 for(const [label,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
  const page=await browser.newPage(options),errors=[],outbound=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))outbound.push(r.url())});
  try{
   await page.goto(new URL('./index.html',import.meta.url).href);
   await page.locator('#hd-camera').selectOption('25');
   const audit=await page.evaluate(()=>core.audit());
   assert.deepEqual(audit,{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:304});
   assert.equal(await page.evaluate(()=>core.D.source),'f3f7329749229964e0e0c6e3b0ab4dfc7cd51cfa');
   await page.locator('#files').setInputFiles(frames);
   await page.waitForFunction(()=>/128\/128 hash, dimensi, alpha bounds PASS/.test(document.getElementById('status').textContent),null,{timeout:120000});
   const loaded=await page.evaluate(()=>({size:imgs.size,label:loadedLabel,anchor:anchorY,body:bodyReference}));
   assert.equal(loaded.size,128);
   assert.equal(loaded.anchor,hd?448:480);
   assert.equal(loaded.body,hd?386:424.5);
   // Observe actual image draw calls, rather than just state labels.
   await page.evaluate(()=>{
    window.__yzDrawn=new Set();
    const keys=new Map([...imgs].map(([name,im])=>[im,name]));
    const original=ctx.drawImage.bind(ctx);
    ctx.drawImage=(im,...args)=>{if(keys.has(im))window.__yzDrawn.add(keys.get(im));return original(im,...args)};
   });
   await page.waitForFunction(()=>[...window.__yzDrawn].some(k=>k.includes('idle_9')));
   for(const [key,direction] of [['ArrowDown','front'],['ArrowUp','back'],['ArrowLeft','left'],['ArrowRight','right']]){
    for(const [clip,run] of [['walking',false],['running',true]]){
     await page.locator('#reset').click();
     await page.locator('#run').setChecked(run);
     await page.evaluate(()=>{document.activeElement?.blur();window.__yzDrawn.clear()});
     await page.keyboard.down(key);
     try{
      await page.waitForFunction(prefix=>[...window.__yzDrawn].filter(k=>k.startsWith(prefix)).length>=2,
        'A01-'+clip+'-'+direction+'-',{timeout:8000});
     }finally{await page.keyboard.up(key)}
    }
   }
   if(label==='mobile'){
    await page.locator('#run').uncheck();
    await page.locator('#reset').click();
    await page.locator('[data-dir=right]').tap();
    await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('7,4'));
   }
   await page.locator('#scale').selectOption('58');
   await page.screenshot({path:join(out,label+'-loaded.png'),fullPage:true});
   await page.locator('#files').setInputFiles(bad);
   await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Gagal:'),null,{timeout:30000});
   assert.deepEqual(await page.evaluate(()=>({size:imgs.size,label:loadedLabel,anchor:anchorY,body:bodyReference})),loaded);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Horizontal overflow');
   assert.deepEqual(errors,[],'Browser errors');assert.deepEqual(outbound,[],'Outbound requests');
   result.results.push({device:label,status:'PASS',loaded,audit,walkRunDirections:4,invalidFolderRetainsFrames:true,outboundRequests:0});
   console.log(label+' real PNG import / idle / walk / run / invalid-folder retention PASS');
  }catch(error){
   failed=true;
   result.results.push({device:label,status:'FAIL',error:String(error.message),browserErrors:errors,outboundRequests:outbound.length});
   await page.screenshot({path:join(out,label+'-failure.png'),fullPage:true}).catch(()=>{});
   console.error(label+' FAIL: '+error.message);
  }finally{await page.close()}
 }
}finally{await browser.close()}
result.status=failed?'FAIL':'PASS';
await writeFile(join(out,'REAL-ASSET-SMOKE.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));
if(failed)process.exitCode=1;
