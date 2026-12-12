const {readFileSync,readdirSync,writeFileSync}=require('node:fs');
const p=require('node:path');
const assert=require('node:assert/strict');
const digest=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const {chromium}=require('../YZ-Tester-e0b13be3/node_modules/@playwright/test');
const origin=new URL(process.argv[2]);
assert.equal(origin.protocol,'https:');
assert.match(origin.hostname,/^yanzen-fl-tester(?:-[a-z0-9]+-dianyanzens-projects)?\.vercel\.app$/);
const release=p.resolve(__dirname,'../YZ-PSL02-Tester-Deployment-20261205');
const route=file=>file==='index.html'?'/':file.endsWith('/index.html')?'/'+file.slice(0,-10):file==='lab/hd-rendering.html'?'/lab/hd-rendering':'/'+file;
const files=readdirSync(release,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>p.relative(release,p.join(f.parentPath,f.name)).split(p.sep).join('/')).filter(f=>!f.startsWith('.vercel/')&&f!=='vercel.json');
assert.equal(files.length,464);
const allowed=new Set(files.map(route));
const https=require('node:https');
const agent=new https.Agent({keepAlive:true,maxSockets:12,family:4});
function getVerifiedBytes(url,limit){
 return new Promise((resolve,reject)=>{
  const req=https.get(url,{agent,family:4,timeout:20000},response=>{
   if(response.statusCode!==200){response.resume();reject(Error(url.pathname+' HTTP '+response.statusCode));return;}
   const chunks=[];let size=0;
   response.on('data',chunk=>{size+=chunk.length;if(size>limit)req.destroy(Error('Response limit exceeded '+url.pathname));else chunks.push(chunk);});
   response.on('end',()=>resolve(Buffer.concat(chunks)));
   response.on('error',reject);
  });
  req.on('timeout',()=>req.destroy(Error('Socket timeout '+url.pathname)));
  req.on('error',reject);
 });
}
(async()=>{
 let verified=0;
 for(let i=0;i<files.length;i+=16)await Promise.all(files.slice(i,i+16).map(async file=>{
   const expected=readFileSync(p.join(release,file));
   assert.equal(digest(await getVerifiedBytes(new URL(route(file),origin),expected.length)),digest(expected),file);
   verified++;
 }));
 agent.destroy();
 const addresses=await require('node:dns').promises.resolve4(origin.hostname);
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--host-resolver-rules=MAP '+origin.hostname+' '+addresses[0]]});
 const results=[];
 try{
  for(const [name,opts] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
   const page=await browser.newPage(opts);
   const blocked=[],errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin!==origin.origin||!allowed.has(u.pathname)||route.request().method()!=='GET'){blocked.push(u.pathname);return route.abort();}
     return route.continue();
   });
   assert.equal((await page.goto(new URL('/lab/',origin).href)).status(),200);
   await page.waitForFunction(()=>document.querySelector('img').naturalWidth===1672);
   const play=page.getByRole('link',{name:'Mainkan PSL-02'});
   if(name==='mobile')await play.tap();else await play.click();
   await page.waitForFunction(()=>document.getElementById('tester-ready')?.textContent.startsWith('V3_READY'),null,{timeout:90000});
   assert.equal(await page.evaluate(()=>core.audit().reachablePlots),48);
   await page.locator('#world').scrollIntoViewIfNeeded();
   const point=await page.evaluate(()=>{
     const r=world.getBoundingClientRect(),x=6,y=6;
     return {x:r.left+((x+.5)*TILE-camera.x)/camera.w*r.width,y:r.top+((y+.5)*TILE-camera.y)/camera.h*r.height};
   });
   if(name==='mobile')await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
   await page.waitForFunction(()=>s.x===6&&s.y===6);
   assert.deepEqual(blocked,[]);
   assert.deepEqual(errors,[]);
   results.push({device:name,status:'PASS',reference:true,movement:true,externalRequests:0});
   await page.close();
  }
 }finally{await browser.close();}
 const record={status:'PASS',origin:origin.origin,verified,results};
 writeFileSync(process.argv[3],JSON.stringify(record,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(record));
})().catch(e=>{console.error(e);process.exitCode=1});

