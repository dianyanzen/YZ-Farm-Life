// Static Tester release assembly only; no credentials, no deployment, no production files.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,realpathSync,existsSync} from 'node:fs';
import {resolve,join,relative,dirname,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const parent=realpathSync(resolve(process.argv[2]||''));
assert.equal(process.argv.length,3,'Usage: node scripts/deploy/assemble-psl02-tester.mjs <external project parent>');
assert.ok(parent!==root&&!parent.startsWith(root+sep),'External parent required');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('status','--porcelain'),'','Clean checkout required');
const oldRun='YZ-QA-tester-package-2026-12-03T05-04-10-033Z-1cd62cf5270d-9bf8caf2';
const expectedHash='729adb8b1ba5d84470f8cf50a4d42f4cff61592de5a953c1b8217fb20ee4d599';
const old=realpathSync(join(parent,oldRun));
const summary=JSON.parse(readFileSync(join(old,'summary.json'),'utf8'));
assert.equal(summary.testedSha,'1cd62cf5270dae10ca65d5c8c1cf5b2bc46bb014');
assert.equal(summary.status,'PASS');assert.equal(summary.details.packageSha256,expectedHash);
assert.ok(summary.details.results.length===2&&summary.details.results.every(r=>r.status==='PASS'&&r.externalRequests===0&&r.autoload===true));
const overlay=realpathSync(join(old,'detail','overlay'));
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
const legacy=[{"file":"index.html","sha1":"90c654630f57dd14e67cb83881fff71347f11588","data":"PCFkb2N0eXBlIGh0bWw+PGh0bWwgbGFuZz0iaWQiPjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij48bWV0YSBuYW1lPSJ2aWV3cG9ydCIgY29udGVudD0id2lkdGg9ZGV2aWNlLXdpZHRoLGluaXRpYWwtc2NhbGU9MSI+PHRpdGxlPllaIEZhcm0gTGlmZSBUZXN0ZXI8L3RpdGxlPjxzdHlsZT5ib2R5e2JhY2tncm91bmQ6IzE3MjcxZjtjb2xvcjp3aGl0ZTtmb250OjE4cHggc3lzdGVtLXVpO21heC13aWR0aDo3MjBweDttYXJnaW46NDhweCBhdXRvO3BhZGRpbmc6MjRweH1he2NvbG9yOiNjOGU2YTB9PC9zdHlsZT48aDE+WVogRmFybSBMaWZlIOKAlCBFeHBlcmltZW50YWwgU3R1ZGlvPC9oMT48cD5TYW5kYm94IGR1bW15LiBUYW5wYSBsb2dpbiwgdGFucGEgZGF0YWJhc2UuPC9wPjxoMj48YSBocmVmPSIvbGFiL2hkLXJlbmRlcmluZyI+SEQgUmVuZGVyaW5nIExhYjwvYT48L2gyPjxwPkJhbmRpbmdrYW4gc3ByaXRlIENsYXNzaWMsIEVuaGFuY2VkIGRhbiBIRCBkYWxhbSBlbXBhdCBhcmFoLjwvcD48L2h0bWw+"},{"file":"lab/hd-rendering.html","sha1":"8555b5be6e41c279b708c6342c7e46b69938f353","data":"PCFkb2N0eXBlIGh0bWw+PGh0bWwgbGFuZz0iaWQiPjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij48bWV0YSBuYW1lPSJ2aWV3cG9ydCIgY29udGVudD0id2lkdGg9ZGV2aWNlLXdpZHRoLGluaXRpYWwtc2NhbGU9MSI+PHRpdGxlPllaIEZhcm0gTGlmZSBIRCBMYWI8L3RpdGxlPjxzdHlsZT5ib2R5e2ZvbnQ6MTZweCBzeXN0ZW0tdWk7YmFja2dyb3VuZDojMTcyNzFmO2NvbG9yOiNmZmY7bWFyZ2luOjI0cHh9Y2FudmFze3dpZHRoOm1pbigxMDAlLDc2OHB4KTtoZWlnaHQ6YXV0bztpbWFnZS1yZW5kZXJpbmc6cGl4ZWxhdGVkO2JvcmRlcjoxcHggc29saWQgIzg3OWM4MH1idXR0b24sc2VsZWN0LGlucHV0e21hcmdpbjo2cHg7cGFkZGluZzo4cHh9cHttYXgtd2lkdGg6NzVjaH08L3N0eWxlPjxoMT5ZWiBGYXJtIExpZmUg4oCUIEhEIFJlbmRlcmluZyBMYWI8L2gxPjxwPlN0YW5kYWxvbmUgdmlzdWFsIHRlc3QsIG5vdCBQaGFzZXIgcnVudGltZS4gTG9hZCBBMDEtSEQtUHJvdG90eXBlLnppcCBmcm9tIHRtcC4gQWxsIG1vZGVzIHByZXNlcnZlIGxvZ2ljYWwgc2l6ZSBhbmQgYW5jaG9yLjwvcD48aW5wdXQgdHlwZT0iZmlsZSIgaWQ9ImZpbGUiIGFjY2VwdD0iLnppcCI+PHNlbGVjdCBpZD0ic2NhbGUiPjxvcHRpb24gdmFsdWU9IjEiPkNsYXNzaWMgMjTDlzMyPC9vcHRpb24+PG9wdGlvbiB2YWx1ZT0iMiI+RW5oYW5jZWQgNDjDlzY0PC9vcHRpb24+PG9wdGlvbiB2YWx1ZT0iNCIgc2VsZWN0ZWQ+SEQgOTbDlzEyODwvb3B0aW9uPjwvc2VsZWN0PjxzZWxlY3QgaWQ9ImRpciI+PG9wdGlvbj5mcm9udDwvb3B0aW9uPjxvcHRpb24+YmFjazwvb3B0aW9uPjxvcHRpb24+bGVmdDwvb3B0aW9uPjxvcHRpb24+cmlnaHQ8L29wdGlvbj48L3NlbGVjdD48YnV0dG9uIGlkPSJjb21wYXJlIj5Db21wYXJlIGFsbDwvYnV0dG9uPjxwIGlkPSJzdGF0dXMiIHJvbGU9InN0YXR1cyI+V2FpdGluZyBmb3IgWklQLjwvcD48Y2FudmFzIGlkPSJ2aWV3IiB3aWR0aD0iNzY4IiBoZWlnaHQ9IjM4NCI+PC9jYW52YXM+PHNjcmlwdD4KY29uc3QgJD1pZD0+ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpLCBjPSQoJ3ZpZXcnKSxjdHg9Yy5nZXRDb250ZXh0KCcyZCcpLGltZ3M9bmV3IE1hcCgpO2xldCBhbGw9ZmFsc2U7CmFzeW5jIGZ1bmN0aW9uIGxvYWQoZmlsZSl7Y29uc3QgYj1hd2FpdCBmaWxlLmFycmF5QnVmZmVyKCksdj1uZXcgRGF0YVZpZXcoYik7bGV0IGVuZD1iLmJ5dGVMZW5ndGgtMjI7d2hpbGUoZW5kPj1NYXRoLm1heCgwLGIuYnl0ZUxlbmd0aC02NTU1NykmJnYuZ2V0VWludDMyKGVuZCx0cnVlKSE9PTB4MDYwNTRiNTApZW5kLS07aWYoZW5kPDB8fHYuZ2V0VWludDMyKGVuZCx0cnVlKSE9PTB4MDYwNTRiNTApdGhyb3cgRXJyb3IoJ0ludmFsaWQgWklQJyk7bGV0IHA9di5nZXRVaW50MzIoZW5kKzE2LHRydWUpLG49di5nZXRVaW50MTYoZW5kKzEwLHRydWUpO2NvbnN0IG5leHQ9bmV3IE1hcCgpO2ZvcihsZXQgaT0wO2k8bjtpKyspe2lmKHYuZ2V0VWludDMy...[truncated]"},{"file":"vercel.json","sha1":"16e53f1537a5ff5c68a11df66340b29aa458fd8d","data":"eyJjbGVhblVybHMiOnRydWUsImdpdCI6eyJkZXBsb3ltZW50RW5hYmxlZCI6ZmFsc2V9LCJoZWFkZXJzIjpbeyJzb3VyY2UiOiIvKC4qKSIsImhlYWRlcnMiOlt7ImtleSI6IkNvbnRlbnQtU2VjdXJpdHktUG9saWN5IiwidmFsdWUiOiJkZWZhdWx0LXNyYyAnc2VsZic7IHNjcmlwdC1zcmMgJ3NlbGYnICd1bnNhZmUtaW5saW5lJzsgc3R5bGUtc3JjICdzZWxmJyAndW5zYWZlLWlubGluZSc7IGltZy1zcmMgJ3NlbGYnIGJsb2I6IGRhdGE6OyBjb25uZWN0LXNyYyAnc2VsZic7IG9iamVjdC1zcmMgJ25vbmUnOyBiYXNlLXVyaSAnbm9uZSc7IGZvcm0tYWN0aW9uICdub25lJyJ9XX1dfQ=="}];
for(const r of legacy){
 const data=Buffer.from(r.data,'base64');assert.equal(digest('sha1',data),r.sha1,'Legacy source mismatch');entries.push([r.file,data]);
}
// Preserve the already-public ZIP byte-for-byte; never regenerate or unpack it.
const response=await fetch('https://yanzen-fl-tester.vercel.app/assets/A01-HD-Prototype.zip',{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(120000)});
assert.equal(response.status,200,'Legacy ZIP unavailable');
const zip=Buffer.from(await response.arrayBuffer());
assert.ok(zip.length>0&&zip.length<=64*1024*1024,'Legacy ZIP size outside bound');
assert.equal(digest('sha1',zip),'38da796a886427bd9f5d95dfcf605a558348ad85','Legacy ZIP changed; stop rather than overwrite');
entries.push(['assets/A01-HD-Prototype.zip',zip]);
entries.push(['lab/index.html',Buffer.from('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>YZ Farm Life Tester</title><style>body{background:#172a23;color:#eee9d9;font:18px system-ui;max-width:680px;margin:32px auto;padding:20px}a{color:#c8e6a0}li{margin:16px 0}</style><h1>YZ Farm Life — Experimental Studio</h1><p>Prototipe dummy. Tanpa login, database atau progres produksi.</p><ul><li><a href="/lab/psl02/">Kebun Pasirluyu V4 — A01 HD (25°)</a></li><li><a href="/lab/hd-rendering">HD Rendering Lab lama</a></li></ul></html>','utf8')]);
assert.equal(entries.length,157);assert.equal(new Set(entries.map(r=>r[0])).size,157);
const dest=join(parent,'YZ-Tester-Release-20261203-050410');
assert.ok(!existsSync(dest),'Release directory already exists; do not overwrite');
mkdirSync(dest);
for(const [file,data] of entries){const target=join(dest,file);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,data,{flag:'wx'})}
assert.equal(list(dest).length,157);
assert.equal(git('status','--porcelain'),'','Checkout changed');
console.log('TESTER_ASSEMBLY=PASS | OLD_FILES=4 | OVERLAY=152 | NAVIGATION=1 | TOTAL=157');
console.log('RELEASE_DIR='+dest);
console.log('TARGET_PROJECT=prj_ILDAG2g3JDJy9QzkXPZegbJF25e8 | TARGET_DOMAIN=yanzen-fl-tester.vercel.app');
