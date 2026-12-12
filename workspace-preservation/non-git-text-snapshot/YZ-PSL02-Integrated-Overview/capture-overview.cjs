const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {readFileSync,readdirSync,writeFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {join,resolve}=require('node:path');
const {createRequire}=require('node:module');

const source=resolve('YZ-PSL02-Landscape-20261205/Review/lab/psl02');
const out=resolve('YZ-PSL02-Integrated-Overview');
const {chromium}=createRequire(resolve('YZ-Tester-e0b13be3/package.json'))('@playwright/test');
const digest=b=>createHash('sha256').update(b).digest('hex');
const entry=readFileSync(join(source,'index.html'));
const pinned='c53a5ced4de1cec7529428fe9f817b66b190fce9db34fe8181fbda58b65dfb6a';
assert.equal(digest(entry),pinned);
const allowed = new Map([['/lab/psl02/','index.html']]);
function walk(dir,relative) {
  for(const item of readdirSync(dir,{withFileTypes:true})) {
    const child=relative+'/'+item.name;
    if(item.isDirectory())walk(join(dir,item.name),child);
    else {
      assert(item.isFile());
      assert(/\.(?:png|json)$/.test(child));
      allowed.set('/lab/psl02/'+child,child);
    }
  }
}
walk(join(source,'assets'),'assets');
assert.equal(allowed.size,459);
const server=createServer((req,res)=>{
  const rel=allowed.get(req.url);
  if(req.method!=='GET'||!rel){res.writeHead(404).end();return;}
  const type=rel.endsWith('.html')?'text/html; charset=utf-8':rel.endsWith('.json')?'application/json':'image/png';
  return res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(readFileSync(join(source,rel)));
});
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
   const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
   const disallowed=[],errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
     const req=route.request(),u=new URL(req.url());
     if(u.origin!==origin||req.method()!=='GET'||!allowed.has(u.pathname)){disallowed.push(req.url());return route.abort();}
     return route.continue();
   });
   assert.equal((await page.goto(origin+'/lab/psl02/')).status(),200);
   await page.waitForFunction(()=>document.getElementById('tester-ready')?.textContent.startsWith('V3_READY'),null,{timeout:40000});
   const result=await page.evaluate(()=>{
     const original={x:camera.x,y:camera.y,w:camera.w,h:camera.h};
     Object.assign(camera,{x:0,y:0,w:MW,h:MH});
     world.width=MW*4;
     world.height=MH*4;
     draw(performance.now());
     const image=document.createElement('canvas');
     image.width=MW*2; image.height=MH*2;
     const canvas=image.getContext('2d');
     canvas.imageSmoothingEnabled=true;
     canvas.imageSmoothingQuality='high';
     canvas.drawImage(world,0,0,image.width,image.height);
     return {data:image.toDataURL('image/png').split(',')[1],size:[image.width,image.height],grid:[core.W,core.H],viewportBefore:[original.w*2,original.h*2],reachablePlots:core.audit().reachablePlots};
   });
   assert.deepEqual(disallowed,[]); assert.deepEqual(errors,[]);
   assert.deepEqual(result.size,[1920,960]); assert.deepEqual(result.grid,[48,24]); assert.equal(result.reachablePlots,48);
   const image=Buffer.from(result.data,'base64');
   writeFileSync(join(out,'PSL-02-World-V2-Engineering-Overview.png'),image,{flag:'wx'});
   const {data,...capture}=result;
   writeFileSync(join(out,'capture-evidence.json'),JSON.stringify({status:'PASS',capture:'Engineering reference only. In-memory full-map viewport; production HTML unchanged.',sourceRevision:'5bd896744b8daa3b5d725f10c731a68c127c4b4e',entrySha256:pinned,pngSha256:digest(image),requestsOutsideLoopback:0,...capture},null,2)+'\n',{flag:'wx'});
   console.log(JSON.stringify(capture));
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());

