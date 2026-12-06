// Package and smoke-test only. Never deploy or modify the existing release.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,mkdirSync,realpathSync,existsSync,statSync} from 'node:fs';
import {resolve,join,relative,sep,isAbsolute,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {chromium} from '@playwright/test';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const entry='/lab/psl02/', candidate='experiments/pasirluyu-hd-vertical-slice/world-v2.html';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
const digest=(name,bytes)=>createHash(name).update(bytes).digest('hex');
function transform(html,frames,environment,living){
 function replace(a,b){assert.ok(html.includes(a),'Lab packaging source changed');html=html.replace(a,b)}
 replace("connect-src 'none'","connect-src 'self'");
 replace('<title>','<link rel="icon" href="data:,"><title>');
 replace('<h1>PSL-02','<p id="tester-ready" role="status">Memuat aset kandidat...</p><h1>PSL-02');
 replace('async function loadFrames(){','async function loadFrames(selection){');
 replace('for(const f of input.files){const key=f.webkitRelativePath?','for(const f of (Array.isArray(selection)?selection:input.files)){const key=f.yzPath|| (f.webkitRelativePath?');
 replace('f.webkitRelativePath.split("/").slice(1).join("/"):f.name;','f.webkitRelativePath.split("/").slice(1).join("/"):f.name);');
 replace('async function loadEnvironment(){','async function loadEnvironment(selection){');
 replace('for(const file of input.files){const key=file.webkitRelativePath?','for(const file of (Array.isArray(selection)?selection:input.files)){const key=file.yzPath|| (file.webkitRelativePath?');
 replace('file.webkitRelativePath.split("/").slice(1).join("/"):file.name;','file.webkitRelativePath.split("/").slice(1).join("/"):file.name);');
 // Hide only the optional local imports, not the existing gameplay controls.
 replace('</style>','#files,#hd-camera,#environment-files,#gait-files,#gait-preview,#living-files{display:none} label:has(>#files),label:has(>#hd-camera),label:has(>#environment-files),label:has(>#gait-files),label:has(#gait-preview),label:has(>#living-files){display:none}</style>');
 const bootstrap=[
 'async function testerFetch(group,paths){',
 ' const result=[];for(let i=0;i<paths.length;i+=8){const batch=await Promise.all(paths.slice(i,i+8).map(async path=>{',
 ' const response=await fetch("/lab/psl02/assets/"+group+"/"+path,{credentials:"omit",redirect:"error"});',
 ' if(!response.ok)throw Error("Aset tidak tersedia");const file=new File([await response.arrayBuffer()],path.split("/").at(-1));',
 ' Object.defineProperty(file,"yzPath",{value:path});return file;}));result.push(...batch)}return result;',
 '}',
 ' (function(){const n=$("tester-ready");n.textContent="PLAYER_READY • Kebun dapat dimainkan sambil aset dimuat"})();',
 '(async()=>{try{',
 ' await loadFrames(await testerFetch("frames",'+JSON.stringify(frames)+'));',
 ' if(imgs.size!==128||loadedLabel!=="contact-calibrated / kamera 25°")throw Error("Validasi animasi gagal");',
 ' $("tester-ready").textContent="Animasi siap • memuat bangunan dan lingkungan…";',
 ' await loadEnvironment(await testerFetch("environment",'+JSON.stringify(environment)+'));',
 ' if(environmentImages.size!==22)throw Error("Validasi lingkungan gagal");',
 ' $("tester-ready").textContent="Lingkungan siap • memuat vegetasi dan aset baru…";',
 ' await loadLivingCandidates(await testerFetch("living",'+JSON.stringify(living)+'));',
 ' if(livingImages.size!==10)throw Error("Validasi kandidat lingkungan baru gagal");',
 ' $("tester-ready").textContent="TESTER_READY • Experimental • 128 frame + 32 komponen aset • tanpa login/DB";',
 '}catch(error){$("tester-ready").textContent="TESTER_BLOCKED • "+error.message}})();'
 ].join('\n');
 replace('</script></html>',bootstrap+'\n</script></html>');
 return html;
}
function selectBrowser(){
 const env=process.env;
 if(env.CHROMIUM_PATH){assert.ok(isAbsolute(env.CHROMIUM_PATH)&&statSync(env.CHROMIUM_PATH).isFile());return {executablePath:env.CHROMIUM_PATH}}
 if(process.platform==='win32'){
  for(const base of [env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA].filter(Boolean)){
   for(const name of [['Google','Chrome','Application','chrome.exe'],['Microsoft','Edge','Application','msedge.exe']]){
    const candidate=join(base,...name);if(existsSync(candidate)&&statSync(candidate).isFile())return {executablePath:candidate};
   }
  }
 }
 return {};
}

assert.equal(process.argv.length,4,'Usage: node scripts/deploy/package-psl02-world-v2.mjs <verified previous release> <new external release>');
assert.equal(git('status','--porcelain'),'','Clean checkout required');
const revision=git('rev-parse','HEAD'),prev=realpathSync(resolve(process.argv[2])),out=resolve(process.argv[3]);
for(const p of [prev,out]){const rel=relative(root,p);assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'External paths only')}
assert.ok(!existsSync(out),'New output required');
assert.equal(realpathSync(dirname(out)),dirname(out),'Output parent must exist and be canonical');
// Frozen, checked-in inventory from the previously verified Tester deployment.
const inventory=JSON.parse(readFileSync(new URL('./psl02-tester-previous-inventory.json',import.meta.url),'utf8'));assert.equal(inventory.length,157);
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=join(dir,e.name);if(dir===prev&&e.name==='.vercel')return [];assert.ok(!e.isSymbolicLink());return e.isDirectory()?walk(p):[p]})}
assert.deepEqual(walk(prev).map(p=>relative(prev,p).split(sep).join('/')).sort(),inventory.map(r=>r.file).sort());
const files=new Map();for(const r of inventory){assert.ok(!r.file.split('/').includes('..'));const bytes=readFileSync(join(prev,r.file));assert.equal(digest('sha1',bytes),r.sha1,r.file);files.set('/'+r.file,bytes)}
const framePrefix=entry+'assets/frames/',envPrefix=entry+'assets/environment/';
const frames=[...files.keys()].filter(p=>p.startsWith(framePrefix)).map(p=>p.slice(framePrefix.length));
const env=[...files.keys()].filter(p=>p.startsWith(envPrefix)).map(p=>p.slice(envPrefix.length));
assert.equal(frames.length,129);assert.equal(env.length,22);
const html=readFileSync(join(root,candidate),'utf8');
// Exact candidate bytes from the clean checkout, isolated to the Tester package.
const livingRows=JSON.parse(html.match(/const LIVING_ASSETS=(\[[^\n]+\]);/)[1]);
assert.equal(livingRows.length,10);assert.equal(new Set(livingRows.map(r=>r.name)).size,10);assert.equal(new Set(livingRows.map(r=>r.blob)).size,10);
const living=[];
for(const row of livingRows){
 assert.match(row.name,/^[a-z0-9-]+\.png$/);assert.match(row.blob,/^[a-f0-9]{40}$/);
 const path=join(root,'game-assets/masters/psl02/candidates',row.name),bytes=readFileSync(path);
 assert.equal(bytes.length,row.bytes);assert.ok(bytes.length<=4*1024*1024);
 assert.equal(digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),row.blob,row.name);
 const target=entry+'assets/living/'+row.name;assert.ok(!files.has(target));files.set(target,bytes);living.push(row.name);
}
const newHtml=transform(html,frames,env,living);assert.ok(newHtml.includes('HD V2')&&newHtml.includes('TESTER_READY'));
files.set(entry+'index.html',Buffer.from(newHtml));
const packageDigest=()=>{const h=createHash('sha256');for(const [p,v] of [...files].sort(([a],[b])=>a.localeCompare(b,'en')))h.update(p+'\n'+digest('sha256',v)+'\n');return h.digest('hex')};
const server=createServer((req,res)=>{const p=req.url===entry?entry+'index.html':req.url;if(req.method!=='GET'||!files.has(p)){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':p.endsWith('.png')?'image/png':p.endsWith('.json')?'application/json':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(files.get(p))});
let browser;
try{
 await new Promise((ok,bad)=>{server.once('error',bad);server.listen(0,'127.0.0.1',ok)});
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...selectBrowser()});
 for(const [device,opts] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
  const page=await browser.newPage(opts),errors=[],bad=[],seen=new Set();
  try{
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async r=>{const u=new URL(r.request().url());const p=u.pathname===entry?entry+'index.html':u.pathname;if(u.origin!==origin||r.request().method()!=='GET'||!files.has(p)){bad.push(u.pathname);return r.abort()}seen.add(p);if(p.includes('/assets/environment/'))await new Promise(resolve=>setTimeout(resolve,750));return r.continue()});
   await page.goto(origin+entry,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('#tester-ready')?.textContent.startsWith('PLAYER_READY'),null,{timeout:5000});
   await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>s.x===10,{timeout:3000});
   await page.waitForFunction(()=>document.querySelector('#tester-ready')?.textContent.startsWith('TESTER_READY'),null,{timeout:120000});
   await page.locator('#reset').click();
   assert.deepEqual(await page.evaluate(()=>({w:core.W,h:core.H,t:core.T,body:BODY,frames:imgs.size,env:environmentImages.size,living:livingImages.size,anchor:anchorY,reference:bodyReference})),{w:48,h:24,t:40,body:58,frames:128,env:22,living:10,anchor:448,reference:375});
   assert.equal([...seen].filter(p=>p.startsWith(entry+'assets/')).length,161);
   assert.ok(await page.evaluate(()=>livingPathCheck()>0));
   assert.equal(await page.evaluate(()=>core.D.objects.filter(o=>LIVING_ASSETS.some(r=>r.owner===o[0])).length),9);
   assert.equal(await page.evaluate(()=>[...livingImages.values()].every(e=>e.bounds.length===4)),true);
   // Regression: real decoded alpha bounds of the tank assembly must not obscure the faucet.
   assert.equal(await page.evaluate(()=>{
     const box=(row,o,elevation=0)=>{const entry=livingImages.get(row.name),p=livingPlacement(row,o,entry,elevation),[l,t,r,b]=entry.bounds,k=p.width/entry.bitmap.width;return {left:p.left+l*k,right:p.left+r*k,top:p.top+t*k,bottom:p.top+b*k,height:(b-t)*k}};
     const faucet=core.D.objects.find(o=>o[0]==="faucet"),tank=core.D.objects.find(o=>o[0]==="tank");
     const a=box(LIVING_ASSETS.find(r=>r.owner==="faucet"),faucet),stand=box(LIVING_ASSETS.find(r=>r.part==="stand"),tank),vessel=box(LIVING_ASSETS.find(r=>r.part==="vessel"),tank,stand.height*.83);
     const overlap=(b,c)=>Math.min(b.right,c.right)>Math.max(b.left,c.left)&&Math.min(b.bottom,c.bottom)>Math.max(b.top,c.top);
     return !overlap(a,stand)&&!overlap(a,vessel);
   }),true,"Tank must not visually obstruct faucet");

   await page.evaluate(async()=>{const original=livingImages,status=$("living-status").textContent;await loadLivingCandidates([]);if(original!==livingImages||livingImages.size!==10||!$("living-status").textContent.startsWith("Gagal:"))throw Error('Failed import changed accepted candidate set or hid failure');$("living-status").textContent=status});
   assert.deepEqual(await page.evaluate(()=>core.audit()),{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:814});
   assert.equal(await page.locator('[data-dir], [data-action]').count(),0);
   await page.locator('#world').scrollIntoViewIfNeeded();
   const point=await page.evaluate(()=>{const r=world.getBoundingClientRect();return {x:r.left+(10.5*TILE-camera.x)/camera.w*r.width,y:r.top+(6.5*TILE-camera.y)/camera.h*r.height}});
   if(device==='mobile')await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
   await page.waitForFunction(()=>s.x===10&&s.y===6);
   await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>s.y===7);
   await page.keyboard.press('Escape');
   const before=await page.evaluate(()=>[camera.w,camera.h,s.x,s.y]);
   await page.locator('#world').hover();await page.mouse.wheel(0,-500);
   assert.deepEqual(await page.evaluate(()=>[camera.w,camera.h,s.x,s.y]),before);
   if(device==='mobile'){
     const cdp=await page.context().newCDPSession(page);const r=await page.locator('#world').boundingBox();const x=r.x+r.width/2,y=r.y+r.height/2;
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-15,y,id:1},{x:x+15,y,id:2}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-55,y,id:1},{x:x+55,y,id:2}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     assert.deepEqual(await page.evaluate(()=>[camera.w,camera.h,s.x,s.y]),before);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
   console.log('PASS '+device+' frames=128 environment=22 living=10 no external requests');
  }finally{await page.close()}
 }
 assert.equal(git('status','--porcelain'),'');assert.equal(git('rev-parse','HEAD'),revision);
 mkdirSync(out);for(const [p,data] of files){const path=join(out,p.slice(1));mkdirSync(dirname(path),{recursive:true});writeFileSync(path,data,{flag:'wx'})}
 console.log('TESTER_HD_V2_PACKAGE=PASS | SHA='+revision+' | FILES='+files.size+' | SHA256='+packageDigest());
 console.log('RELEASE_DIR='+out+' | TARGET_PROJECT=prj_ILDAG2g3JDJy9QzkXPZegbJF25e8 | NO_DEPLOY');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok))}
