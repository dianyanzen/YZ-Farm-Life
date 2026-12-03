import assert from 'node:assert/strict';
import {readFile, realpath, mkdir, copyFile, writeFile} from 'node:fs/promises';
import {resolve, dirname, relative, isAbsolute, sep, join, basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {statSync} from 'node:fs';

const root=fileURLToPath(new URL('../../',import.meta.url));
assert.ok(process.argv.length===3||process.argv.length===4,
 'Usage: node experiments/pasirluyu-hd-vertical-slice/smoke-real-assets.mjs <new-external-report-directory> [frame-folder]');
const requested=resolve(process.argv[2]);
const out=join(await realpath(dirname(requested)),basename(requested));
const rel=relative(await realpath(root),out);
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Report must be outside checkout');
const frames=await realpath(process.argv[3]||join(root,'game-assets/candidates/characters/A01-v2/hd-2d/20261202'));
const mfBytes=await readFile(join(frames,'manifest.json'));
const mf=JSON.parse(mfBytes.toString('utf8'));
const contact=createHash('sha256').update(mfBytes).digest('hex')==='d3d778c69576420ac35be57d1a896faacd89b725915a56815b064be1ae053953';
const hd=mf.frames.length===384, modern=hd||contact;
assert.ok(hd||mf.frames.length===128,'Expected 128 legacy/contact or 384 v0.9 frames');
assert.equal(new Set(mf.frames.map(r=>r.file)).size,mf.frames.length,'Unique manifest files');
const names=new Set(Object.entries({idle_9:8,walking:12,running:12}).flatMap(([clip,n])=>
 ['front','back','left','right'].flatMap(d=>Array.from({length:n},(_,i)=>'A01-'+clip+'-'+d+'-'+String(i).padStart(2,'0')+'.png'))));
const expected=modern?new Set((contact?[25]:[0,15,25]).flatMap(e=>[...names].map(n=>'camera-'+String(e).padStart(2,'0')+'/'+n))):names;
assert.ok(mf.frames.every(r=>expected.has(r.file)),'Unexpected frame path');
await mkdir(out,{recursive:false});
const bad=join(out,'negative-incomplete');
await mkdir(bad);
await copyFile(join(frames,'manifest.json'),join(bad,'manifest.json'));
const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
const registry=JSON.parse(html.match(/const ENVIRONMENT_ASSETS=(\[[^\n]+\]);/)[1]);
assert.equal(registry.length,22);
assert.equal(new Set(registry.map(r=>r.path)).size,22);
assert.equal(new Set(registry.map(r=>r.blob)).size,22);
const environmentFolder=join(out,'environment-22');
const badEnv=join(out,'negative-environment');
await mkdir(environmentFolder);await mkdir(badEnv);
for(const r of registry){
 assert.match(r.path,/^(locations|tiles)\/[a-zA-Z0-9_./-]+\.png$/);assert.ok(!r.path.split('/').includes('..'));
 const source=join(root,'public/game/assets',r.path),target=join(environmentFolder,r.path);
 const raw=await readFile(source);const blob=createHash('sha1').update('blob '+raw.length+String.fromCharCode(0)).update(raw).digest('hex');
 assert.equal(blob,r.blob,'Source Git blob '+r.path);
 assert.equal(raw.readUInt32BE(16),r.w);assert.equal(raw.readUInt32BE(20),r.h);
 await mkdir(dirname(target),{recursive:true});await copyFile(source,target);
}
await copyFile(join(environmentFolder,registry[0].path),join(badEnv,'incomplete.png'));
const pilot=JSON.parse(html.match(/const GAIT_PILOT=(\[[^\n]+\]);/)[1]);
const pilotCommit=html.match(/const GAIT_EVIDENCE_COMMIT="([a-f0-9]{40})";/)[1];
const pilotPath=html.match(/const GAIT_EVIDENCE_PATH="(qa-evidence\/a01-gait-pilot\/[a-zA-Z0-9./-]+)";/)[1];
assert.equal(pilot.length,48);assert.equal(pilot.filter(r=>r.blocked).length,8);assert.equal(new Set(pilot.map(r=>r.file)).size,48);
const pilotFolder=join(out,'gait-pilot-48');await mkdir(pilotFolder);
for(const row of pilot){assert.match(row.file,/^A01-(walk|run)-(down|left|right|up)-frame-0[0-5]\.png$/);const bytes=execFileSync('git',['show',pilotCommit+':'+pilotPath+'/'+row.file],{cwd:root,maxBuffer:262144});assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);await writeFile(join(pilotFolder,row.file),bytes,{flag:'wx'})}
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const clean=execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim()==='';
const result={revision,clean,environmentSources:registry.length,scope:'Real PNG experimental Lab smoke; not production admission or visual approval',
 frameSet:contact?'contact-calibrated (camera 25)':hd?'v0.9 (camera 25)':'legacy v0.1',framesPerCamera:128,results:[],visualApproval:'PENDING'};
