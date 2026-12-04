// Smoke test the isolated V3 overlay. No external network, no deploy.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,realpathSync,statSync,existsSync} from 'node:fs';
import {resolve,join,relative,sep,isAbsolute} from 'node:path';
import {createServer} from 'node:http';
import {chromium} from '@playwright/test';

assert.equal(process.argv.length,3,'Usage: node scripts/deploy/smoke-a01-v3-local-lab.mjs <built overlay>');
const root=realpathSync(resolve(process.argv[2]));
const files=new Map();
function walk(dir){
 for(const e of readdirSync(dir,{withFileTypes:true})){
  assert.ok(!e.isSymbolicLink(),'No symlinks');
  const p=join(dir,e.name);
  if(e.isDirectory()){walk(p);continue}
  assert.ok(e.isFile());
  const key='/'+relative(root,p).split(sep).join('/');
  assert.match(key,/^\/lab\/psl02\/(?:index\.html|assets\/frames\/manifest\.json|assets\/(?:frames|environment)\/[A-Za-z0-9_./-]+\.png)$/);
  assert.ok(!key.split('/').includes('..'));
  files.set(key,readFileSync(p));
 }
}
walk(root);
assert.equal(files.size,104);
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
   assert.equal(observed.size,104);
   assert.deepEqual(await page.evaluate(()=>core.audit()),{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:304});
   const slots=await page.evaluate(()=>Object.entries(activeCounts).every(([c,n])=>['front','back','left','right'].every(d=>Array.from({length:n},(_,i)=>imgs.has('A01-'+c+'-'+d+'-'+String(i).padStart(2,'0')+'.png')).every(Boolean))));
   assert.equal(slots,true);
   assert.equal(await page.evaluate(()=>Object.entries(activeCounts).every(([c,n])=>Math.abs(n/fps[c]-({idle_9:2,walking:1.0333333015441895,running:.6333333253860474}[c]))<1e-6)),true);
   await page.locator('#reset').click();
   if(device==='mobile')await page.locator('[data-dir=right]').tap();else {await page.keyboard.down('ArrowRight');await page.keyboard.up('ArrowRight')}
   await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('7,4'));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   // Negative test: bad manifest/file selection must preserve the verified set.
   await page.evaluate(async()=>{await loadFrames([new File(['{}'],'manifest.json')])});
   assert.equal(await page.evaluate(()=>imgs.size===80&&loadedLabel.startsWith('A01 V3')&&document.getElementById('status').textContent.startsWith('Gagal:')),true);
   assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   results.push({device,status:'PASS',frames:80,environment:22,files:observed.size,externalRequests:0,gameplay:true,invalidImportRejected:true});
  }finally{await page.close()}
 }
 console.log(JSON.stringify({status:'BROWSER_SMOKE_PASS',results,visualApproval:'NOT_GRANTED',runtimeRelease:'NOT_GRANTED'},null,2));
}finally{
 if(browser)await browser.close();
 if(server.listening)await new Promise(ok=>server.close(ok));
}
