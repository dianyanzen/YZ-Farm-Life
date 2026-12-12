// Smoke test the isolated V3 overlay. No external network, no deploy.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,realpathSync,statSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join,relative,sep,isAbsolute,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {chromium} from '@playwright/test';

const worldV2=process.argv[3]==='--world-v2';
assert.ok(process.argv.length===3||(worldV2&&process.argv.length===5),'Usage: node scripts/deploy/smoke-a01-v3-local-lab.mjs <built overlay> [--world-v2 <new external evidence directory>]');
const root=realpathSync(resolve(process.argv[2]));
const evidence=worldV2?resolve(process.argv[4]):null;
if(evidence){
 const checkout=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
 for(const base of [checkout,root]){
  const rel=relative(base,evidence);
  assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Evidence must stay outside checkout and overlay');
 }
 assert.equal(realpathSync(dirname(evidence)),dirname(evidence),'Evidence parent must be canonical');
 assert.ok(!existsSync(evidence),'New evidence directory required');
 mkdirSync(evidence);
}
const files=new Map();
function walk(dir){
 for(const e of readdirSync(dir,{withFileTypes:true})){
  assert.ok(!e.isSymbolicLink(),'No symlinks');
  const p=join(dir,e.name);
  if(e.isDirectory()){walk(p);continue}
  assert.ok(e.isFile());
  const key='/'+relative(root,p).split(sep).join('/');
  assert.match(key,/^\/lab\/psl02\/(?:index\.html|assets\/frames\/manifest\.json|assets\/(?:frames|environment|procedural)\/[A-Za-z0-9_./-]+\.png)$/);
  assert.ok(!key.split('/').includes('..'));
  files.set(key,readFileSync(p));
 }
}
walk(root);
assert.equal(files.size,worldV2?452:104);
const entry='/lab/psl02/';
const canonical=p=>p===entry?entry+'index.html':p;
const server=createServer((req,res)=>{
 const key=canonical(req.url);
 if(req.method!=='GET'||!files.has(key)){res.writeHead(404);res.end();return}
 const mime=key.endsWith('.png')?'image/png':key.endsWith('.json')?'application/json':'text/html; charset=utf-8';
 res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(files.get(key));
});
function browserOptions(){
 if(process.env.CHROMIUM_PATH){const p=process.env.CHROMIUM_PATH;assert.ok(isAbsolute(p)&&statSync(p).isFile());return {executablePath:p}}
 if(process.platform==='win32')for(const base of [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean))for(const parts of [['Google','Chrome','Application','chrome.exe'],['Microsoft','Edge','Application','msedge.exe']]){
  const p=join(base,...parts);if(existsSync(p)&&statSync(p).isFile())return {executablePath:p};
 }
 return {};
}
let browser;
try{
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...browserOptions()});
 const results=[];
 for(const [device,opts] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
  const page=await browser.newPage(opts),errors=[],unexpected=[],observed=new Set();
  try{
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url()),key=canonical(u.pathname);
    if(u.origin!==origin||u.search||!files.has(key)||req.method()!=='GET'){unexpected.push('BLOCKED');return route.abort()}
    observed.add(key);return route.continue();
   });
   await page.goto(origin+entry);
   await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('V3_READY'),null,{timeout:120000});
   assert.deepEqual(await page.evaluate(()=>({frames:imgs.size,env:environmentImages.size,body:bodyReference,anchor:anchorY,counts:activeCounts,label:loadedLabel})),{frames:80,env:22,body:331,anchor:448,counts:{idle_9:4,walking:8,running:8},label:'A01 V3 ContactIK / kamera 25°'});
   assert.equal(observed.size,worldV2?452:104);
   assert.deepEqual(await page.evaluate(()=>core.audit()),{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:worldV2?814:304});
   const slots=await page.evaluate(()=>Object.entries(activeCounts).every(([c,n])=>['front','back','left','right'].every(d=>Array.from({length:n},(_,i)=>imgs.has('A01-'+c+'-'+d+'-'+String(i).padStart(2,'0')+'.png')).every(Boolean))));
   assert.equal(slots,true);
   assert.equal(await page.evaluate(()=>Object.entries(activeCounts).every(([c,n])=>Math.abs(n/fps[c]-({idle_9:2,walking:1.0333333015441895,running:.6333333253860474}[c]))<1e-6)),true);
   await page.locator('#reset').click();
   if(worldV2){
    assert.deepEqual(await page.evaluate(()=>[core.W,core.H,core.T,BODY]),[48,24,40,58]);
    assert.equal(await page.locator('[data-dir],[data-action]').count(),0);
    assert.equal(await page.locator('#world').isVisible(),true);
    assert.equal(await page.evaluate(()=>proceduralImages.size),348);
    await page.waitForFunction(()=>["material-grass.png","material-road.png","material-water.png","material-bank.png","banana.png","plot-2-8-soil-dry.png"].every(k=>proceduralUsed.has(k)));
    assert.equal(await page.evaluate(()=>{for(let stage=0;stage<4;stage++)paintPlot(2,8,{wet:stage===3,stage});paintPlot(2,8,{wet:false,stage:-1});return ["plot-2-8-soil-wet.png","plot-2-8-soil-tilled.png",...Array.from({length:4},(_,i)=>"plot-2-8-crop-"+i+".png")].every(k=>proceduralUsed.has(k))}),true);
    assert.equal(await page.evaluate(()=>[...imgs.values()].every(im=>im.width===512&&im.height===512)),true);
    await page.locator('#world').scrollIntoViewIfNeeded();
    const visualMetrics=await page.evaluate(()=>{
     const r=world.getBoundingClientRect(),scale=r.width/(camera.w*2);
     const structures=ENVIRONMENT_ASSETS.filter(a=>["home-front-door.png","home-facade.png","shed-facade.png","shed-roof.png"].some(name=>a.path.endsWith("/"+name))).map(a=>{
      const p=environmentPlacement(a,core.D.objects.find(o=>o[0]===a.owner));return {asset:a.path,widthWorldPx:p.width*2,heightWorldPx:p.height*2,bodyHeightRatio:p.height*2/BODY};
     });
     return {bodyWorldPx:BODY,tileWorldPx:core.T,bodyCssPx:BODY*scale,viewportWorld:[camera.w*2,camera.h*2],worldCss:[r.width,r.height],structures};
    });
    assert.equal(visualMetrics.bodyWorldPx,58);
    assert.equal(visualMetrics.tileWorldPx,40);
    assert.ok(visualMetrics.bodyCssPx>0);
    writeFileSync(join(evidence,device+'-visual-metrics.json'),JSON.stringify(visualMetrics,null,2),{flag:'wx'});
    const ambientMetrics=await page.evaluate(()=>{
     const first=JSON.stringify(living.plants),again=makeLivingWorld(core.D,core.W,core.H,TILE);
     return {plants:living.plants.length,butterflies:living.butterflies.length,safe:living.plants.every(p=>living.safe(p.x,p.y)),deterministic:first===JSON.stringify(again.plants),motion:JSON.stringify(butterflyPose(living.butterflies[0],0))!==JSON.stringify(butterflyPose(living.butterflies[0],1)),time:ambientTime};
    });
    assert.ok(ambientMetrics.plants>=80&&ambientMetrics.butterflies>=5&&ambientMetrics.safe&&ambientMetrics.deterministic&&ambientMetrics.motion);
    await page.waitForFunction(t=>ambientTime>t,ambientMetrics.time);
    writeFileSync(join(evidence,device+'-living-world-metrics.json'),JSON.stringify(ambientMetrics,null,2),{flag:'wx'});
    await page.locator('#world').screenshot({path:join(evidence,device+'-initial.png')});
    const point=await page.evaluate(()=>{const r=world.getBoundingClientRect();return {x:r.left+(10.5*TILE-camera.x)/camera.w*r.width,y:r.top+(6.5*TILE-camera.y)/camera.h*r.height}});
    if(device==='mobile')await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
    await page.waitForFunction(()=>s.x===10&&s.y===6&&pos.x===s.x&&pos.y===s.y);
    assert.equal(await page.evaluate(()=>lastTap?.key),'10,6');
    await page.locator('#world').focus();
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(()=>s.y===7&&pos.y===s.y);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>queue.length),0);
    const before=await page.evaluate(()=>[camera.w,camera.h,s.x,s.y]);
    await page.locator('#world').hover();await page.mouse.wheel(0,-500);
    assert.deepEqual(await page.evaluate(()=>[camera.w,camera.h,s.x,s.y]),before);
    if(device==='mobile'){
     const cdp=await page.context().newCDPSession(page),r=await page.locator('#world').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-15,y,id:1},{x:x+15,y,id:2}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-55,y,id:1},{x:x+55,y,id:2}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     assert.deepEqual(await page.evaluate(()=>[camera.w,camera.h,s.x,s.y]),before);
    }
    assert.equal(await page.evaluate(()=>camera.x>=0&&camera.y>=0&&camera.x+camera.w<=MW+1e-6&&camera.y+camera.h<=MH+1e-6),true);
    await page.locator('#world').screenshot({path:join(evidence,device+'-after-movement.png')});
   }else{
    if(device==='mobile')await page.locator('[data-dir=right]').tap();else {await page.keyboard.down('ArrowRight');await page.keyboard.up('ArrowRight')}
    await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('7,4'));
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   // Negative test: bad manifest/file selection must preserve the verified set.
   await page.evaluate(async()=>{await loadFrames([new File(['{}'],'manifest.json')])});
   assert.equal(await page.evaluate(()=>imgs.size===80&&loadedLabel.startsWith('A01 V3')&&document.getElementById('status').textContent.startsWith('Gagal:')),true);
   assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   results.push({device,status:'PASS',frames:80,environment:22,procedural:worldV2?348:0,files:observed.size,externalRequests:0,gameplay:true,invalidImportRejected:true});
  }finally{await page.close()}
 }
 const report={status:'BROWSER_SMOKE_PASS',world:worldV2?'HD_WORLD_V2':'LEGACY_LAB',results,visualApproval:'NOT_GRANTED',runtimeRelease:'NOT_GRANTED'};
 if(evidence)writeFileSync(join(evidence,'summary.json'),JSON.stringify(report,null,2),{flag:'wx'});
 console.log(JSON.stringify(report,null,2));
}finally{
 if(browser)await browser.close();
 if(server.listening)await new Promise(ok=>server.close(ok));
}

