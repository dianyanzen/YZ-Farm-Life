#!/usr/bin/env node
// Alternative 48 individual gait candidates from the verified GLB render.
// Never replaces stored artwork, writes canonical runtime files, or grants approval.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {resolve,relative,isAbsolute,sep,join,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {chromium} from '@playwright/test';
import {expectedMotionSlots,inspectMotionPixels} from './motion-frame-contract.mjs';
import {decodeMotionPng} from './motion-png.mjs';

const root=await realpath(fileURLToPath(new URL('../../',import.meta.url)));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
const slots=expectedMotionSlots().filter(s=>s.ownerId==='legacy:A01'&&['walk','run'].includes(s.action));
const direction={down:'front',up:'back',left:'left',right:'right'};
const filename=s=>'A01-'+(s.action==='walk'?'walking':'running')+'-'+direction[s.direction]+'-'+String(s.frameIndex*2).padStart(2,'0')+'.png';
const inside=(bounds,s,scale,anchor)=>bounds[0]*scale+s.footAnchor[0]-256*scale>=0&&bounds[1]*scale+s.footAnchor[1]-anchor*scale>=0&&bounds[2]*scale+s.footAnchor[0]-256*scale<=s.canvasSize[0]&&bounds[3]*scale+s.footAnchor[1]-anchor*scale<=s.canvasSize[1];
if(process.argv[2]==='--self-test'){
 assert.equal(slots.length,48);assert.equal(new Set(slots.map(filename)).size,48);
 assert.equal(filename(slots[0]),'A01-walking-front-00.png');assert.ok(inside([100,50,400,480],slots[0],29/424.5,480));
 assert.ok(!inside([0,0,512,512],slots[0],1,480));console.log('Gait mapping self-test PASS');
}else{
 assert.equal(process.argv.length,3,'Usage: node scripts/game-assets/export-a01-gait-pilot.mjs <new-external-report-directory>');
 assert.equal(git('status','--porcelain'),'','Clean checkout required');
 const revision=git('rev-parse','HEAD');
 const requested=resolve(process.argv[2]),out=join(await realpath(dirname(requested)),basename(requested));
 const rel=relative(root,out);assert.ok(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'External output only');
 const folder=await realpath(process.env.YZ_A01_HD_FOLDER||join(root,'game-assets/candidates/characters/A01-v2/hd-2d/20261202'));
 const manifestBytes=await readFile(join(folder,'manifest.json')),m=JSON.parse(manifestBytes);
 const hd=sha256(manifestBytes)==='304fe2850858a708206de846f700fe3f842b3efd0269919dcede1e03329254e2';
 const legacyBlob='282ddc2d351d7ec4f49220a936da81be9f9e3592';
 // Windows Git may materialize tracked JSON with CRLF; canonical LF bytes must still match the pinned blob.
 assert.ok(hd||blob(manifestBytes)===legacyBlob||blob(Buffer.from(manifestBytes.toString('utf8').replace(/\r\n/g,'\n')))===legacyBlob,'Unknown source manifest');
 const scale=hd?29/386:29/424.5,anchor=hd?448:480,prefix=hd?'camera-25/':'';
 assert.equal(m.frames.length,hd?384:128);
 if(hd){assert.deepEqual(m.anchor_px,[256,448]);assert.equal(m.texture_to_logical_scale,scale);assert.equal(m.owner_id,'A01');assert.equal(m.source_sha256,'f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53')}
 const planned=[];
 for(const s of slots){
  const name=prefix+filename(s),rows=m.frames.filter(r=>r.file===name);
  assert.equal(rows.length,1,'Missing or ambiguous input '+name);
  const r=rows[0],bytes=await readFile(join(folder,name));
  assert.equal(sha256(bytes),r.sha256,'Input hash '+name);
  assert.ok(Array.isArray(r.alpha_bounds)&&r.alpha_bounds.length===4&&r.alpha_bounds.every(Number.isInteger),'Invalid bounds');
  assert.ok(inside(r.alpha_bounds,s,scale,anchor),'Fixed projection clips visible source: '+name);
  planned.push({s,name,bytes});
 }
 await mkdir(out);const dir=join(out,'individual');await mkdir(dir);
 const result={revision,scope:'Alternative GLB gait export, not runtime admission',sourceSet:hd?'v0.9-camera-25':'legacy-v0.1',scale,anchor,expected:48,results:[],visualApproval:'PENDING'};
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const fingerprints=new Map();
 try{
  const page=await browser.newPage();
  await page.route('**/*',route=>route.abort());
  for(const {s,name,bytes} of planned){
   // Full individual texture, one common scale and fixed model ground origin.
   // No per-pose size/height/anchor adjustment; airborne motion remains airborne.
   const encoded=await page.evaluate(async({base64,size,foot,scale,anchor})=>{
    const response=await fetch('data:image/png;base64,'+base64);
    const im=await createImageBitmap(await response.blob());
    try{
     if(im.width!==512||im.height!==512)throw Error('Unexpected HD canvas');
     const c=document.createElement('canvas');c.width=size[0];c.height=size[1];
     const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(im,foot[0]-256*scale,foot[1]-anchor*scale,512*scale,512*scale);
     return c.toDataURL('image/png').split(',')[1];
    }finally{im.close()}
   },{base64:bytes.toString('base64'),size:s.canvasSize,foot:s.footAnchor,scale,anchor});
   const png=Buffer.from(encoded,'base64');
   const output=s.assetId.replace('motion:','').replaceAll('/','-')+'.png';
   await writeFile(join(dir,output),png,{flag:'wx'});
   const decoded=decodeMotionPng(png,s),qa=inspectMotionPixels(s,decoded.width,decoded.height,decoded.rgba);
   const errors=[...qa.errors];
   if(qa.visible){
    const fingerprint=sha256(Buffer.concat([Buffer.from(qa.visibleSize.join('x')+':'),Buffer.from(qa.visible)]));
    if(fingerprints.has(fingerprint))errors.push('Duplicate visible pixels with '+fingerprints.get(fingerprint));
    else fingerprints.set(fingerprint,s.assetId);
   }
   result.results.push({assetId:s.assetId,source:name,file:output,sha256:sha256(png),visibleHeight:qa.visibleHeight,visibleAlphaBounds:qa.bbox,errors,status:errors.length?'BLOCKED':'TECHNICAL_CANDIDATE_PASS_VISUAL_PENDING'});
  }
 }finally{await browser.close()}
 result.technicalPass=result.results.filter(r=>r.status==='TECHNICAL_CANDIDATE_PASS_VISUAL_PENDING').length;
 result.blocked=result.results.length-result.technicalPass;
 result.clean=git('status','--porcelain')===''&&git('rev-parse','HEAD')===revision;
 result.status=result.blocked===0&&result.clean?'PASS':'FAIL';
 await writeFile(join(out,'A01-GAIT-PILOT.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(result,null,2));
 if(result.status!=='PASS')process.exitCode=1;
}
