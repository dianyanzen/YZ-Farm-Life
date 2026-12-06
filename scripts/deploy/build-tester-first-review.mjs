// Build-only Tester review. Exact public source refs; never use player data or credentials.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
const tools=resolve(process.env.YZ_QA_TOOLS||process.cwd());
const require=createRequire(join(tools,'package.json'));
const sharp=require('sharp'),{chromium}=require('@playwright/test');
const portable=require('@sparticuz/chromium');
const chromiumPath=await (portable.default||portable).executablePath();
const base='30ed8adaca8b38e8cdf6f997516a348c80a24fe1';
const engineering='2e45d12153ab4b09546004936805b8484d16b0bd';
const art='d1982c21daab22b075c45ec00db0cbc195e82882';
const root=mkdtempSync(join(tmpdir(),'yz-review-')),source=join(root,'source'),release=join(root,'release');
const git=(...a)=>execFileSync('git',a,{cwd:source,maxBuffer:64*1024*1024});
const run=(cmd,args,cwd=source,env=process.env)=>execFileSync(cmd,args,{cwd,env,stdio:'inherit',timeout:600000});
const hash=b=>createHash('sha256').update(b).digest('hex');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Scoped production-art bindings: each asset belongs to one existing fixture.
// These are presentation-only review placements in the existing blocked footprint.
const bindingSpecs=[
 {id:'WAT-14-CLOSED',owner:'psl02-faucet-closed-state',object:'faucet',state:'closed'},
 {id:'WAT-14-OPEN',owner:'psl02-faucet-open-state',object:'faucet',state:'open'},
 {id:'HOM-11',owner:'yanzen-home-porch-wall-lantern',object:'home',fraction:.67,inset:18,w:6,h:10},
 {id:'SHD-11',owner:'yanzen-tool-shed-empty-bucket',object:'shed',fraction:.83,inset:2,w:9,h:10},
 {id:'WRG-17',owner:'inggit-warung-menu-board',object:'warung',fraction:.85,inset:2,w:12,h:15},
 {id:'LST-07',owner:'yanzen-livestock-chicken-waterer',object:'coop',fraction:.82,inset:2,w:10,h:13},
 {"id":"HOM-10","owner":"yanzen-home-porch-bench","object":"home","fraction":0.19,"inset":4,"w":22,"h":12},
 {"id":"HOM-12","owner":"yanzen-home-door-doormat","object":"home","fraction":0.5,"inset":1,"w":14,"h":3},
 {"id":"SHD-06","owner":"yanzen-tool-shed-tool-rack","object":"shed","fraction":0.25,"inset":24,"w":15,"h":18},
 {"id":"SHD-08","owner":"yanzen-tool-shed-fertilizer-sack","object":"shed","fraction":0.4,"inset":3,"w":8,"h":12},
 {"id":"SHD-09","owner":"yanzen-tool-shed-seed-sack","object":"shed","fraction":0.58,"inset":3,"w":8,"h":12},
 {"id":"SHD-10","owner":"yanzen-tool-shed-storage-crate","object":"shed","fraction":0.73,"inset":19,"w":13,"h":10},
 {"id":"WRG-12","owner":"inggit-warung-coffee-glass","object":"table","fraction":0.23,"inset":2,"w":4,"h":5},
 {"id":"WRG-13","owner":"inggit-warung-tea-glass","object":"table","fraction":0.77,"inset":2,"w":4,"h":5},
 {"id":"WRG-14","owner":"inggit-warung-meal-plate","object":"table","fraction":0.5,"inset":8,"w":8,"h":4},
 {"id":"WRG-18","owner":"inggit-warung-hanging-lantern","object":"warung","fraction":0.17,"inset":32,"w":7,"h":12},
 {"id":"WRG-20","owner":"inggit-warung-waste-bin","object":"warung","fraction":0.08,"inset":2,"w":10,"h":14},
 {"id":"LST-04","owner":"yanzen-livestock-chicken-nest","object":"coop","fraction":0.24,"inset":3,"w":14,"h":7},
 {"id":"LST-11","owner":"yanzen-livestock-rice-straw-bundle","object":"coop","fraction":0.24,"inset":15,"w":12,"h":7},
 {"id":"LST-12","owner":"yanzen-livestock-chicken-feed-sack","object":"coop","fraction":0.53,"inset":3,"w":10,"h":12}
];
function transformProductionBindings(html,bindings){
 const replace=(from,to)=>{assert.equal(html.split(from).length,2,'Production binding source marker changed');html=html.replace(from,to)};
 const code='const productionBindings='+JSON.stringify(bindings)+';\n'+productionClient.toString()+'\nconst production=productionClient();\n';
 replace('const reviewProps=',code+'const reviewProps=');
 replace('function drawObject(o){if(drawReviewProp(o))return;', 'function drawObjectBaseline(o){if(drawReviewProp(o))return;');
 replace('function actor(', 'function drawObject(o){if(production.paintFaucet(o))return;drawObjectBaseline(o);production.paintAttachments(o)}\n function actor(');
 replace('await loadLivingMasters();$("world").hidden=false;', 'await loadLivingMasters();await production.load();$("world").hidden=false;');
 replace('<small id="living-art-status" role="status">Memuat aset hidup terbaru...</small>', '<small id="living-art-status" role="status">Memuat aset hidup terbaru...</small><p><label><input id="production-art-toggle" type="checkbox" checked> Detail HD baru (kandidat)</label></p><small id="production-art-status" role="status">Memuat detail HD...</small>');
 const coreBlock=t=>t.slice(t.indexOf('const core='),t.indexOf('})();const manifest=')+4);
 const core=new Function(coreBlock(html)+';return core')();
 const rectangles=[];
 for(const p of bindings){
  const o=core.D.objects.find(o=>o[0]===p.object);assert.ok(o,p.object);
  if(!p.state){
   const [, ,x,y,w,h]=o,px=x+w*p.fraction,py=y+h-p.inset/20;
   assert.ok(px>=x&&px<x+w&&py>=y&&py<y+h&&core.blocked(Math.floor(px),Math.floor(py)),'Attachment anchor outside protected object: '+p.id);
   const b={id:p.id,object:p.object,left:px*20-p.w/2,right:px*20+p.w/2,top:py*20-p.h,bottom:py*20};
   assert.ok(b.left>=x*20&&b.right<=(x+w)*20&&b.top>=y*20&&b.bottom<=(y+h)*20,'Attachment silhouette envelope outside footprint: '+p.id);
   for(const old of rectangles.filter(r=>r.object===p.object))assert.ok(!(b.left<old.right&&b.right>old.left&&b.top<old.bottom&&b.bottom>old.top),'Attachment envelopes overlap: '+p.id+' / '+old.id);
   rectangles.push(b);
  }
 }
 assert.equal(core.selfTest(),69);
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new Function(scripts[0][1]);
 return html;
}
function productionClient(){
 const loaded=new Map(),errors=[],drawn=new Set();
 let lastFaucet=null;
 const enabled=()=>!$("blueprint-only").checked&&$("production-art-toggle").checked;
 async function load(){
  for(const p of productionBindings){
   let im;
   try{
    const res=await fetch('/lab/psl02-review/masters/'+p.file,{credentials:'omit',redirect:'error'});
    if(!res.ok)throw Error('missing');
    const bytes=await res.arrayBuffer();
    if(bytes.byteLength!==p.bytes||hex(await crypto.subtle.digest('SHA-256',bytes))!==p.sha256)throw Error('hash');
    im=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    if(im.width!==p.width||im.height!==p.height)throw Error('dimensions');
    const bounds=livingBounds(im);
    if(bounds.some((v,i)=>Math.abs(v-p.bounds[i])>2))throw Error('alpha bounds');
    loaded.set(p.id,{im,bounds});
   }catch(e){if(im)im.close();errors.push(p.id+': '+e.message)}
  }
  $("production-art-status").textContent=loaded.size+'/'+productionBindings.length+' detail HD • '+errors.length+' gagal; fallback lama/dummy aktif • visual PENDING';
 }
 function paint(p,x,y){
  const a=loaded.get(p.id);if(!a)return false;
  const [l,t,r,b]=a.bounds,k=Math.min(p.w/(r-l),p.h/(b-t));
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(a.im,x-(l+r)*k/2,y-b*k,a.im.width*k,a.im.height*k);ctx.restore();
  drawn.add(p.id);return true;
 }
 function paintAttachments(o){
  if(!enabled())return;
  for(const p of productionBindings.filter(p=>!p.state&&p.object===o[0])){
   const x=(o[2]+o[4]*p.fraction)*TILE,y=(o[3]+o[5])*TILE-p.inset;
   if(!paint(p,x,y)){
    // Owner-authorized local review dummy; no final artwork or gameplay claim.
    ctx.save();ctx.fillStyle='#a49a7d';ctx.fillRect(x-p.w/2,y-p.h,p.w,p.h);
    ctx.strokeStyle='#615a48';ctx.strokeRect(x-p.w/2,y-p.h,p.w,p.h);ctx.restore();
   }
  }
 }
 function paintFaucet(o){
  if(o[0]!=='faucet'||!enabled()||!$("living-art-toggle").checked){if(o[0]==='faucet')lastFaucet=null;return false}
  const closed=loaded.get('WAT-14-CLOSED'),open=loaded.get('WAT-14-OPEN');
  // Pair admission is atomic; never show the wrong state when one image is missing.
  if(!closed||!open||closed.im.width!==open.im.width||closed.im.height!==open.im.height){lastFaucet=null;return false}
  const key=s.irrigation?'WAT-14-OPEN':'WAT-14-CLOSED',a=loaded.get(key);
  const [l,t,r,b]=closed.bounds,ob=open.bounds;
  const k=Math.min(13/(Math.max(r,ob[2])-Math.min(l,ob[0])),15/(Math.max(b,ob[3])-Math.min(t,ob[1])));
  const x=(o[2]+o[4]/2)*TILE,y=(o[3]+o[5])*TILE;
  ctx.save();
  // The new state art contains the tap only. Its basin/support is intentionally dummy.
  ctx.fillStyle='#766d58';ctx.fillRect(x-8,y-6,16,5);
  ctx.fillStyle='#b4a88d';ctx.fillRect(x-7,y-7,14,4);
  ctx.fillStyle='#887e6c';ctx.fillRect(x-3,y-15,6,8);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(a.im,x-(l+r)*k/2,y-6-b*k,a.im.width*k,a.im.height*k);ctx.restore();
  drawn.add(key);lastFaucet=key;
  // Keep the previous layer's diagnostics separate; no claim its artwork was drawn.
  return true;
 }
 return {load,paintFaucet,paintAttachments,loaded,errors,drawn,get lastFaucet(){return lastFaucet}};
}

