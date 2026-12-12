import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {browserPath} from '../../../tests/browser-path.mjs';
const url=process.argv[2]||'http://127.0.0.1:3013',out=resolve(process.argv[3]||'../YZ-V4-Runtime-Evidence-20261212/walkthrough');
await mkdir(out,{recursive:true});
const result=await build({stdin:{contents:`export * from './src/lib/game/model';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'cjs'});
const mod={exports:{}};vm.runInNewContext(result.outputFiles[0].text,{module:mod,exports:mod.exports,require:createRequire(import.meta.url)});const model=mod.exports;
const browser=await chromium.launch({executablePath:await browserPath(),headless:true,args:['--disable-gpu']});
const context=await browser.newContext({viewport:{width:1280,height:900},recordVideo:{dir:resolve(out,'video'),size:{width:1280,height:900}}});
const page=await context.newPage(),report={url,startedUtc:new Date().toISOString(),events:[],errors:[],limitations:['Synthetic local save transport; no production authentication or real save validation.','River/bridge walkthrough is subject to actual story/portal prerequisites; no bypass.']};
page.on('pageerror',e=>report.errors.push(e.message));
const state=()=>page.evaluate(()=>window.__YZ_V4.modelState());
const snap=()=>page.evaluate(()=>window.__YZ_V4.snapshot());
async function key(dir){await page.keyboard.press({up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}[dir]);await page.waitForTimeout(210);}
function path(s,x,y){const q=[{s,dirs:[]}],seen=new Set([`${s.player.x},${s.player.y}`]);while(q.length){const a=q.shift();if(a.s.player.x===x&&a.s.player.y===y)return a.dirs;for(const d of ['up','right','down','left']){const n=model.movePlayer(a.s,d),id=`${n.player.x},${n.player.y}`;if(n.location===s.location&&!seen.has(id)&&(n.player.x!==a.s.player.x||n.player.y!==a.s.player.y)){seen.add(id);q.push({s:n,dirs:[...a.dirs,d]});}}}return null;}
async function walk(label,x,y){const s=await state(),p=path(s,x,y);assert.ok(p,`No actual model route to ${label}`);for(const d of p)await key(d);const actual=await state();assert.equal(actual.player.x,x,label+'x');assert.equal(actual.player.y,y,label+'y');report.events.push({label,path:p,actualPlayer:actual.player,location:actual.location});}
async function face(dir){await key(dir);}
async function action(label){await page.keyboard.press('e');await page.waitForTimeout(750);report.events.push({label,actual:await state()});}
try{
 await page.goto(url,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__YZ_V4?.snapshot().ready&&document.querySelector('.yzg-phaser-host')?.style.opacity==='1',null,{timeout:60000});
 report.build=(await snap()).build;
 const loadedSnap=await snap();const expectedFaucets=[['WAT-14-CLOSED','d7ada2c910abf885cd95e9cd78555a7f0324156334d78eddae5cc585f53d613d','closed'],['WAT-14-OPEN','e1de36e029bb2898787360deb07178c3f11fa9b94f12974b3131872a7c3e7194','open']];
 for(const [assetId,sourceSha256,state] of expectedFaucets)assert.ok(loadedSnap.faucetOverrides.some(a=>a.assetId===assetId&&a.sourceSha256===sourceSha256&&a.state===state),`Missing verified faucet state override: ${assetId}`);
 assert.equal(loadedSnap.activeIrrigationState,'closed');
 report.events.push({label:'faucet pair loaded into shared irrigation canvas',status:'RUNTIME_PASS',states:loadedSnap.faucetOverrides,initialState:loadedSnap.activeIrrigationState});
 await walk('home approach',5,5);await face('up');await action('enter home');assert.equal((await state()).location,'home');
 await page.screenshot({path:resolve(out,'01-home.png'),fullPage:true});
 await walk('home exit',12,13);await action('leave home');assert.equal((await state()).location,'field');
 await walk('shed approach',11,5);await face('up');await action('enter shed');assert.equal((await state()).location,'shed');
 await page.screenshot({path:resolve(out,'02-shed.png'),fullPage:true});
 await walk('shed exit',12,13);await action('leave shed');assert.equal((await state()).location,'field');
 await walk('banana front',14,5);const before=await state();await face('up');const blocked=await state();assert.equal(blocked.player.x,before.player.x);assert.equal(blocked.player.y,before.player.y);
 report.events.push({label:'banana trunk collision',status:'RUNTIME_PASS',before:before.player,after:blocked.player});
 await page.screenshot({path:resolve(out,'03-banana-front.png'),fullPage:true});const front=await snap();
 await walk('banana behind',14,3);await page.waitForTimeout(400);await page.screenshot({path:resolve(out,'04-banana-behind.png'),fullPage:true});const back=await snap();
 assert.ok(front.actor.depth>front.bananas[0].depth);assert.ok(back.actor.depth<back.bananas[0].depth);
 report.events.push({label:'foot-based depth ordering',status:'RUNTIME_PASS',front:{actor:front.actor.depth,tree:front.bananas[0].depth},behind:{actor:back.actor.depth,tree:back.bananas[0].depth}});
 await walk('nursery approach',8,6);await face('up');report.events.push({label:'nursery actual interaction',context:model.getActionContext(await state())});
 await walk('farm approach',11,10);await face('left');const plotTarget=model.facing((await state()).player);await page.keyboard.press('1');await action('hoe actual facing plot');assert.ok((await state()).plots.some(p=>p.x===plotTarget.x&&p.y===plotTarget.y&&p.stage===-1));
 await page.screenshot({path:resolve(out,'05-farming.png'),fullPage:true});
 await action('sow actual facing plot');
 const planted=(await state()).plots.find(p=>p.x===plotTarget.x&&p.y===plotTarget.y);assert.equal(planted?.stage,0);report.events.push({label:'plant result',plot:planted});
 // End the route on (3,8) with the last step facing west.  A second
 // directional key would move onto the faucet tile, so validate the actual
 // action context before pressing E.
 await walk('faucet approach',3,8);const faucetState=await state();
 assert.equal(model.getActionContext(faucetState).kind,'irrigate');
 report.events.push({label:'faucet action context',context:model.getActionContext(faucetState),player:faucetState.player});
 await action('open faucet');assert.equal((await state()).irrigationOpen,true);
 const openSnap=await snap();assert.equal(openSnap.activeIrrigationState,'open');
 report.events.push({label:'open faucet visual follows canonical model state',status:'RUNTIME_PASS',state:openSnap.activeIrrigationState,overrides:openSnap.faucetOverrides});
 await page.screenshot({path:resolve(out,'06-irrigation.png'),fullPage:true});
 await walk('return home approach',5,5);await face('up');
 await page.getByRole('button',{name:/Simpan/}).click();await page.waitForTimeout(800);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('yz-test-save')).data);assert.equal(saved.irrigationOpen,true);assert.ok(saved.plots.length>0);
 await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>window.__YZ_V4?.snapshot().ready,null,{timeout:60000});assert.equal((await state()).irrigationOpen,true);
 report.events.push({label:'dummy save/reload',status:'RUNTIME_PASS'});
 report.final=await snap();report.status='RUNTIME_PASS_SCOPED_FIELD_HOME_SHED_FARM_IRRIGATION';
}catch(e){report.status='FAIL';report.failure=String(e.stack||e);await page.screenshot({path:resolve(out,'failure.png'),fullPage:true});process.exitCode=1;}
finally{await context.close();await browser.close();await writeFile(resolve(out,'walkthrough-report.json'),JSON.stringify(report,null,2));}
console.log(JSON.stringify({status:report.status,events:report.events.map(e=>e.label),failure:report.failure,errors:report.errors}));
