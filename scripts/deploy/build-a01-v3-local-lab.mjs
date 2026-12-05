// Local-only A01 V3 overlay for the existing PSL-02 lab. No deploy, no credentials.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync,mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const worldV2=process.argv[3]==='--world-v2';
const source='experiments/pasirluyu-hd-vertical-slice/'+(worldV2?'world-v2.html':'index.html');
const pinned=worldV2?'7d84a824131192711f59ac60327ff15f0ed7c018':'502a6210aa59f3ad9c1d6c269e7d79291424887e';
const candidate='game-assets/candidates/characters/A01-v3/20261204/pilot25';
const digest=(data)=>createHash('sha256').update(data).digest('hex');
const blob=(data)=>createHash('sha1').update('blob '+data.length+String.fromCharCode(0)).update(data).digest('hex');
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:16*1024*1024});
function transform(html,frames,environment,worldV2=false,art=[]){
 function replace(a,b){if(html.split(a).length!==2)throw Error("Expected one source marker: "+a);html=html.replace(a,b)}
 replace("connect-src 'none'","connect-src 'self'");
 replace("<title>","<link rel=\"icon\" href=\"data:,\"><title>");
 replace("<h1>PSL-02","<p id=\"tester-ready\" role=\"status\">Memuat A01 V3 kandidat lokal...</p><h1>PSL-02");
 replace("Folder frame <input","Folder frame (V3 / baseline lama) <input");
 replace("async function loadFrames(){","async function loadFrames(selection){");
 replace('for(const f of input.files){const key=f.webkitRelativePath?','for(const f of (Array.isArray(selection)?selection:input.files)){const key=f.yzPath||(f.webkitRelativePath?');
 replace('f.webkitRelativePath.split("/").slice(1).join("/"):f.name;','f.webkitRelativePath.split("/").slice(1).join("/"):f.name);');
 replace('async function loadEnvironment(){','async function loadEnvironment(selection){');
 replace('for(const file of input.files){const key=file.webkitRelativePath?','for(const file of (Array.isArray(selection)?selection:input.files)){const key=file.yzPath||(file.webkitRelativePath?');
 replace('file.webkitRelativePath.split("/").slice(1).join("/"):file.name;','file.webkitRelativePath.split("/").slice(1).join("/"):file.name);');
 replace('loadedCamera=null;','loadedCamera=null,activeCounts={...core.counts};');
 replace('let rows=manifest,legacy=true,nextFps=','let nextCounts={...core.counts};let rows=manifest,legacy=true,nextFps=');
 replace('if(hash===VERIFIED_CONTACT){',`if(hash==="711c7e6221c4bba4ebc56fd9443a60a06c07eab3808899251e5a83bac5703cfd"){
    const m=JSON.parse(new TextDecoder().decode(raw));
    fail(angle===25&&m.status==="PILOT_ONLY"&&m.source_sha256==="14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079"&&m.camera_elevation_deg===25&&m.pixels_per_world_unit===220&&JSON.stringify(m.anchor_px)==="[256,448]","Identitas A01 V3 salah");
    nextCounts={idle_9:4,walking:8,running:8};
    const expected=new Set(Object.entries(nextCounts).flatMap(([c,n])=>["front","back","left","right"].flatMap(d=>Array.from({length:n},(_,i)=>"A01-"+c+"-"+d+"-"+String(i).padStart(2,"0")+".png"))));
    fail(files.size===81&&m.frames.length===80&&new Set(m.frames.map(r=>r.file)).size===80&&m.frames.every(r=>expected.has(r.file)&&files.has(r.file)),"Inventaris V3 tidak lengkap");
    const ref=m.frames.find(r=>r.file==="A01-idle_9-front-00.png").alpha_bounds;
    fail(ref[3]-ref[1]===331,"Referensi skala V3 berubah");
    const clips={idle_9:"Idle_9",walking:"Walking",running:"Running"};
    nextFps=Object.fromEntries(Object.entries(clips).map(([key,name])=>{const seconds=m.durations[name];fail(Number.isFinite(seconds)&&seconds>0,"Durasi V3 salah");return [key,nextCounts[key]/seconds]}));
    rows=m.frames;legacy=false;nextBody=331;nextAnchor=448;nextLabel="A01 V3 ContactIK / kamera 25°";
   }else if(hash===VERIFIED_CONTACT){`);
 replace('next.size+"/128 "+nextLabel','next.size+"/"+rows.length+" "+nextLabel');
 replace('imgs=next;fps=nextFps;','imgs=next;fps=nextFps;activeCounts=nextCounts;');
 replace('nextLabel.startsWith("contact-")?"contact-calibrated; visual pending":"v0.9"','nextLabel.startsWith("A01 V3")?"A01 V3 pilot; visual pending":nextLabel.startsWith("contact-")?"contact-calibrated; visual pending":"v0.9"');
 replace('"128/128 hash, dimensi, alpha bounds PASS • "','next.size+"/"+rows.length+" hash, dimensi, alpha bounds PASS • "');
 replace('String(core.frame(clip,phase,fps[clip])).padStart(2,"0")','String(Math.floor(Math.max(0,phase)*fps[clip])%activeCounts[clip]).padStart(2,"0")');
 if(worldV2){
  // Fixed candidate identity: no legacy import, dummy character or alternative camera on failure.
  replace('const mf=files.get("manifest.json"),angle=Number(camera.value);','const mf=files.get("manifest.json"),angle=Number(camera.value);fail(mf&&angle===25,"World V2 requires the pinned A01 V3 manifest and camera 25°");');
  replace('const raw=await mf.arrayBuffer(),hash=hex(await crypto.subtle.digest("SHA-256",raw));','const raw=await mf.arrayBuffer(),hash=hex(await crypto.subtle.digest("SHA-256",raw));fail(hash==="711c7e6221c4bba4ebc56fd9443a60a06c07eab3808899251e5a83bac5703cfd","World V2: only the pinned A01 V3 candidate is permitted");');
  replace('<details>','<details hidden>');
  replace('<canvas id="world"','<canvas hidden id="world"');
  replace('</style>','[hidden]{display:none!important}</style>');
  replace('Aset dummy atau impor PNG lokal terverifikasi, tanpa login, DB, API atau save.','Kandidat A01 V3 pangsi hitam; persetujuan visual belum diberikan. Tanpa login, DB, API atau save.');
  replace('scaled.width=scaled.height=128;scaled.getContext("2d").drawImage(im,0,0,128,128);','scaled.width=scaled.height=512;scaled.getContext("2d").drawImage(im,0,0,512,512);');
  replace('imgs.size+"/128 kandidat"','imgs.size+"/"+(activeCounts.idle_9+activeCounts.walking+activeCounts.running)*4+" kandidat"');
 }
 const boot=`async function v3Fetch(group,paths){
 const result=[];for(let i=0;i<paths.length;i+=8){result.push(...await Promise.all(paths.slice(i,i+8).map(async path=>{
 const response=await fetch("/lab/psl02/assets/"+group+"/"+path,{credentials:"omit",redirect:"error"});
 if(!response.ok)throw Error("Aset tidak tersedia: "+path);
 const file=new File([await response.arrayBuffer()],path.split("/").at(-1));Object.defineProperty(file,"yzPath",{value:path});return file;
 })))}return result;
}
(async()=>{try{
 await loadFrames(await v3Fetch("frames",${JSON.stringify(frames)}));
 if(imgs.size!==80||bodyReference!==331||anchorY!==448||!loadedLabel.startsWith("A01 V3"))throw Error("Validasi A01 V3 gagal");
 await loadEnvironment(await v3Fetch("environment",${JSON.stringify(environment)}));
 if(environmentImages.size!==22)throw Error("Validasi lingkungan gagal");
 ${worldV2?`const rows=${JSON.stringify(art)};if(rows.length!==341)throw Error("Inventaris procedural salah");const loaded=new Map();for(let i=0;i<rows.length;i+=8){await Promise.all(rows.slice(i,i+8).map(async row=>{const [file]=await v3Fetch("procedural",[row.file]);const bytes=await file.arrayBuffer();if(hex(await crypto.subtle.digest("SHA-256",bytes))!==row.sha256)throw Error("Hash procedural salah");const im=await createImageBitmap(file);if(im.width!==row.w||im.height!==row.h)throw Error("Dimensi procedural salah");loaded.set(row.file,im)}))}proceduralImages=loaded;$("world").hidden=false;resize();`:''}
 $("tester-ready").textContent="V3_READY • ${worldV2?'HD World V2 • ':''}Pilot lokal • 80 frame + 22 aset • tanpa login/DB • visual PENDING";
}catch(error){$("tester-ready").textContent="V3_BLOCKED • "+error.message}})();
`;
 replace("</script></html>",boot+"</script></html>");
 return html;
}

