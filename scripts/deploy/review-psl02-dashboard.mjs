// Static dashboard update for the existing Tester only. No deployment or credentials.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,realpathSync,statSync} from 'node:fs';
import {resolve,join,dirname,relative,sep,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const prefix='experiments/pasirluyu-hd-vertical-slice/tester-lab/';
const baseline='5bd896744b8daa3b5d725f10c731a68c127c4b4e';
const currentOrigin='https://yanzen-fl-tester.vercel.app';
const immutableOrigin='https://yanzen-fl-tester-91zr6etnd-dianyanzens-projects.vercel.app';
const [mode,dirArg,originArg]=process.argv.slice(2);
assert.ok(mode==='assemble'||mode==='verify','Usage: node scripts/deploy/review-psl02-dashboard.mjs assemble <new external release dir> | verify <release dir> <Tester origin>');
assert.ok(dirArg,'Release directory required');
const dir=resolve(dirArg);
const rel=relative(root,dir);
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Keep release outside repository');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('status','--porcelain'),'','Clean checkout required');
const revision=git('rev-parse','HEAD');
const bytes=(ref,file)=>execFileSync('git',['show',ref+':'+prefix+file],{cwd:root,maxBuffer:64*1024*1024});
const names=ref=>git('ls-tree','-r','--name-only',ref,'--',prefix).split('\n').filter(Boolean).map(p=>p.slice(prefix.length)).filter(p=>p==='index.html'||p.startsWith('lab/'));
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
const allowed=p=>/^(?:index\.html|lab\/(?:index\.html|hd-rendering\.html|psl02-revitalization\.html|psl02-master-v2\.png|psl02\/(?:index\.html|assets\/frames\/manifest\.json|assets\/(?:frames|environment|procedural)\/[A-Za-z0-9_./-]+\.png))|assets\/A01-HD-Prototype\.zip|vercel\.json)$/.test(p)&&!p.split('/').includes('..');
const oldFiles=names(baseline),newFiles=names(revision);
assert.equal(oldFiles.length,462,'Unexpected baseline package');
assert.equal(newFiles.length,464,'Unexpected dashboard source inventory');
assert.deepEqual(newFiles.filter(p=>!oldFiles.includes(p)).sort(),['index.html','lab/psl02-revitalization.html']);
assert.ok(oldFiles.every(p=>newFiles.includes(p)));
const changed=['index.html','lab/index.html','lab/psl02-revitalization.html'];
const runtime='lab/psl02/index.html';
const config=Buffer.from('eyJjbGVhblVybHMiOnRydWUsImdpdCI6eyJkZXBsb3ltZW50RW5hYmxlZCI6ZmFsc2V9LCJoZWFkZXJzIjpbeyJzb3VyY2UiOiIvKC4qKSIsImhlYWRlcnMiOlt7ImtleSI6IkNvbnRlbnQtU2VjdXJpdHktUG9saWN5IiwidmFsdWUiOiJkZWZhdWx0LXNyYyAnc2VsZic7IHNjcmlwdC1zcmMgJ3NlbGYnICd1bnNhZmUtaW5saW5lJzsgc3R5bGUtc3JjICdzZWxmJyAndW5zYWZlLWlubGluZSc7IGltZy1zcmMgJ3NlbGYnIGJsb2I6IGRhdGE6OyBjb25uZWN0LXNyYyAnc2VsZic7IG9iamVjdC1zcmMgJ25vbmUnOyBiYXNlLXVyaSAnbm9uZSc7IGZvcm0tYWN0aW9uICdub25lJyJ9XX1dfQ==','base64');
assert.equal(hash('sha1',config),'16e53f1537a5ff5c68a11df66340b29aa458fd8d');
const zipHash='38da796a886427bd9f5d95dfcf605a558348ad85';
const publicPath=p=>p==='index.html'?'/':p==='lab/index.html'?'/lab/':p==='lab/psl02/index.html'?'/lab/psl02/':p.endsWith('.html')?'/'+p.slice(0,-5):'/'+p;
async function fetchBytes(origin,p,limit){
 const url=new URL(publicPath(p),origin);assert.equal(url.origin,origin);
 const res=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(120000)});
 assert.equal(res.status,200,'HTTP failure: '+p);assert.ok(res.body);
 const declared=res.headers.get('content-length');if(declared!==null)assert.ok(Number(declared)<=limit,'Size limit: '+p);
 const reader=res.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit){await reader.cancel();throw Error('Size limit: '+p)}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
 assert.ok(n>0,'Empty resource: '+p);return Buffer.concat(chunks,n);
}
async function bounded(items,fn){let next=0;await Promise.all(Array.from({length:6},async()=>{for(;;){const i=next++;if(i>=items.length)return;await fn(items[i])}}))}
const source=new Map();
for(const p of newFiles){assert.ok(allowed(p),p);const b=bytes(revision,p);if(oldFiles.includes(p)&&!changed.includes(p)&&p!==runtime)assert.deepEqual(b,bytes(baseline,p),'Unexpected playable change: '+p);source.set(p,b)}
for(const p of changed){const html=source.get(p).toString('utf8');assert.ok(html.includes("default-src 'none'"));assert.ok(!/<script\b|<iframe\b|<form\b|\son[a-z]+\s*=/i.test(html),'Active markup: '+p);for(const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){assert.ok(m[1].startsWith('/')&&!m[1].startsWith('//'),'External link: '+p);assert.ok([...newFiles,'assets/A01-HD-Prototype.zip'].some(f=>publicPath(f)===m[1]),'Broken internal target: '+m[1])}}
// Allow only the deliberate HUD runtime update; keep all art, manifests and other routes byte-identical.
const candidate=source.get(runtime).toString('utf8'),original=bytes(baseline,runtime).toString('utf8');
const coreBlock=t=>t.slice(t.indexOf('const core='),t.indexOf('})();const manifest=')+4).replace(/\r\n/g,'\n');
assert.equal(coreBlock(candidate),coreBlock(original),'Core must remain unchanged');
assert.ok(candidate.includes("default-src 'none'")&&candidate.includes("connect-src 'self'"));
assert.ok(!/<iframe\b|<form\b|<script\b[^>]+src=/i.test(candidate),'Unexpected active surface');
const scripts=[...candidate.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new Function(scripts[0][1]);
source.set('vercel.json',config);
if(mode==='assemble'){
 assert.ok(!existsSync(dir),'New release directory required');
 assert.equal(realpathSync(dirname(dir)),dirname(dir),'Canonical external parent required');
 // Check the currently active public bytes against the known immutable release before replacing navigation.
 const stable=oldFiles.filter(p=>p!=='lab/index.html');
 await bounded(stable,async p=>{const expected=bytes(baseline,p);const received=await fetchBytes(currentOrigin,p,expected.length+1024);assert.deepEqual(received,expected,'Active baseline mismatch: '+p)});
 const oldRoot=await fetchBytes(currentOrigin,'index.html',1024*1024);
 assert.equal(hash('sha1',oldRoot),'90c654630f57dd14e67cb83881fff71347f11588','Active root changed');
 const oldLab=await fetchBytes(currentOrigin,'lab/index.html',1024*1024);
 assert.deepEqual(oldLab,bytes(baseline,'lab/index.html'),'Active lab changed');
 const zip=await fetchBytes(currentOrigin,'assets/A01-HD-Prototype.zip',64*1024*1024);assert.equal(hash('sha1',zip),zipHash,'Legacy ZIP mismatch');
 source.set('assets/A01-HD-Prototype.zip',zip);
 assert.equal(source.size,466);
 mkdirSync(dir);for(const [p,b] of source){const f=join(dir,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,b,{flag:'wx'})}
 console.log(JSON.stringify({revision,status:'STATIC_ASSEMBLY_PASS',files:source.size,previousDeployment:'dpl_J6R9rpU2hF3bv3wn7x8zM4eWdEfQ',visualApproval:'NOT_GRANTED'}));
}else{
 const origin=originArg||'';
 assert.match(origin,/^https:\/\/yanzen-fl-tester(?:-[a-z0-9]+-dianyanzens-projects)?\.vercel\.app$/,'Approved Tester origin required');
 assert.notEqual(origin,immutableOrigin,'Old baseline is not the new candidate');
 const zip=readFileSync(join(dir,'assets/A01-HD-Prototype.zip'));assert.equal(hash('sha1',zip),zipHash);source.set('assets/A01-HD-Prototype.zip',zip);
 for(const [p,b] of source)assert.deepEqual(readFileSync(join(dir,p)),b,'Release bytes changed: '+p);
 function walk(d){return readdirSync(d,{withFileTypes:true}).flatMap(e=>{assert.ok(!e.isSymbolicLink());const p=join(d,e.name);if(e.isDirectory())return e.name==='.vercel'&&d===dir?[]:walk(p);assert.ok(e.isFile());return [relative(dir,p).split(sep).join('/')]})}
 assert.deepEqual(walk(dir).sort(),[...source.keys()].sort(),'Unexpected release files');
 await bounded([...source].filter(([p])=>p!=='vercel.json'),async ([p,b])=>assert.deepEqual(await fetchBytes(origin,p,b.length+1024),b,'Remote bytes mismatch: '+p));
 // Reuse existing Playwright dependency and installed browser selection. No automatic installation.
 const {chromium}=await import('@playwright/test');
 function browserOptions(){if(process.env.CHROMIUM_PATH){const p=process.env.CHROMIUM_PATH;assert.ok(isAbsolute(p)&&statSync(p).isFile());return {executablePath:p}}if(process.platform==='win32')for(const b of [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean))for(const parts of [['Google','Chrome','Application','chrome.exe'],['Microsoft','Edge','Application','msedge.exe']]){const p=join(b,...parts);if(existsSync(p)&&statSync(p).isFile())return {executablePath:p}}return {}}
 const browser=await chromium.launch({headless:true,...browserOptions()});
 try{for(const [device,opts] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){const page=await browser.newPage(opts);const external=[],errors=[];try{
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||r.request().method()!=='GET'){external.push(u.origin);return r.abort()}return r.continue()});
 await page.goto(origin+'/');await page.getByRole('link',{name:'Buka masterplan'}).click();
 await page.getByRole('heading',{name:'Revitalisasi PSL-02',exact:true}).waitFor();assert.ok(await page.locator('svg.map').isVisible());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole('link',{name:'Kembali ke Lab'}).click();await page.getByRole('link',{name:'Mainkan PSL-02'}).click();
 await page.waitForFunction(()=>document.getElementById('tester-ready')?.textContent.startsWith('V3_READY'),null,{timeout:120000});
 assert.deepEqual(await page.evaluate(()=>[core.W,core.H,core.T,BODY]),[48,24,40,58]);
 assert.equal(await page.evaluate(()=>core.audit().reachablePlots),48);
 const immersive=()=>page.evaluate(()=>{const m=document.querySelector('main').getBoundingClientRect();return document.documentElement.classList.contains('game-immersive')&&getComputedStyle(document.documentElement).overflow==='hidden'&&Math.abs(m.width-innerWidth)<2&&Math.abs(m.height-innerHeight)<3});
 assert.equal(await immersive(),true);
 await page.getByRole('button',{name:'Menu permainan'}).click();
 assert.ok(await page.getByRole('dialog').isVisible());
 const menuBefore=await page.evaluate(()=>JSON.stringify(s));
 await page.keyboard.press('ArrowRight');await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>JSON.stringify(s)),menuBefore,'Modal must block gameplay');
 const full=page.locator('#fullscreen-button');
 if(await full.isEnabled()){
  await full.click();
  await page.waitForFunction(()=>Boolean(document.fullscreenElement)||document.getElementById('fullscreen-state').textContent.includes('tidak tersedia')||document.getElementById('fullscreen-state').textContent.includes('imersif')||document.getElementById('fullscreen-state').textContent.includes('viewport'));
  assert.equal(await page.getByRole('dialog').isVisible(),false);
  await page.getByRole('button',{name:'Menu permainan'}).click();
  if(await page.evaluate(()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement))){await full.click();await page.getByRole('button',{name:'Menu permainan'}).click()}
 }
 assert.ok(await page.getByRole('link',{name:'Keluar ke Lab'}).isVisible());
 await page.getByRole('button',{name:'Lanjut bermain'}).click();
 assert.equal(await page.getByRole('dialog').isVisible(),false);
 assert.equal(await immersive(),true);
 assert.equal(await page.evaluate(()=>JSON.stringify(s)),menuBefore);
 await page.locator('#world').scrollIntoViewIfNeeded();
 const point=await page.evaluate(()=>{const r=world.getBoundingClientRect();return {x:r.left+(10.5*TILE-camera.x)/camera.w*r.width,y:r.top+(6.5*TILE-camera.y)/camera.h*r.height}});
 if(device==='mobile')await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
 await page.waitForFunction(()=>s.x===10&&s.y===6&&pos.x===s.x&&pos.y===s.y);
 if(device==='mobile'){
  const reset=()=>page.evaluate(()=>document.getElementById('reset').click());
  const layout=async()=>{const metrics=await page.evaluate(()=>{
   const box=id=>document.getElementById(id).getBoundingClientRect();
   const a=box('stick'),b=box('hotbar'),c=box('actions'),w=box('world');
   const overlap=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;
   return {overflow:document.documentElement.scrollWidth>innerWidth,aspectError:Math.abs(w.width/w.height-camera.w/camera.h),controlsOverlap:overlap(a,b)||overlap(a,c)||overlap(b,c),targets:[...document.querySelectorAll('#mobile-controls button')].every(e=>e.getBoundingClientRect().width>=44&&e.getBoundingClientRect().height>=44),worldVisible:w.width>0&&w.height>0};
  });assert.equal(metrics.overflow,false);assert.ok(metrics.aspectError<.02);assert.equal(metrics.controlsOverlap,false);assert.ok(metrics.targets&&metrics.worldVisible)};
  const cdp=await page.context().newCDPSession(page);
  async function moveStick(){await page.locator('#stick').scrollIntoViewIfNeeded();const r=await page.locator('#stick').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+r.width*.36,y,id:1}]});await page.waitForFunction(()=>s.x>=10);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(()=>stickId===null&&pos.x===s.x&&pos.y===s.y);const end=await page.evaluate(()=>[s.x,s.y]);await page.waitForTimeout(350);assert.deepEqual(await page.evaluate(()=>[s.x,s.y]),end)}
  await layout();await reset();await moveStick();
  await reset();await page.locator('#world').focus();await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>s.y===7&&pos.y===7);
  await page.locator('[data-tool="hoe"]').tap();await page.locator('#action-button').tap();assert.equal(await page.evaluate(()=>s.plots['9,8']?.stage),-1);
  await page.locator('[data-tool="hand"]').tap();await page.locator('#action-button').tap();assert.equal(await page.evaluate(()=>s.plots['9,8']?.stage),0);
  await page.locator('[data-tool="water"]').tap();await page.locator('#action-button').tap();assert.equal(await page.evaluate(()=>s.plots['9,8']?.wet),true);
  await page.locator('#run-button').tap();assert.equal(await page.locator('#run-button').getAttribute('aria-pressed'),'true');
  const before=await page.evaluate(()=>({s:JSON.stringify(s),tool:document.getElementById('tool').value}));
  await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>matchMedia('(orientation:landscape)').matches&&Math.abs(world.getBoundingClientRect().width/world.getBoundingClientRect().height-camera.w/camera.h)<.02);await layout();
  assert.deepEqual(await page.evaluate(()=>({s:JSON.stringify(s),tool:document.getElementById('tool').value})),before);assert.equal(await page.locator('#run-button').getAttribute('aria-pressed'),'false');
  await reset();await moveStick();const position=await page.evaluate(()=>[s.x,s.y]);await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>matchMedia('(orientation:portrait)').matches&&Math.abs(world.getBoundingClientRect().width/world.getBoundingClientRect().height-camera.w/camera.h)<.02);await layout();assert.deepEqual(await page.evaluate(()=>[s.x,s.y]),position);
  await cdp.detach();
 }else{
  assert.equal(await page.locator('#stick').isVisible(),false);assert.equal(await page.locator('#hotbar').isVisible(),true);
  await page.locator('#world').focus();await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>s.y===7&&pos.y===7);
 }
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await page.close()}}}finally{await browser.close()}
 console.log(JSON.stringify({revision,status:'TESTER_IMMERSIVE_HUD_SMOKE_PASS',remoteVerified:465,desktop:true,mobilePortrait:true,mobileLandscape:true,joystick:true,toolActions:true,rotationPreservesState:true,immersiveViewport:true,menuPausesInput:true,externalRequests:0,visualApproval:'NOT_GRANTED'}));
}