mkdirSync(source);
try{
 run('git',['init','-q']);run('git',['remote','add','origin','https://github.com/dianyanzen/YZ-Farm-Life.git']);
 for(const sha of [base,engineering,art]){
  run('git',['fetch','--depth=1','--no-tags','origin',sha]);
  assert.equal(git('rev-parse','FETCH_HEAD').toString().trim(),sha);
 }
 run('git',['checkout','--detach',engineering]);
 run(process.execPath,['tests/game-world-projection.mjs']);
 run(process.execPath,['tests/game-farm-projection.mjs']);
 run(process.execPath,['--test','scripts/migration/psl02-farm-projection.test.mjs']);
 const {farmRenderCells,resolveFarmTile}=await import('file://'+join(source,'src/lib/game/farm-projection.mjs'));
 const mapped=farmRenderCells([],'hd').map(p=>({id:p.index+1,x:p.x,y:p.y,legacyX:p.canonicalX,legacyY:p.canonicalY}));
 assert.equal(mapped.length,48);for(const p of mapped)assert.deepEqual(resolveFarmTile('field','hd',p),{x:p.legacyX,y:p.legacyY});
 run('git',['checkout','--detach',base]);
 run(process.execPath,['scripts/deploy/build-psl02-hd-art-tester.mjs',release],source,{...process.env,YZ_QA_TOOLS:tools,CHROMIUM_PATH:chromiumPath});
 const old=JSON.parse(readFileSync(join(release,'lab/psl02-review/summary.json'),'utf8'));
 assert.equal(old.revision,base);assert.equal(old.status,'SCOPED_BROWSER_QA_PASS');
 const prefix='game-assets/candidates/environments/psl02/production-masters/';
 const manifest=JSON.parse(git('show',art+':'+prefix+'manifest.json').toString().replace(/^\uFEFF/,''));
 assert.equal(new Set(bindingSpecs.map(p=>p.id)).size,bindingSpecs.length);assert.equal(new Set(bindingSpecs.map(p=>p.owner)).size,bindingSpecs.length);
 assert.equal(manifest.assets.length,136);
 const rows=[],seen=new Set(),rejected=[],bindings=[];
 const assetsDir=join(release,'lab/psl02-review/masters');mkdirSync(assetsDir);
 for(const x of manifest.assets){
  const p=x.candidateFile||x.sourceFile,digest=x.candidateSHA256||x.sourceSHA256;
  assert.match(x.assetId,/^[A-Z]+-\d+(?:-[A-Z]+)?$/);
  assert.match(p,/^(?:masters|derived)\/[A-Za-z0-9_-]+\.png$/);
  assert.match(digest,/^[a-f0-9]{64}$/i);
  assert.match(x.provenance,/ImageGen|Python|procedural|deterministic|CPU/i);
  assert.equal(x.status,'HD_MASTER_CANDIDATE_NOT_RUNTIME_APPROVED');assert.ok(!seen.has(p));seen.add(p);
  const bytes=git('show',art+':'+prefix+p);assert.equal(hash(bytes),digest.toLowerCase(),x.assetId+' source hash');
  const meta=await sharp(bytes).metadata();assert.equal(meta.format,'png');
  assert.ok(meta.width>0&&meta.height>0&&meta.width<=4096&&meta.height<=4096);
  const small=await sharp(bytes).resize({width:384,height:384,fit:'inside',withoutEnlargement:true}).png({compressionLevel:9}).toBuffer();
  const file=x.assetId.toLowerCase()+'.png';assert.ok(!existsSync(join(assetsDir,file)));
  writeFileSync(join(assetsDir,file),small);
  rows.push({id:x.assetId,name:String(x.name),owner:String(x.ownerId),file,sha256:hash(small),sourceSHA256:digest.toLowerCase(),sourceWidth:meta.width,sourceHeight:meta.height,review:'PENDING'});
  const spec=bindingSpecs.find(p=>p.id===x.assetId);
  if(spec){
   assert.equal(x.ownerId,spec.owner);assert.equal(meta.hasAlpha,true);
   const {data,info}=await sharp(small).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const bounds=[info.width,info.height,0,0];let transparent=false;
   for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const a=data[(y*info.width+x)*4+3];if(a===0)transparent=true;if(a>=16){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x+1);bounds[3]=Math.max(bounds[3],y+1)}}
   assert.ok(transparent&&bounds[2]>bounds[0]&&bounds[3]>bounds[1]);
   bindings.push({...spec,file,sha256:hash(small),bytes:small.length,width:info.width,height:info.height,bounds});
  }
 }
 assert.equal(bindings.length,bindingSpecs.length);assert.equal(new Set(bindings.map(b=>b.sha256)).size,bindings.length);
 const pair=bindings.filter(b=>b.state);assert.equal(pair.length,2);assert.equal(pair[0].width,pair[1].width);assert.equal(pair[0].height,pair[1].height);
 const playable=join(release,'lab/psl02/index.html');
 const baseline=readFileSync(playable,'utf8'),integrated=transformProductionBindings(baseline,bindings);
 const coreBlock=t=>t.slice(t.indexOf('const core='),t.indexOf('})();const manifest=')+4);
 assert.equal(coreBlock(integrated),coreBlock(baseline));writeFileSync(playable,integrated);
 const cards=rows.map(r=>'<article><img loading="lazy" src="masters/'+esc(r.file)+'" alt="'+esc(r.name)+'"><h2>'+esc(r.id)+' · '+esc(r.name)+'</h2><p>'+esc(r.owner)+' · '+r.sourceWidth+' × '+r.sourceHeight+'</p></article>').join('');
 const points=mapped.map(p=>'<div class="cell" style="grid-column:'+(p.x+1)+';grid-row:'+(p.y+1)+'" title="Legacy '+p.legacyX+','+p.legacyY+'">'+p.id+'</div>').join('');
 const html='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PSL-02 — Review aset terbaru</title><style>body{font:15px system-ui;margin:0;padding:16px;background:#233229;color:#f9efd7}main{max-width:1200px;margin:auto}a{color:#ffe4a4}p{line-height:1.5}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:10px}article{padding:9px;background:#354b3a;border-radius:10px;overflow-wrap:anywhere}img{width:100%;aspect-ratio:1;object-fit:contain;background:#6d945e;border-radius:6px}h2{font-size:14px;margin:8px 0}article p{font-size:12px;margin:4px 0}.map{display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(16,20px);max-width:440px;gap:2px}.cell{display:grid;place-items:center;background:#876849;color:white;border-radius:2px;font-size:11px}</style><main><h1>Review aset PSL-02</h1><p><a href="/lab/psl02/">Mainkan lab PSL-02</a> · <a href="/lab/psl02-review/">Bukti visual</a> · <a href="/lab/psl02-review/masters.json">Manifest QA</a></p><p>136 kandidat artwork terbaru. '+bindings.length+' file kandidat terhubung ke lab (dua state keran dan detail bangunan/meja/kandang); skala, penempatan dan persetujuan visual masih diperlukan. Penyangga keran bersifat dummy.</p><p>Artwork: '+art.slice(0,12)+' · Engineering: '+engineering.slice(0,12)+'</p><div class="cards">'+cards+'</div><h2>48 identitas petak legacy → HD</h2><p>Pemetaan dari modul runtime yang sama; ini bukan aktivasi navigasi atau save HD.</p><div class="map">'+points+'</div></main></html>';
 writeFileSync(join(release,'lab/psl02-review/masters.html'),html);
 const links='<p><a href="/lab/psl02-review/masters">Review 136 aset Codex terbaru</a></p><p><a href="/lab/psl02-review/production-faucet-desktop.png">Keran HD desktop</a> · <a href="/lab/psl02-review/production-east-desktop.png">Warung dan kandang HD desktop</a> · <a href="/lab/psl02-review/production-east-mobile.png">Warung HD mobile</a></p>';
 for(const p of ['index.html','lab/index.html','lab/psl02-review/index.html']){
  const path=join(release,p),s=readFileSync(path,'utf8');
  const next=s.includes('</main>')?s.replace('</main>',links+'</main>'):s.replace('</html>',links+'</html>');
  assert.notEqual(s,next);writeFileSync(path,next);
 }
 const csp="default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self' blob: data:;connect-src 'self' blob: data:;object-src 'none';base-uri 'none';form-action 'none'";
 const server=createServer((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.method!=='GET'||!/^\/lab\/(?:psl02\/|psl02-review\/)[A-Za-z0-9_./-]*$/.test(p)||p.split('/').includes('..')){res.writeHead(404).end();return}
  const key=p.endsWith('/')?p+'index.html':p;
  if(!/\.(?:html|png|json)$/.test(key)){res.writeHead(404).end();return}
  const file=join(release,key.slice(1));try{const bytes=readFileSync(file);res.writeHead(200,{'Content-Type':key.endsWith('.png')?'image/png':key.endsWith('.json')?'application/json':'text/html; charset=utf-8','Content-Security-Policy':csp});res.end(bytes)}catch{res.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;const results=[];
 try{
  browser=await chromium.launch({headless:true,executablePath:chromiumPath,args:['--no-sandbox']});
  for(const [device,viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]]){
   const page=await browser.newPage({viewport,hasTouch:device==='mobile'});const errors=[],outbound=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){outbound.push(r.request().url());return r.abort()}return r.continue()});
   await page.goto(origin+'/lab/psl02-review/masters.html');
   assert.equal(await page.locator('article').count(),136);
   assert.equal(await page.locator('.cell').count(),48);
   const decoded=await page.evaluate(async()=>{const images=[...document.images];for(const i of images)i.loading='eager';await Promise.all(images.map(i=>i.decode()));return images.filter(i=>i.naturalWidth>0).length});
   assert.equal(decoded,136);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   await page.goto(origin+'/lab/psl02/');
   await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('V3_READY'),null,{timeout:120000});
   assert.deepEqual(await page.evaluate(()=>production.errors),[]);
   assert.equal(await page.evaluate(()=>production.loaded.size),bindings.length);
   await page.waitForFunction(n=>production.drawn.size===n&&production.lastFaucet==='WAT-14-CLOSED',bindings.length-1);
   assert.equal(await page.evaluate(()=>core.selfTest()),69);
   // Actual existing target/approach/action path, not a forced state assignment.
   await page.evaluate(()=>{const o=core.D.objects.find(o=>o[0]==='faucet');target(o[2],o[3])});
   await page.waitForFunction(()=>s.irrigation&&production.lastFaucet==='WAT-14-OPEN',null,{timeout:30000});
   await page.screenshot({path:join(release,'lab/psl02-review/production-faucet-'+device+'.png')});
   await page.evaluate(()=>{const o=core.D.objects.find(o=>o[0]==='faucet');target(o[2],o[3])});
   await page.waitForFunction(()=>!s.irrigation&&production.lastFaucet==='WAT-14-CLOSED');
   await page.evaluate(()=>{document.getElementById('production-art-toggle').checked=false;production.drawn.clear()});
   await page.waitForFunction(()=>production.lastFaucet===null);
   assert.equal(await page.evaluate(()=>production.drawn.size),0);
   await page.evaluate(()=>{document.getElementById('production-art-toggle').checked=true});
   await page.waitForFunction(n=>production.drawn.size===n,bindings.length-1);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   // All bound owners must be drawn, not just a count of arbitrary images.
   const visible=await page.evaluate(()=>[...production.drawn].sort());
   assert.deepEqual(visible,bindings.filter(p=>p.state!=='open').map(p=>p.id).sort());
   await page.evaluate(()=>{queue=core.route(s,[core.D.targets.warung]);autoRun=true});
   await page.waitForFunction(()=>s.x===core.D.targets.warung[0]&&s.y===core.D.targets.warung[1]&&pos.x===s.x&&pos.y===s.y,null,{timeout:30000});
   await page.screenshot({path:join(release,'lab/psl02-review/production-east-'+device+'.png')});
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   results.push({device,decoded,productionBindings:bindings.length,faucetToggle:'PASS',fallbackToggle:'PASS',eastRoute:'PASS',status:'PASS',externalRequests:0,pageErrors:0});
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],outbound=[];
  try{
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){outbound.push(u.href);return r.abort()}if(/\/masters\/(?:wat-14-open|hom-10)\.png$/.test(u.pathname))return r.fulfill({status:404,body:'missing fixture'});return r.continue()});
   await page.goto(origin+'/lab/psl02/');await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('V3_READY'),null,{timeout:120000});
   assert.equal(await page.evaluate(()=>production.loaded.size),bindings.length-2);
   assert.equal(await page.evaluate(()=>production.errors.length),2);
   assert.equal(await page.evaluate(()=>production.lastFaucet),null);
   await page.evaluate(()=>{const o=core.D.objects.find(o=>o[0]==='faucet');target(o[2],o[3])});
   await page.waitForFunction(()=>s.irrigation,null,{timeout:30000});
   assert.equal(await page.evaluate(()=>production.lastFaucet),null);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   results.push({device:'desktop-missing-assets-fixture',missing:2,gameplay:'PASS',baselineFaucet:'PASS',status:'PASS'});
  }finally{await page.close()}
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
 const report={status:'SCOPED_REVIEW_PASS',base,engineering,art,assets:rows.length,results,rows,plotMapping:mapped,productionBindings:bindings,visualApproval:'PENDING',runtimeAdmission:'NOT_GRANTED',officialRelease:'NOT_GRANTED'};
 writeFileSync(join(release,'lab/psl02-review/masters.json'),JSON.stringify(report,null,2));
 const out=join(tools,'dist');assert.ok(!existsSync(out));cpSync(release,out,{recursive:true});
 console.log('TESTER_REVIEW_BUILD_PASS '+JSON.stringify({base,engineering,art,assets:rows.length,results,visualApproval:'PENDING'}));
}finally{rmSync(root,{recursive:true,force:true})}