assert.ok(process.argv.length===3||(process.argv.length===4&&worldV2),'Usage: node scripts/deploy/build-a01-v3-local-lab.mjs <new external output directory> [--world-v2]');
const revision=git('rev-parse','HEAD').toString().trim();
assert.equal(git('status','--porcelain').toString().trim(),'','Clean checkout required');
const html=git('show',revision+':'+source);assert.equal(blob(html),pinned,'Baseline lab changed');
const raw=git('show',revision+':'+candidate+'/manifest.json');
assert.equal(digest(raw),'711c7e6221c4bba4ebc56fd9443a60a06c07eab3808899251e5a83bac5703cfd');
const mf=JSON.parse(raw);assert.equal(mf.frames.length,80);
const expected=new Set(Object.entries({idle_9:4,walking:8,running:8}).flatMap(([c,n])=>['front','back','left','right'].flatMap(d=>Array.from({length:n},(_,i)=>'A01-'+c+'-'+d+'-'+String(i).padStart(2,'0')+'.png'))));
assert.equal(new Set(mf.frames.map(r=>r.file)).size,80);assert.ok(mf.frames.every(r=>expected.has(r.file)));
const env=JSON.parse(html.toString('utf8').match(/const ENVIRONMENT_ASSETS=(\[[^\n]+\]);/)[1]);
assert.equal(env.length,22);assert.equal(new Set(env.map(r=>r.path)).size,22);
const files=new Map([['lab/psl02/assets/frames/manifest.json',raw]]);
function png(data,w,h){assert.ok(data.length>=33&&data.length<=4*1024*1024);assert.ok(data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));assert.equal(data.toString('ascii',12,16),'IHDR');assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h)}
for(const r of mf.frames){const data=git('show',revision+':'+candidate+'/'+r.file);assert.equal(digest(data),r.sha256);png(data,512,512);files.set('lab/psl02/assets/frames/'+r.file,data)}
for(const r of env){assert.match(r.path,/^(locations|tiles)\/[a-zA-Z0-9_./-]+\.png$/);assert.ok(!r.path.split('/').includes('..'));const data=git('show',revision+':public/game/assets/'+r.path);assert.equal(blob(data),r.blob);png(data,r.w,r.h);files.set('lab/psl02/assets/environment/'+r.path,data)}
let art=[];
if(worldV2){
 const work=mkdtempSync(join(tmpdir(),'yfl-psl02-art-')),generated=join(work,'assets');
 try{
  const world=JSON.parse(html.toString('utf8').match(/ const D=(\{[^\n]+\});/)[1]);
  const plots=world.farms.flatMap(([x,y,w,h])=>Array.from({length:h},(_,dy)=>Array.from({length:w},(_,dx)=>[x+dx,y+dy])).flat());
  assert.equal(plots.length,48);
  const python=process.env.YZ_ASSET_PYTHON||'python';
  execFileSync(python,['-I',join(root,'tools/cpu-worker/generate-psl02-art.py'),generated,JSON.stringify(plots)],{cwd:root,stdio:'inherit',timeout:120000});
  const m=JSON.parse(readFileSync(join(generated,'manifest.json'),'utf8'));assert.equal(m.status,'PILOT_ONLY');assert.equal(m.generator,'PSL02_CPU_ART_V1');art=m.assets;
  const expected=new Set(['material-grass.png','material-road.png','material-water.png','material-bank.png','banana.png',...plots.flatMap(([x,y])=>[...['dry','tilled','wet'].map(v=>'plot-'+x+'-'+y+'-soil-'+v+'.png'),...Array.from({length:4},(_,i)=>'plot-'+x+'-'+y+'-crop-'+i+'.png')])]);
  assert.equal(art.length,341);assert.equal(new Set(art.map(r=>r.file)).size,341);assert.equal(new Set(art.map(r=>r.sha256)).size,341);
  assert.deepEqual(readdirSync(generated).sort(),['manifest.json',...expected].sort());
  for(const r of art){assert.ok(expected.has(r.file));const size=r.file==='banana.png'?256:128;assert.equal(r.w,size);assert.equal(r.h,size);const data=readFileSync(join(generated,r.file));png(data,size,size);assert.equal(digest(data),r.sha256);files.set('lab/psl02/assets/procedural/'+r.file,data)}
 }finally{rmSync(work,{recursive:true,force:true})}
}
const output=transform(html.toString('utf8'),['manifest.json',...mf.frames.map(r=>r.file)],env.map(r=>r.path),worldV2,art);
const js=output.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1];new Function(js);
files.set('lab/psl02/index.html',Buffer.from(output));
assert.equal(files.size,worldV2?445:104);
const out=resolve(process.argv[2]),parent=realpathSync(dirname(out)),rel=relative(root,join(parent,out.split(sep).at(-1)));
assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output must be outside checkout');assert.ok(!existsSync(out),'New output required');
mkdirSync(out);
for(const [name,data] of files){const dest=join(out,name);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,data,{flag:'wx'})}
assert.equal(git('status','--porcelain').toString().trim(),'');assert.equal(git('rev-parse','HEAD').toString().trim(),revision);
console.log(JSON.stringify({status:'PACKAGE_INTEGRITY_PASS',revision,world:worldV2?'HD_WORLD_V2':'LEGACY_LAB',files:files.size,frames:80,environment:22,procedural:art.length,bodyReference:331,anchor:448,visual:'NOT_RUN',browser:'NOT_RUN',release:'NOT_GRANTED'},null,2));
console.log('Serve the output locally: python -m http.server 8765 --bind 127.0.0.1 --directory "'+out+'"');
console.log('Open http://127.0.0.1:8765/lab/psl02/ (local preview only).');
