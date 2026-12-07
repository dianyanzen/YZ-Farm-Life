// The asset lab is an independent preview. Never publish gameplay through this entry point.
import assert from "node:assert/strict";
import {cpSync,mkdirSync,readFileSync,statSync,writeFileSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,join,extname,sep} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {chromium} from "@playwright/test";
import portable from "@sparticuz/chromium";
import {buildAssetScaleLab} from "./build-psl02-asset-scale-lab.mjs";

const root=resolve("experiments/pasirluyu-hd-vertical-slice/tester-lab");
const masters=resolve("game-assets/candidates/environments/psl02/production-masters");
const output=resolve("dist-psl02-asset-scale-only"), lab=join(output,"lab");
const manifest=JSON.parse(readFileSync(join(masters,"manifest.json"),"utf8").replace(/^\uFEFF/,""));
const renderer=readFileSync(join(root,"lab/psl02/index.html"),"utf8");
const props=JSON.parse(renderer.match(/const codexCandidateRows=(\[[^\r\n]+\]);/)[1]);
let sha;try{sha=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();}catch{sha=process.env.VERCEL_GIT_COMMIT_SHA;}
assert.match(sha??"",/^[0-9a-f]{40}$/);
if(process.env.VERCEL_GIT_COMMIT_SHA)assert.equal(sha,process.env.VERCEL_GIT_COMMIT_SHA);
mkdirSync(join(lab,"psl02/assets/frames"),{recursive:true});
const a01="A01-idle_9-front-00.png";
const frame=join(root,"lab/psl02/assets/frames",a01);
assert.equal(createHash("sha256").update(readFileSync(frame)).digest("hex"),
 "245fe2606ec04de6689c784645871e4ae83fc277c5a3f3220c7cb80ec197430d");
cpSync(frame,join(lab,"psl02/assets/frames",a01));
const view=readFileSync(join(root,"lab/psl02-asset-scale.html"),"utf8")
 .replace('href="/lab/psl02/"','href="https://yanzen-fl-tester-rbfesijve-dianyanzens-projects.vercel.app/lab/psl02/"');
writeFileSync(join(lab,"psl02-asset-scale.html"),view);
writeFileSync(join(output,"index.html"),'<!doctype html><html lang="id"><meta charset="utf-8"><title>Lab Skala Aset PSL-02</title><a href="/lab/psl02-asset-scale.html">Buka Lab Skala Aset PSL-02</a></html>');
await buildAssetScaleLab(output,masters,manifest.assets,props,sha);

const mime={".html":"text/html; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp"};
const server=createServer((req,res)=>{
 try{
  const p=new URL(req.url,"http://127.0.0.1").pathname;
  const file=resolve(output,"."+(p==="/"?"/index.html":p));
  if(req.method!=="GET"||!file.startsWith(output+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile())return void res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream"});
  res.end(readFileSync(file));
 }catch{res.writeHead(400).end();}
});
await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
const origin="http://127.0.0.1:"+server.address().port, results={};
try{
 const executablePath=await portable.executablePath();
 for(const [device,viewport] of Object.entries({desktop:{width:1150,height:800},mobile:{width:390,height:844}})){
  const browser=await chromium.launch({executablePath,args:portable.args});
  try{
   const page=await browser.newPage({viewport,isMobile:device==="mobile",hasTouch:device==="mobile"});
   const errors=[], failures=[];
   page.on("pageerror",error=>errors.push(String(error.message)));
   page.on("response",response=>{if(response.status()>=400)failures.push(response.url());});
   await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   assert.equal((await page.goto(origin+"/lab/psl02-asset-scale.html")).status(),200);
   await page.waitForFunction(()=>document.querySelector("#asset")?.options.length===251,null,{timeout:30_000,polling:100});
   for(const id of ["PSL02-WO-403","TLS-01","FX-02"]){
    await page.locator("#query").fill(id);
    await page.waitForFunction(id=>document.querySelector("#metrics")?.textContent.startsWith(id+" ·"),id,{timeout:10_000,polling:100});
    assert.equal(await page.locator("#asset option").count(),1);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
   results[device]="PASS";
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));}
writeFileSync(join(lab,"psl02-scale-assets/build-evidence.json"),JSON.stringify({sourceSha:sha,status:"PASS",scope:"asset visual comparison only; no gameplay candidate",assets:251,results},null,2)+"\n");
console.log("PSL02_SCALE_ONLY=PASS "+JSON.stringify({sha,assets:251,results}));
