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
const base='de2c36912b64915af147b58bd51b99034e7697a0';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
const digest=(name,bytes)=>createHash(name).update(bytes).digest('hex');
function transform(html,frames,environment){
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
 replace('</style>','#files,#hd-camera,#environment-files,#gait-files,#gait-preview{display:none} label:has(>#files),label:has(>#hd-camera),label:has(>#environment-files),label:has(>#gait-files),label:has(#gait-preview){display:none}</style>');
 const bootstrap=[
 'async function testerFetch(group,paths){',
 ' const result=[];for(let i=0;i<paths.length;i+=8){const batch=await Promise.all(paths.slice(i,i+8).map(async path=>{',
 ' const response=await fetch("/lab/psl02/assets/"+group+"/"+path,{credentials:"omit",redirect:"error"});',
 ' if(!response.ok)throw Error("Aset tidak tersedia");const file=new File([await response.arrayBuffer()],path.split("/").at(-1));',
 ' Object.defineProperty(file,"yzPath",{value:path});return file;}));result.push(...batch)}return result;',
 '}',
 '(async()=>{try{',
 ' await loadFrames(await testerFetch("frames",'+JSON.stringify(frames)+'));',
 ' if(imgs.size!==128||loadedLabel!=="contact-calibrated / kamera 25°")throw Error("Validasi animasi gagal");',
 ' await loadEnvironment(await testerFetch("environment",'+JSON.stringify(environment)+'));',
 ' if(environmentImages.size!==22)throw Error("Validasi lingkungan gagal");',
 ' $("tester-ready").textContent="TESTER_READY • Experimental • 128 frame + 22 aset • tanpa login/DB";',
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
const pinned=git('show',base+':scripts/deploy/smoke-psl02-tester-remote.mjs');
const inventory=JSON.parse(pinned.match(/const inventory=(\[[^\n]+\]);/)[1]);assert.equal(inventory.length,157);
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=join(dir,e.name);if(dir===prev&&e.name==='.vercel')return [];assert.ok(!e.isSymbolicLink());return e.isDirectory()?walk(p):[p]})}
assert.deepEqual(walk(prev).map(p=>relative(prev,p).split(sep).join('/')).sort(),inventory.map(r=>r.file).sort());
const files=new Map();for(const r of inventory){assert.ok(!r.file.split('/').includes('..'));const bytes=readFileSync(join(prev,r.file));assert.equal(digest('sha1',bytes),r.sha1,r.file);files.set('/'+r.file,bytes)}
const framePrefix=entry+'assets/frames/',envPrefix=entry+'assets/environment/';
const frames=[...files.keys()].filter(p=>p.startsWith(framePrefix)).map(p=>p.slice(framePrefix.length));
const env=[...files.keys()].filter(p=>p.startsWith(envPrefix)).map(p=>p.slice(envPrefix.length));
assert.equal(frames.length,129);assert.equal(env.length,22);
const html=readFileSync(join(root,candidate),'utf8');
const newHtml=transform(html,frames,env);assert.ok(newHtml.includes('HD V2')&&newHtml.includes('TESTER_READY'));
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
   await page.route('**/*',async r=>{const u=new URL(r.request().url());const p=u.pathname===entry?entry+'index.html':u.pathname;if(u.origin!==origin||r.request().method()!=='GET'||!files.has(p)){bad.push(u.pathname);return r.abort()}seen.add(p);return r.continue()});
   await page.goto(origin+entry);
   await page.waitForFunction(()=>document.querySelector('#tester-ready')?.textContent.startsWith('TESTER_READY'),null,{timeout:120000});
   assert.deepEqual(await page.evaluate(()=>({w:core.W,h:core.H,t:core.T,body:BODY,frames:imgs.size,env:environmentImages.size,anchor:anchorY,reference:bodyReference})),{w:48,h:24,t:40,body:58,frames:128,env:22,anchor:448,reference:375});
   assert.equal([...seen].filter(p=>p.startsWith(entry+'assets/')).length,151);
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
   console.log('PASS '+device+' frames=128 environment=22 no external requests');
  }finally{await page.close()}
 }
 assert.equal(git('status','--porcelain'),'');assert.equal(git('rev-parse','HEAD'),revision);
 mkdirSync(out);for(const [p,data] of files){const path=join(out,p.slice(1));mkdirSync(dirname(path),{recursive:true});writeFileSync(path,data,{flag:'wx'})}
 console.log('TESTER_HD_V2_PACKAGE=PASS | SHA='+revision+' | FILES='+files.size+' | SHA256='+packageDigest());
 console.log('RELEASE_DIR='+out+' | TARGET_PROJECT=prj_ILDAG2g3JDJy9QzkXPZegbJF25e8 | NO_DEPLOY');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok))}
