// Build and smoke-test an additive static Tester overlay. Never deploy or read credentials.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,realpathSync,statSync,existsSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,join,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {chromium} from '@playwright/test';

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const source='2466c56d91898845b91e9d84b43b6a08619dda12';
const lab='experiments/pasirluyu-hd-vertical-slice/index.html';
const manifestHash='d3d778c69576420ac35be57d1a896faacd89b725915a56815b064be1ae053953';
const run='YZ-QA-a01-contact-pilot-2026-12-03T04-35-01-623Z-637d4c9996fd-ce4c5db2';
const entry='/lab/psl02/';
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:8*1024*1024});
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const blobSha=bytes=>createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
function png(bytes,w,h){
 assert.ok(bytes.length>=33&&bytes.length<=4*1024*1024);
 assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
 assert.equal(bytes.toString('ascii',12,16),'IHDR');
 assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);
}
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
if(process.argv[2]==='--self-test'){
 const example='<title>x</title><style></style><h1>PSL-02</h1> connect-src \'none\' async function loadFrames(){for(const f of input.files){const key=f.webkitRelativePath?f.webkitRelativePath.split("/").slice(1).join("/"):f.name;}} async function loadEnvironment(){for(const file of input.files){const key=file.webkitRelativePath?file.webkitRelativePath.split("/").slice(1).join("/"):file.name;}}</script></html>';
 const t=transform(example,['manifest.json'],['one.png']);
 assert.ok(t.includes('f.yzPath|| (f.webkitRelativePath?'));assert.ok(t.includes('file.yzPath|| (file.webkitRelativePath?'));assert.ok(t.includes('connect-src \'self\''));assert.ok(t.includes('TESTER_READY'));
 console.log('TESTER_PACKAGING_SELF_TEST=PASS');process.exit(0);
}
assert.ok([3,4].includes(process.argv.length),'Usage: node scripts/deploy/package-psl02-tester.mjs <external output directory> [verified frame directory]');
assert.equal(git('status','--porcelain').toString().trim(),'','Clean checkout required');
const revision=git('rev-parse','HEAD').toString().trim();
const out=resolve(process.argv[2]),parent=realpathSync(dirname(out)),rel=relative(root,join(parent,basename(out)));
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output must be outside checkout');
assert.ok(!existsSync(out),'New output directory required');
mkdirSync(out);
const report={revision,status:'FAIL',clean:true,sourceRevision:source,manifestSha256:manifestHash,frames:0,environment:0,files:0,packageSha256:null,results:[],stage:'package',releaseApproval:'NOT_GRANTED'};
const files=new Map();
let browser,server;
try{
 const html=git('show',source+':'+lab).toString('utf8');
 assert.equal(git('rev-parse',source+':'+lab).toString().trim(),git('rev-parse','HEAD:'+lab).toString().trim(),'Lab source changed since native PASS');
 const frameParent=[parent,dirname(parent)].find(p=>existsSync(join(p,run,'detail','manifest.json')));
 assert.ok(process.argv[3]||frameParent,'Recovered calibration folder not found');
 const frameDir=realpathSync(process.argv[3]||join(frameParent,run,'detail'));
 const mfBytes=readFileSync(join(frameDir,'manifest.json'));assert.equal(sha256(mfBytes),manifestHash);
 const mf=JSON.parse(mfBytes.toString('utf8'));
 const expected=new Set(Object.entries({idle_9:8,walking:12,running:12}).flatMap(([clip,count])=>['front','back','left','right'].flatMap(dir=>Array.from({length:count},(_,i)=>'camera-25/A01-'+clip+'-'+dir+'-'+String(i).padStart(2,'0')+'.png'))));
 assert.equal(mf.frames.length,128);assert.equal(new Set(mf.frames.map(r=>r.file)).size,128);assert.ok(mf.frames.every(r=>expected.has(r.file)));
 files.set(entry+'assets/frames/manifest.json',mfBytes);
 for(const r of mf.frames){const data=readFileSync(join(frameDir,r.file));assert.equal(sha256(data),r.sha256);png(data,512,512);files.set(entry+'assets/frames/'+r.file,data)}
 report.frames=128;
 const env=JSON.parse(html.match(/const ENVIRONMENT_ASSETS=(\[[^\n]+\]);/)[1]);
 assert.equal(env.length,22);assert.equal(new Set(env.map(r=>r.path)).size,22);
 for(const r of env){
  assert.match(r.path,/^(locations|tiles)\/[a-zA-Z0-9_./-]+\.png$/);assert.ok(!r.path.split('/').includes('..'));
  const data=git('show',source+':public/game/assets/'+r.path);assert.equal(blobSha(data),r.blob);png(data,r.w,r.h);files.set(entry+'assets/environment/'+r.path,data)
 }
 report.environment=22;
 const rendered=transform(html,['manifest.json',...mf.frames.map(r=>r.file)],env.map(r=>r.path));
 const js=rendered.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1];new Function(js);
 files.set(entry+'index.html',Buffer.from(rendered,'utf8'));
 assert.equal(files.size,152);
 const hash=createHash('sha256');
 for(const [url,data] of [...files].sort(([a],[b])=>a.localeCompare(b,'en'))){
  const dest=join(out,'overlay',url.slice(1));mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,data,{flag:'wx'});
  hash.update(url+'\n'+sha256(data)+'\n');
 }
 report.files=files.size;report.packageSha256=hash.digest('hex');
 report.stage='browser-launch';
 server=createServer((req,res)=>{
  const path=req.url===entry?entry+'index.html':req.url;
  if(req.method!=='GET'||!files.has(path)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':path.endsWith('.png')?'image/png':path.endsWith('.json')?'application/json':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(files.get(path));
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...selectBrowser()});
 for(const [device,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
  report.stage='autoload';
  const page=await browser.newPage(options),errors=[],unexpected=[],observed=new Set();
  try{
   page.on('pageerror',e=>errors.push(String(e.message)));
   await page.route('**/*',async route=>{const u=new URL(route.request().url());const path=u.pathname===entry?entry+'index.html':u.pathname;
    if(u.origin!==origin||!files.has(path)||route.request().method()!=='GET'){unexpected.push('BLOCKED');return route.abort()}
    observed.add(path);return route.continue();
   });
   await page.goto(origin+entry);
   await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('TESTER_READY'),null,{timeout:120000});
   assert.deepEqual(await page.evaluate(()=>({frames:imgs.size,env:environmentImages.size,body:bodyReference,anchor:anchorY,label:loadedLabel})),{frames:128,env:22,body:375,anchor:448,label:'contact-calibrated / kamera 25°'});
   assert.equal(observed.size,152);
   report.stage='gameplay';
   assert.deepEqual(await page.evaluate(()=>core.audit()),{footprints:19,clear:19,overlaps:0,plots:48,reachablePlots:48,targets:13,reachable:304});
   await page.locator('#reset').click();
   if(device==='mobile')await page.locator('[data-dir=right]').tap();else {await page.keyboard.down('ArrowRight');await page.keyboard.up('ArrowRight')}
   await page.waitForFunction(()=>document.getElementById('readout').textContent.includes('7,4'));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   await page.locator('#world').screenshot({path:join(out,'public-'+device+'.png')});
   report.results.push({device,status:'PASS',autoload:true,files:observed.size,externalRequests:unexpected.length,gameplay:true});
  }catch(e){report.results.push({device,status:'FAIL',stage:report.stage});throw e}finally{await page.close()}
 }
 report.status='PASS';report.stage='complete';
}catch(e){console.error(String(e.message));process.exitCode=1}
finally{
 if(browser)await browser.close();
 if(server)await new Promise(resolve=>server.close(resolve));
 report.clean=git('status','--porcelain').toString().trim()===''&&git('rev-parse','HEAD').toString().trim()===revision;
 if(!report.clean){report.status='FAIL';process.exitCode=1}
 writeFileSync(join(out,'TESTER-PACKAGE.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('TESTER_PACKAGE='+report.status+' | STAGE='+report.stage+' | FILES='+report.files);
}
