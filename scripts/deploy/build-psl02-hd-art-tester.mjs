// Scoped Tester assembly and browser QA. Never deploy or read credentials.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,realpathSync,statSync} from 'node:fs';
import {resolve,join,dirname,relative,sep,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {transform} from './psl02-native-art-overlay.mjs';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const out=resolve(process.argv[2]||'');
assert.equal(process.argv.length,3,'Usage: node scripts/deploy/build-psl02-hd-art-tester.mjs <new external output directory>');
const rel=relative(root,out);assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output must be outside repository');assert.ok(!existsSync(out),'Output already exists');
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024});
const gitText=(...args)=>git(...args).toString('utf8').trim();
assert.equal(gitText('status','--porcelain'),'','Clean checkout required');
const revision=gitText('rev-parse','HEAD');
const plan=JSON.parse(readFileSync(join(root,'game-assets/candidates/environments/psl02/tester-integration-plan.json'),'utf8'));
assert.equal(plan.rows.length,24);assert.equal(new Set(plan.rows.map(r=>r.owner)).size,24);assert.equal(new Set(plan.rows.map(r=>r.sha256)).size,24);
const livingPlan={"schemaVersion":1,"sourceRevision":"feat/psl02-living-world-integration-20261206","rows":[{"owner":"nursery","name":"nursery-01.png","sourceBlob":"e216681f3053a8ff89d814d8c113708003875c87","sourceBytes":1269327,"sourceWidth":1536,"sourceHeight":1024,"displayWidth":36,"displayHeight":30,"path":"game-assets/masters/psl02/candidates/nursery-01.png"},{"owner":"faucet","name":"faucet-01.png","sourceBlob":"4c3fdb7b19e3304b2e7ddf88165e3ef3b2eff365","sourceBytes":627194,"sourceWidth":1159,"sourceHeight":1358,"displayWidth":30,"displayHeight":40,"path":"game-assets/masters/psl02/candidates/faucet-01.png"},{"owner":"tank","name":"tank-stand-01.png","sourceBlob":"de878e58d08fea7558e34e865e7a3828c18ca58e","sourceBytes":1327658,"sourceWidth":1254,"sourceHeight":1254,"displayWidth":38,"displayHeight":42,"part":"stand","path":"game-assets/masters/psl02/candidates/tank-stand-01.png"},{"owner":"tank","name":"water-tank-01.png","sourceBlob":"89c707264ab1261cb79abb32cf51b18a6d1e486e","sourceBytes":1145575,"sourceWidth":1150,"sourceHeight":1368,"displayWidth":36,"displayHeight":48,"part":"vessel","path":"game-assets/masters/psl02/candidates/water-tank-01.png"},{"owner":"compost","name":"compost-01.png","sourceBlob":"62f398822356f123bcd9a153dd2179a2b5b48d5e","sourceBytes":2041505,"sourceWidth":1254,"sourceHeight":1254,"displayWidth":36,"displayHeight":36,"path":"game-assets/masters/psl02/candidates/compost-01.png"},{"owner":"banana","name":"banana-01.png","sourceBlob":"2c9e6bbacc1fe8fbf25f5d7ff6c04a03284e3c1d","sourceBytes":1251101,"sourceWidth":1312,"sourceHeight":1199,"displayWidth":96,"displayHeight":82,"path":"game-assets/masters/psl02/candidates/banana-01.png"},{"owner":"tree1","name":"tree-01.png","sourceBlob":"a66577ad16b0fa76c6d92358a51904406c0c1544","sourceBytes":1393927,"sourceWidth":1312,"sourceHeight":1199,"displayWidth":120,"displayHeight":112,"path":"game-assets/masters/psl02/candidates/tree-01.png"},{"owner":"tree2","name":"tree-02.png","sourceBlob":"0489b293efb1c2ac71d34c2b669e5dc0de5a877e","sourceBytes":1389104,"sourceWidth":1312,"sourceHeight":1199,"displayWidth":112,"displayHeight":96,"path":"game-assets/masters/psl02/candidates/tree-02.png"},{"owner":"tree3","name":"tree-03.png","sourceBlob":"39d0a35b43b94b503b7e6c3d6b418b090f80102d","sourceBytes":1353209,"sourceWidth":1312,"sourceHeight":1199,"displayWidth":120,"displayHeight":108,"path":"game-assets/masters/psl02/candidates/tree-03.png"},{"owner":"tree4","name":"tree-04.png","sourceBlob":"6c36dcc37e42fd79dbb21f54ca299d624bc6a1f0","sourceBytes":1471970,"sourceWidth":1224,"sourceHeight":1285,"displayWidth":112,"displayHeight":126,"path":"game-assets/masters/psl02/candidates/tree-04.png"}]};
const require=createRequire(process.env.YZ_QA_TOOLS?join(resolve(process.env.YZ_QA_TOOLS),'package.json'):join(root,'package.json'));
const sharp=require('sharp');const {chromium}=require('@playwright/test');
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
const prefix='experiments/pasirluyu-hd-vertical-slice/tester-lab/';
const allowed=p=>/^(?:index\.html|lab\/(?:index\.html|hd-rendering\.html|psl02-revitalization\.html|psl02-master-v2\.png|psl02\/(?:index\.html|assets\/frames\/manifest\.json|assets\/(?:frames|environment|procedural)\/[A-Za-z0-9_./-]+\.png)))$/.test(p)&&!p.split('/').includes('..');
const names=gitText('ls-tree','-r','--name-only','HEAD','--',prefix).split('\n').map(p=>p.slice(prefix.length)).filter(p=>p==='index.html'||p.startsWith('lab/'));
assert.equal(names.length,464,'Unexpected Tester source inventory');
const files=new Map();
for(const p of names){assert.ok(allowed(p),p);files.set(p,readFileSync(join(root,prefix,p)))}
const config=Buffer.from('eyJjbGVhblVybHMiOnRydWUsImdpdCI6eyJkZXBsb3ltZW50RW5hYmxlZCI6ZmFsc2V9LCJoZWFkZXJzIjpbeyJzb3VyY2UiOiIvKC4qKSIsImhlYWRlcnMiOlt7ImtleSI6IkNvbnRlbnQtU2VjdXJpdHktUG9saWN5IiwidmFsdWUiOiJkZWZhdWx0LXNyYyAnc2VsZic7IHNjcmlwdC1zcmMgJ3NlbGYnICd1bnNhZmUtaW5saW5lJzsgc3R5bGUtc3JjICdzZWxmJyAndW5zYWZlLWlubGluZSc7IGltZy1zcmMgJ3NlbGYnIGJsb2I6IGRhdGE6OyBjb25uZWN0LXNyYyAnc2VsZic7IG9iamVjdC1zcmMgJ25vbmUnOyBiYXNlLXVyaSAnbm9uZSc7IGZvcm0tYWN0aW9uICdub25lJyJ9XX1dfQ==','base64');
assert.equal(hash('sha1',config),'16e53f1537a5ff5c68a11df66340b29aa458fd8d');files.set('vercel.json',config);
async function fetchLegacy(){
 const response=await fetch('https://yanzen-fl-tester.vercel.app/assets/A01-HD-Prototype.zip',{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(120000)});
 assert.equal(response.status,200);const reader=response.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>64*1024*1024){await reader.cancel();throw Error('Legacy archive exceeds limit')}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
 const b=Buffer.concat(chunks,size);assert.equal(hash('sha1',b),'38da796a886427bd9f5d95dfcf605a558348ad85','Legacy archive mismatch');return b;
}
files.set('assets/A01-HD-Prototype.zip',await fetchLegacy());
const entry='lab/psl02/index.html',old=files.get(entry).toString('utf8'),html=transform(old,plan);
const coreBlock=t=>t.slice(t.indexOf('const core='),t.indexOf('})();const manifest=')+4);
assert.equal(coreBlock(old),coreBlock(html));const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new Function(scripts[0][1]);
const core=new Function(coreBlock(html)+';return core')();
assert.equal(core.selfTest(),69);assert.deepEqual(core.audit(),{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:814});
for(const r of plan.rows.filter(r=>r.at)){assert.ok(!core.blocked(Math.floor(r.at[0]),Math.floor(r.at[1]))&&!core.farm(Math.floor(r.at[0]),Math.floor(r.at[1])),'Scenery ground blocked: '+r.owner)}
files.set(entry,Buffer.from(html));
for(const p of ['index.html','lab/index.html']){
 let h=files.get(p).toString('utf8');assert.ok(h.includes('Mainkan PSL-02'));
 h=h.replace('Mainkan PSL-02','Mainkan PSL-02 — HD Artwork').replace('Versi pilot yang bisa dimainkan.','Pilot interaktif dengan 24 artwork asli; visual masih kandidat.').replace('Uji gerakan, kebun dan lingkungan existing.','Uji gerakan, kebun dan 24 artwork asli dengan pembanding baseline.').replace('Versi yang bisa dimainkan masih menggunakan aset pilot.','Pilot HD memuat 24 kandidat artwork asli; persetujuan visual belum diberikan.');
 h=h.replace('</main>','<p><a href="/lab/psl02-review/">Bukti pengujian HD Artwork</a></p></main>');files.set(p,Buffer.from(h));
}
const rows=[];
for(const r of plan.rows){
 assert.match(r.owner,/^[a-z0-9-]+$/);assert.match(r.sha256,/^[a-f0-9]{64}$/);
 assert.match(r.path,/^game-assets\/(?:candidates\/environments\/psl02\/(?:production-masters|ywis-hd)\/masters|masters\/psl02\/candidates)\/[A-Za-z0-9-]+\.png$/);
 let bytes;
 if(r.sourceRef===plan.mainArtRevision){
  try{git('cat-file','-e',r.sourceRef+'^{commit}')}catch{git('fetch','--depth=1','origin',r.sourceRef)}
  bytes=git('show',r.sourceRef+':'+r.path);
 }else{assert.equal(r.sourceRef,plan.sourceRevision);bytes=readFileSync(join(root,r.path))}
 assert.equal(hash('sha256',bytes),r.sha256,'Master hash mismatch: '+r.owner);
 const meta=await sharp(bytes).metadata();assert.equal(meta.format,'png');assert.equal(meta.hasAlpha,true);assert.deepEqual([meta.width,meta.height],r.canvas);
 const limit=r.maxH>=40?512:256;
 const output=await sharp(bytes).resize({width:limit,height:limit,fit:'inside',withoutEnlargement:true,kernel:'lanczos3'}).ensureAlpha().png({compressionLevel:9}).toBuffer();
 const {data,info}=await sharp(output).raw().toBuffer({resolveWithObject:true});assert.equal(info.channels,4);
 let x0=info.width,y0=info.height,x1=0,y1=0;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>=32){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}
 assert.ok(x0>0&&y0>0&&x1<info.width&&y1<info.height&&x1>x0&&y1>y0,'Alpha edge or empty: '+r.owner);
 const normalized=[x0/info.width,y0/info.height,x1/info.width,y1/info.height],expected=r.bounds.map((v,i)=>v/r.canvas[i%2]);
 assert.ok(normalized.every((v,i)=>Math.abs(v-expected[i])<=.025),'Unexpected alpha silhouette bounds: '+r.owner);
 assert.ok(output.length<=1048576);
 const file=r.owner+'.png';files.set('lab/psl02/assets/native/'+file,output);rows.push({owner:r.owner,id:r.id,file,sourceSha256:r.sha256,sha256:hash('sha256',output),width:info.width,height:info.height,bytes:output.length,visibleAlphaBounds32:[x0,y0,x1,y1]});
}
const totalNativeBytes=rows.reduce((n,r)=>n+r.bytes,0);assert.ok(totalNativeBytes<=6*1024*1024,'Native asset budget exceeded');
const manifest={schemaVersion:1,revision,sourceRevision:plan.sourceRevision,status:'REVIEW_CANDIDATE',rows};
files.set('lab/psl02/assets/native/manifest.json',Buffer.from(JSON.stringify(manifest,null,2)));

