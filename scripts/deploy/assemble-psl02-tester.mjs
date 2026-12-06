// Static Tester release assembly only; no credentials, no deployment, no production files.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,realpathSync,existsSync} from 'node:fs';
import {resolve,join,relative,dirname,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const parent=realpathSync(resolve(process.argv[2]||''));
assert.ok([3,5].includes(process.argv.length),'Usage: node scripts/deploy/assemble-psl02-tester.mjs <external project parent> [package directory release directory]');
assert.ok(parent!==root&&!parent.startsWith(root+sep),'External parent required');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('status','--porcelain'),'','Clean checkout required');
const oldRun='YZ-QA-tester-package-2026-12-03T05-04-10-033Z-1cd62cf5270d-9bf8caf2';
const expectedHash='729adb8b1ba5d84470f8cf50a4d42f4cff61592de5a953c1b8217fb20ee4d599';
const currentPackage=process.argv.length===5;
const packageDir=realpathSync(currentPackage?process.argv[3]:join(parent,oldRun));
assert.ok(packageDir.startsWith(parent+sep),'Package must be inside the external project parent');
const summary=JSON.parse(readFileSync(join(packageDir,currentPackage?'TESTER-PACKAGE.json':'summary.json'),'utf8'));
const details=currentPackage?summary:summary.details;
if(currentPackage){
 assert.equal(summary.revision,git('rev-parse','HEAD'),'Package must match the clean checkout');
 assert.equal(summary.clean,true);
 assert.equal(summary.stage,'complete');
}else{
 assert.equal(summary.testedSha,'1cd62cf5270dae10ca65d5c8c1cf5b2bc46bb014');
}
assert.equal(summary.status,'PASS');assert.equal(details.packageSha256,expectedHash);
assert.deepEqual(details.results.map(r=>r.device).sort(),['desktop','mobile']);
assert.ok(details.results.every(r=>r.status==='PASS'&&r.externalRequests===0&&r.autoload===true));
const overlay=realpathSync(currentPackage?join(packageDir,'overlay'):join(packageDir,'detail','overlay'));
function list(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const p=join(dir,e.name);assert.ok(!e.isSymbolicLink(),'No symlinks');if(e.isDirectory())return list(p);assert.ok(e.isFile());return [p];
})}
const digest=(algorithm,data)=>createHash(algorithm).update(data).digest('hex');
const entries=list(overlay).map(p=>[relative(overlay,p).split(sep).join('/'),readFileSync(p)]);
assert.equal(entries.length,152);
const hash=createHash('sha256');
for(const [file,data] of [...entries].sort(([a],[b])=>('/'+a).localeCompare('/'+b,'en'))){
 assert.match(file,/^lab\/psl02\/(?:index\.html|assets\/frames\/manifest\.json|assets\/(?:frames|environment)\/[a-zA-Z0-9_./-]+\.png)$/);
 assert.ok(!file.split('/').includes('..'));hash.update('/'+file+'\n'+digest('sha256',data)+'\n');
}
assert.equal(hash.digest('hex'),expectedHash,'Overlay changed since QA');
const legacy=[{"file":"index.html","sha1":"90c654630f57dd14e67cb83881fff71347f11588","data":"PCFkb2N0eXBlIGh0bWw+PGh0bWwgbGFuZz0iaWQiPjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij48bWV0YSBuYW1lPSJ2aWV3cG9ydCIgY29udGVudD0id2lkdGg9ZGV2aWNlLXdpZHRoLGluaXRpYWwtc2NhbGU9MSI+PHRpdGxlPllaIEZhcm0gTGlmZSBUZXN0ZXI8L3RpdGxlPjxzdHlsZT5ib2R5e2JhY2tncm91bmQ6IzE3MjcxZjtjb2xvcjp3aGl0ZTtmb250OjE4cHggc3lzdGVtLXVpO21heC13aWR0aDo3MjBweDttYXJnaW46NDhweCBhdXRvO3BhZGRpbmc6MjRweH1he2NvbG9yOiNjOGU2YTB9PC9zdHlsZT48aDE+WVogRmFybSBMaWZlIOKAlCBFeHBlcmltZW50YWwgU3R1ZGlvPC9oMT48cD5TYW5kYm94IGR1bW15LiBUYW5wYSBsb2dpbiwgdGFucGEgZGF0YWJhc2UuPC9wPjxoMj48YSBocmVmPSIvbGFiL2hkLXJlbmRlcmluZyI+SEQgUmVuZGVyaW5nIExhYjwvYT48L2gyPjxwPkJhbmRpbmdrYW4gc3ByaXRlIENsYXNzaWMsIEVuaGFuY2VkIGRhbiBIRCBkYWxhbSBlbXBhdCBhcmFoLjwvcD48L2h0bWw+"},{"file":"lab/hd-rendering.html","sha1":"8555b5be6e41c279b708c6342c7e46b69938f353","publicPath":"/lab/hd-rendering"},{"file":"vercel.json","sha1":"16e53f1537a5ff5c68a11df66340b29aa458fd8d","data":"eyJjbGVhblVybHMiOnRydWUsImdpdCI6eyJkZXBsb3ltZW50RW5hYmxlZCI6ZmFsc2V9LCJoZWFkZXJzIjpbeyJzb3VyY2UiOiIvKC4qKSIsImhlYWRlcnMiOlt7ImtleSI6IkNvbnRlbnQtU2VjdXJpdHktUG9saWN5IiwidmFsdWUiOiJkZWZhdWx0LXNyYyAnc2VsZic7IHNjcmlwdC1zcmMgJ3NlbGYnICd1bnNhZmUtaW5saW5lJzsgc3R5bGUtc3JjICdzZWxmJyAndW5zYWZlLWlubGluZSc7IGltZy1zcmMgJ3NlbGYnIGJsb2I6IGRhdGE6OyBjb25uZWN0LXNyYyAnc2VsZic7IG9iamVjdC1zcmMgJ25vbmUnOyBiYXNlLXVyaSAnbm9uZSc7IGZvcm0tYWN0aW9uICdub25lJyJ9XX1dfQ=="}];
// The connector's HD lab payload was truncated. Retrieve the existing public
// resource directly, but accept it only when the pinned byte SHA-1 matches.
async function fetchExisting(publicPath,limit,expected){
 const origin='https://yanzen-fl-tester.vercel.app';
 const url=new URL(publicPath,origin);
 assert.equal(url.origin,origin);
 const response=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(120000)});
 assert.equal(response.status,200,'Existing public file unavailable: '+publicPath);
 const declared=response.headers.get('content-length');
 if(declared!==null)assert.ok(Number(declared)<=limit,'Existing public file exceeds limit');
 assert.ok(response.body,'Existing public file has no body');
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>limit){await reader.cancel();throw Error('Existing public file exceeds limit')}
   chunks.push(Buffer.from(value));
  }
 }finally{reader.releaseLock()}
 const bytes=Buffer.concat(chunks,size);
 assert.ok(bytes.length>0,'Existing public file empty');
 assert.equal(digest('sha1',bytes),expected,'Existing public file hash mismatch: '+publicPath);
 return bytes;
}
for(const r of legacy){
 const data=r.publicPath?await fetchExisting(r.publicPath,1024*1024,r.sha1):Buffer.from(r.data,'base64');
 assert.equal(digest('sha1',data),r.sha1,'Legacy source mismatch: '+r.file);
 entries.push([r.file,data]);
 console.log('LEGACY_VERIFIED='+r.file);
}
// Preserve the existing ZIP exactly; never regenerate or unpack it.
const zip=await fetchExisting('/assets/A01-HD-Prototype.zip',64*1024*1024,'38da796a886427bd9f5d95dfcf605a558348ad85');
console.log('LEGACY_VERIFIED=assets/A01-HD-Prototype.zip');
entries.push(['assets/A01-HD-Prototype.zip',zip]);
entries.push(['lab/index.html',Buffer.from('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>YZ Farm Life Tester</title><style>body{background:#172a23;color:#eee9d9;font:18px system-ui;max-width:680px;margin:32px auto;padding:20px}a{color:#c8e6a0}li{margin:16px 0}</style><h1>YZ Farm Life — Experimental Studio</h1><p>Prototipe dummy. Tanpa login, database atau progres produksi.</p><ul><li><a href="/lab/psl02/">Kebun Pasirluyu V4 — A01 HD (25°)</a></li><li><a href="/lab/hd-rendering">HD Rendering Lab lama</a></li></ul></html>','utf8')]);
assert.equal(entries.length,157);assert.equal(new Set(entries.map(r=>r[0])).size,157);
const dest=resolve(currentPackage?process.argv[4]:join(parent,'YZ-Tester-Release-20261203-050410'));
assert.equal(realpathSync(dirname(dest)),parent,'Release must be a direct child of the external project parent');
assert.ok(!existsSync(dest),'Release directory already exists; do not overwrite');
mkdirSync(dest);
for(const [file,data] of entries){const target=join(dest,file);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,data,{flag:'wx'})}
assert.equal(list(dest).length,157);
assert.equal(git('status','--porcelain'),'','Checkout changed');
console.log('TESTER_ASSEMBLY=PASS | OLD_FILES=4 | OVERLAY=152 | NAVIGATION=1 | TOTAL=157');
console.log('RELEASE_DIR='+dest);
console.log('TARGET_PROJECT=prj_ILDAG2g3JDJy9QzkXPZegbJF25e8 | TARGET_DOMAIN=yanzen-fl-tester.vercel.app');