// Prefer an explicitly configured executable, then installed Windows Chrome/Edge,
 // then Playwright's managed browser. Never download or modify system configuration.
function selectBrowser(env,platform,isFile){
 if(env.CHROMIUM_PATH){
  if(!isAbsolute(env.CHROMIUM_PATH)||!isFile(env.CHROMIUM_PATH))throw Error('YZ_BROWSER_OVERRIDE_INVALID');
  return {source:'EXPLICIT',executablePath:env.CHROMIUM_PATH};
 }
 if(platform==='win32'){
  const candidates=[];
  for(const base of [env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA].filter(Boolean)){
   candidates.push(join(base,'Google','Chrome','Application','chrome.exe'),join(base,'Microsoft','Edge','Application','msedge.exe'));
  }
  const executablePath=candidates.find(isFile);
  if(executablePath)return {source:'SYSTEM_CHROMIUM',executablePath};
 }
 return {source:'PLAYWRIGHT_MANAGED'};
}
let browser;
try{
 const choice=selectBrowser(process.env,process.platform,path=>{try{return statSync(path).isFile()}catch{return false}});
 result.browserSource=choice.source;
 browser=await chromium.launch({headless:true,...(choice.executablePath?{executablePath:choice.executablePath}:{})});
}catch(error){
 const message=String(error.message);
 result.status='FAIL';
 result.browserDiagnostic=message.includes('YZ_BROWSER_OVERRIDE_INVALID')?'BROWSER_OVERRIDE_INVALID':message.includes("Executable doesn't exist")?'BROWSER_EXECUTABLE_MISSING':'BROWSER_LAUNCH_FAILED';
 result.results=['desktop','mobile'].map(device=>({device,status:'FAIL',stage:'browser-launch'}));
 await writeFile(join(out,'REAL-ASSET-SMOKE.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.error(message); // local logs only
 process.exit(1);
}
let failed=false;
try{
 for(const [label,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
  const page=await browser.newPage(options),errors=[],outbound=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))outbound.push(r.url())});
  let stage='navigate';
  try{
   await page.goto(new URL('./index.html',import.meta.url).href);
   await page.locator('#hd-camera').selectOption('25');
   stage='layout';
   const audit=await page.evaluate(()=>core.audit());
   assert.deepEqual(audit,{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:304});
   assert.equal(await page.evaluate(()=>core.D.source),'f3f7329749229964e0e0c6e3b0ab4dfc7cd51cfa');
   stage='animation-import';
   await page.locator('#files').setInputFiles(frames);
   await page.waitForFunction(()=>/128\/128 hash, dimensi, alpha bounds PASS/.test(document.getElementById('status').textContent),null,{timeout:120000});
   const loaded=await page.evaluate(()=>({size:imgs.size,label:loadedLabel,anchor:anchorY,body:bodyReference}));
   assert.equal(loaded.size,128);
   assert.equal(loaded.anchor,modern?448:480);
   assert.equal(loaded.body,contact?375:hd?386:424.5);
   if(contact)assert.equal(loaded.label,'contact-calibrated / kamera 25°');
   if(contact){
    // Unsupported camera selection must retain the verified set rather than silently rotate it.
    await page.locator('#hd-camera').selectOption('15');
    await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Gagal:'),null,{timeout:30000});
    assert.deepEqual(await page.evaluate(()=>({size:imgs.size,label:loadedLabel,anchor:anchorY,body:bodyReference})),loaded);
    await page.locator('#hd-camera').selectOption('25');
    await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('128/128 hash'),null,{timeout:120000});
   }
   stage='environment-import';
   await page.locator('#environment-files').setInputFiles(environmentFolder);
   await page.waitForFunction(()=>document.getElementById('environment-status').textContent.startsWith('22/22'),null,{timeout:60000});
   assert.equal(await page.evaluate(()=>environmentImages.size),22);
   assert.match(await page.locator('#camera-note').textContent(),modern?/Kamera aktual: 25/:/Legacy v0\.1/);
   // Observe actual image draw calls, rather than just state labels.
   stage='gait-import';
   await page.locator('#gait-files').setInputFiles(pilotFolder);
   await page.waitForFunction(()=>document.getElementById('gait-status').textContent.startsWith('48/48'),null,{timeout:60000});
   assert.equal(await page.evaluate(()=>gaitImages.size),48);
   assert.equal(await page.locator('#gait-preview').isEnabled(),!modern);
   stage='draw-observation';
   await page.evaluate(()=>{
    window.__yzDrawn=new Set();
    window.__yzEnvironment=new Set();
    window.__yzPilot=new Set();
    const pilotKeys=new Map([...gaitImages].map(([name,im])=>[im,name]));
    const keys=new Map([...imgs].map(([name,im])=>[im,name]));
    const envKeys=new Map([...environmentImages].map(([name,im])=>[im,name]));
    const original=ctx.drawImage.bind(ctx);
    ctx.drawImage=(im,...args)=>{if(keys.has(im))window.__yzDrawn.add(keys.get(im));if(pilotKeys.has(im)){if(args.length!==4)throw Error('Pilot crop prohibited');window.__yzPilot.add(pilotKeys.get(im))}if(envKeys.has(im)){if(args.length!==4)throw Error('Environment crop prohibited');window.__yzEnvironment.add(envKeys.get(im));}return original(im,...args)};
   });
   await page.waitForFunction(()=>[...window.__yzDrawn].some(k=>k.includes('idle_9')));
   await page.waitForFunction(()=>window.__yzEnvironment.size===22);
   stage='blueprint-toggle';
   await page.locator('#blueprint-only').check();
   await page.evaluate(()=>window.__yzEnvironment.clear());
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal(await page.evaluate(()=>window.__yzEnvironment.size),0);
   await page.locator('#blueprint-only').uncheck();await page.waitForFunction(()=>window.__yzEnvironment.size===22);
   stage='motion';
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
   stage='gait-preview';
   if(!modern){
    await page.locator('#gait-preview').check();
    for(const [key,direction] of [['ArrowDown','down'],['ArrowUp','up'],['ArrowLeft','left'],['ArrowRight','right']]){
     for(const [action,run] of [['walk',false],['run',true]]){
      await page.locator('#reset').click();await page.locator('#run').setChecked(run);
      await page.evaluate(()=>{document.activeElement?.blur();window.__yzPilot.clear()});await page.keyboard.down(key);
      try{await page.waitForFunction(prefix=>[...window.__yzPilot].filter(k=>k.startsWith(prefix)).length>=2,'A01-'+action+'-'+direction+'-',{timeout:8000})}finally{await page.keyboard.up(key)}
     }
    }
    await page.locator('#gait-preview').uncheck();
   }
   await page.locator('#gait-files').setInputFiles(badEnv);
   await page.waitForFunction(()=>document.getElementById('gait-status').textContent.startsWith('Gagal:'),null,{timeout:30000});
   assert.equal(await page.evaluate(()=>gaitImages.size),48);
   stage='touch';
   if(label==='mobile'){
    await page.locator('#run').uncheck();
    await page.locator('#reset').click();
    await page.locator('[data-dir=right]').tap();
    await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('7,4'));
   }
   stage='screenshot';
   await page.locator('#run').uncheck();await page.locator('#reset').click();
   await page.locator('#scale').selectOption('29');
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.screenshot({path:join(out,label+'-loaded.png'),fullPage:true});
   // Only the fixed dummy canvas is eligible for public evidence, never full browser/error captures.
   await page.locator('#world').screenshot({path:join(out,'public-'+label+'.png')});
   stage='invalid-environment';
   await page.locator('#environment-files').setInputFiles(badEnv);
   await page.waitForFunction(()=>document.getElementById('environment-status').textContent.startsWith('Gagal:'),null,{timeout:30000});
   assert.equal(await page.evaluate(()=>environmentImages.size),22);
   await page.evaluate(()=>window.__yzEnvironment.clear());await page.waitForFunction(()=>window.__yzEnvironment.size===22);
   stage='invalid-animation';
   await page.locator('#files').setInputFiles(bad);
   await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Gagal:'),null,{timeout:30000});
   assert.deepEqual(await page.evaluate(()=>({size:imgs.size,label:loadedLabel,anchor:anchorY,body:bodyReference})),loaded);
   stage='browser-invariants';
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Horizontal overflow');
   assert.deepEqual(errors,[],'Browser errors');assert.deepEqual(outbound,[],'Outbound requests');
   result.results.push({device:label,status:'PASS',loaded,audit,walkRunDirections:4,environmentDrawn:22,environmentObjects:8,gaitPilotLoaded:48,gaitPreviewDirections:modern?0:4,gaitPreviewStatus:modern?'NOT_APPLICABLE':'PASS',invalidGaitRetainsSet:true,invalidEnvironmentRetainsSet:true,canonicalHeight:29,invalidFolderRetainsFrames:true,outboundRequests:0});
   console.log(label+' real PNG import / idle / walk / run / invalid-folder retention PASS');
  }catch(error){
   failed=true;
   result.results.push({device:label,status:'FAIL',stage,error:String(error.message),browserErrors:errors,outboundRequests:outbound.length});
   await page.screenshot({path:join(out,label+'-failure.png'),fullPage:true}).catch(()=>{});
   console.error(label+' FAIL: '+error.message);
  }finally{await page.close()}
 }
}finally{await browser.close()}
result.status=failed?'FAIL':'PASS';
await writeFile(join(out,'REAL-ASSET-SMOKE.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result,null,2));
if(failed)process.exitCode=1;