const livingRows=[];
const alphaBounds=async bytes=>{
 const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let x0=info.width,y0=info.height,x1=0,y1=0;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>=16){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}
 assert.ok(x0>0&&y0>0&&x1<info.width&&y1<info.height&&x1>x0&&y1>y0,"Living alpha edge or empty");
 return [x0,y0,x1,y1];
};
for(const r of livingPlan.rows){
 assert.match(r.path,/^game-assets\/masters\/psl02\/candidates\/[A-Za-z0-9-]+\.png$/);
 const bytes=readFileSync(join(root,r.path));assert.equal(bytes.length,r.sourceBytes,"Living source bytes mismatch: "+r.name);
 const blob=hash("sha1",Buffer.concat([Buffer.from("blob "+bytes.length+String.fromCharCode(0)),bytes]));assert.equal(blob,r.sourceBlob,"Living Git blob mismatch: "+r.name);
 const meta=await sharp(bytes).metadata();assert.equal(meta.format,"png");assert.equal(meta.hasAlpha,true);assert.deepEqual([meta.width,meta.height],[r.sourceWidth,r.sourceHeight]);
 const output=await sharp(bytes).resize({width:512,height:512,fit:'inside',withoutEnlargement:true,kernel:'lanczos3'}).ensureAlpha().png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
 const outMeta=await sharp(output).metadata();assert.ok(outMeta.width>0&&outMeta.height>0&&outMeta.width<=512&&outMeta.height<=512);
 const visibleAlphaBounds32=await alphaBounds(output);const file=r.name;files.set("lab/psl02/assets/living/"+file,output);
 livingRows.push({owner:r.owner,name:r.name,part:r.part||null,file,sourceBlob:r.sourceBlob,sourceBytes:r.sourceBytes,sha256:hash("sha256",output),bytes:output.length,sourceWidth:r.sourceWidth,sourceHeight:r.sourceHeight,displayWidth:r.displayWidth,displayHeight:r.displayHeight,width:outMeta.width,height:outMeta.height,visibleAlphaBounds32});
}
const totalLivingBytes=livingRows.reduce((n,r)=>n+r.bytes,0);assert.ok(totalLivingBytes<=16*1024*1024,"Living asset budget exceeded");
const livingManifest={schemaVersion:1,revision,sourceRevision:livingPlan.sourceRevision,status:"REVIEW_CANDIDATE",rows:livingRows};
files.set("lab/psl02/assets/living/manifest.json",Buffer.from(JSON.stringify(livingManifest,null,2)));
const reviewPrefix='lab/psl02-review/';
const reviewHtml='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';img-src \'self\';style-src \'unsafe-inline\';base-uri \'none\';form-action \'none\'"><title>PSL-02 — Bukti visual</title><style>body{margin:24px auto;padding:0 16px;max-width:1000px;background:#17261a;color:#faefd6;font:16px system-ui}img{max-width:100%;height:auto;border-radius:8px}a{color:#ffe8b6}figure{margin:20px 0}figcaption{margin:8px 0}</style><h1>PSL-02 — HD Artwork Candidate</h1><p>24 master asli + 10 aset hidup terbaru, ukuran dan posisi sementara. Hewan statis untuk tinjauan visual, bukan fitur baru. Persetujuan visual belum diberikan.</p><p><a href="/lab/psl02/">Mainkan PSL-02</a> · <a href="/lab/">Kembali ke Lab</a> · <a href="/lab/psl02-review/summary.json">Hasil QA</a></p><figure><figcaption>Baseline — kamera dan posisi yang sama</figcaption><img src="/lab/psl02-review/baseline-desktop.png" alt="Baseline kebun"></figure><figure><figcaption>Artwork HD — pekarangan dan kebun</figcaption><img src="/lab/psl02-review/hd-desktop.png" alt="Artwork kandidat kebun"></figure><figure><figcaption>Artwork HD — Warung dan lingkungan timur</figcaption><img src="/lab/psl02-review/hd-east.png" alt="Warung dan vegetasi timur"></figure><figure><figcaption>Mobile portrait</figcaption><img src="/lab/psl02-review/hd-mobile.png" alt="Tampilan portrait"></figure><figure><figcaption>Mobile landscape</figcaption><img src="/lab/psl02-review/hd-landscape.png" alt="Tampilan landscape"></figure></html>';
files.set(reviewPrefix+'index.html',Buffer.from(reviewHtml));
function publicFile(p){return p==='/'?'index.html':p.endsWith('/')?p.slice(1)+'index.html':p.slice(1)}
const csp=JSON.parse(config.toString()).headers[0].headers[0].value;
const server=createServer((req,res)=>{
 if(req.method!=='GET'){res.writeHead(405).end();return}
 const p=new URL(req.url,'http://127.0.0.1').pathname;let key=publicFile(p);
 if(!files.has(key)&&files.has(key+'.html'))key+='.html';
 const bytes=files.get(key);if(!bytes){res.writeHead(404).end();return}
 const type=key.endsWith('.html')?'text/html; charset=utf-8':key.endsWith('.png')?'image/png':key.endsWith('.json')?'application/json':'application/octet-stream';
 res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':csp,'Cache-Control':'no-store'});res.end(bytes);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const results=[];let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [device,opts] of [['desktop',{viewport:{width:1280,height:900},deviceScaleFactor:1}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}]]){
  const page=await browser.newPage(opts),errors=[],external=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url()+' '+r.status())});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||r.request().method()!=='GET'){external.push(u.origin);return r.abort()}return r.continue()});
  try{
   await page.goto(origin+'/');await page.getByRole('link',{name:'Mainkan PSL-02 — HD Artwork'}).click();
   await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('V3_READY'),null,{timeout:120000});
   assert.equal(await page.evaluate(()=>nativeMasterImages.size),24);assert.equal(await page.evaluate(()=>nativeMasterError),null);
   assert.equal(await page.evaluate(()=>livingMasterImages.size),10);assert.equal(await page.evaluate(()=>livingMasterError),null);
   assert.ok(await page.evaluate(()=>livingPathCheck())>0);
   await page.waitForFunction(()=>nativeMasterDrawn.size===24&&livingMasterDrawn.size===9);
   assert.deepEqual(await page.evaluate(()=>core.audit()),core.audit());
   const layout=async()=>{const m=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,ratio:Math.abs(world.getBoundingClientRect().width/world.getBoundingClientRect().height-camera.w/camera.h),width:world.getBoundingClientRect().width}));assert.ok(!m.overflow&&m.ratio<.02&&m.width>0);return m};
   await layout();
   if(device==='desktop'){
    await page.evaluate(()=>{document.getElementById('native-art-toggle').checked=false;document.getElementById('living-art-toggle').checked=false;nativeMasterDrawn.clear();livingMasterDrawn.clear()});
    await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>nativeMasterDrawn.size),0);assert.equal(await page.evaluate(()=>livingMasterDrawn.size),0);
    files.set(reviewPrefix+'baseline-desktop.png',await page.screenshot());
    await page.evaluate(()=>{document.getElementById('native-art-toggle').checked=true;document.getElementById('living-art-toggle').checked=true});
    await page.waitForFunction(()=>nativeMasterDrawn.size===24&&livingMasterDrawn.size===9);
    files.set(reviewPrefix+'hd-desktop.png',await page.screenshot());
    await page.locator('#world').focus();await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>s.x===9&&s.y===7&&pos.y===7);
    await page.locator('[data-tool="hoe"]').click();await page.locator('#world').focus();await page.keyboard.press('e');await page.waitForFunction(()=>s.plots['9,8']?.stage===-1);
    await page.locator('[data-tool="hand"]').click();await page.locator('#world').focus();await page.keyboard.press('e');await page.waitForFunction(()=>s.plots['9,8']?.stage===0);
    await page.locator('[data-tool="water"]').click();await page.locator('#world').focus();await page.keyboard.press('e');await page.waitForFunction(()=>s.plots['9,8']?.wet===true);
    await page.evaluate(()=>{queue=core.route(s,[[33,7]]);autoRun=true});
    await page.waitForFunction(()=>s.x===33&&s.y===7&&pos.x===33&&pos.y===7,null,{timeout:30000});await page.waitForTimeout(350);
    files.set(reviewPrefix+'hd-east.png',await page.screenshot());
   }else{
    const cdp=await page.context().newCDPSession(page);
    const r=await page.locator('#stick').boundingBox();assert.ok(r);const x=r.x+r.width/2,y=r.y+r.height/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+r.width*.36,y,id:1}]});
    await page.waitForFunction(()=>s.x>=10);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(()=>stickId===null&&pos.x===s.x&&pos.y===s.y);
    const settled=await page.evaluate(()=>JSON.stringify(s));await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>JSON.stringify(s)),settled);await cdp.detach();
    await page.evaluate(()=>document.getElementById('reset').click());await page.locator('#world').focus();await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>s.y===7&&pos.y===7);
    await page.locator('[data-tool="hoe"]').tap();await page.locator('#action-button').tap();assert.equal(await page.evaluate(()=>s.plots['9,8']?.stage),-1);
    await page.locator('[data-tool="hand"]').tap();await page.locator('#action-button').tap();assert.equal(await page.evaluate(()=>s.plots['9,8']?.stage),0);
    await page.locator('[data-tool="water"]').tap();await page.locator('#action-button').tap();assert.equal(await page.evaluate(()=>s.plots['9,8']?.wet),true);
    files.set(reviewPrefix+'hd-mobile.png',await page.screenshot());
    const before=await page.evaluate(()=>JSON.stringify(s));await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>matchMedia('(orientation:landscape)').matches&&Math.abs(world.getBoundingClientRect().width/world.getBoundingClientRect().height-camera.w/camera.h)<.02);
    await layout();assert.equal(await page.evaluate(()=>JSON.stringify(s)),before);
    files.set(reviewPrefix+'hd-landscape.png',await page.screenshot());
    await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>matchMedia('(orientation:portrait)').matches&&Math.abs(world.getBoundingClientRect().width/world.getBoundingClientRect().height-camera.w/camera.h)<.02);
    await layout();assert.equal(await page.evaluate(()=>JSON.stringify(s)),before);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(failed,[]);
   results.push({device,status:'PASS',nativeLoaded:24,nativeDrawn:24,livingLoaded:10,livingDrawn:9,livingPaths:'PASS',coreChecks:69,externalRequests:0,pageErrors:0,rotation:device==='mobile'?'PASS':'N/A',farming:'PASS',navigation:'PASS'});
  }finally{await page.close()}
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
const report={revision,sourceRevision:plan.sourceRevision,status:'SCOPED_BROWSER_QA_PASS',nativeMasters:24,nativeBytes:totalNativeBytes,livingMasters:10,livingBytes:totalLivingBytes,livingOwners:9,livingPaths:'PASS',world:plan.world,geometry:core.audit(),results,visualApproval:'PENDING',officialRelease:'NOT_GRANTED',limitations:['Provisional scale and ground anchors','Static animal review only','No new collision, water geometry, mechanics or save data','Physical iOS/Android and performance benchmark pending']};
files.set(reviewPrefix+'summary.json',Buffer.from(JSON.stringify(report,null,2)));
mkdirSync(out,{recursive:false});for(const [p,b] of files){const f=join(out,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,b,{flag:'wx'})}
const inventory=[...files].map(([file,b])=>({file,sha:hash('sha1',b),size:b.length})).sort((a,b)=>a.file.localeCompare(b.file));
writeFileSync(out+'.inventory.json',JSON.stringify(inventory,null,2),{flag:'wx'});
assert.equal(gitText('status','--porcelain'),'','Checkout changed');
console.log(JSON.stringify({...report,files:files.size,inventory:out+'.inventory.json'}));
