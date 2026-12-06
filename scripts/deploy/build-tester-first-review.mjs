// Build-only Tester review. Exact public source refs; never use player data or credentials.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
const tools=resolve(process.env.YZ_QA_TOOLS||process.cwd());
const require=createRequire(join(tools,'package.json'));
const sharp=require('sharp'),{chromium}=require('@playwright/test');
const portable=require('@sparticuz/chromium');
const chromiumPath=await (portable.default||portable).executablePath();
const base='30ed8adaca8b38e8cdf6f997516a348c80a24fe1';
const engineering='2e45d12153ab4b09546004936805b8484d16b0bd';
const art='d1982c21daab22b075c45ec00db0cbc195e82882';
const root=mkdtempSync(join(tmpdir(),'yz-review-')),source=join(root,'source'),release=join(root,'release');
const git=(...a)=>execFileSync('git',a,{cwd:source,maxBuffer:64*1024*1024});
const run=(cmd,args,cwd=source,env=process.env)=>execFileSync(cmd,args,{cwd,env,stdio:'inherit',timeout:600000});
const hash=b=>createHash('sha256').update(b).digest('hex');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Scoped production-art bindings: each asset belongs to one existing fixture.
// These are presentation-only review placements in the existing blocked footprint.
const bindingSpecs=[
 {id:'WAT-14-CLOSED',owner:'psl02-faucet-closed-state',object:'faucet',state:'closed'},
 {id:'WAT-14-OPEN',owner:'psl02-faucet-open-state',object:'faucet',state:'open'},
 {id:'HOM-11',owner:'yanzen-home-porch-wall-lantern',object:'home',fraction:.67,inset:18,w:6,h:10},
 {id:'SHD-11',owner:'yanzen-tool-shed-empty-bucket',object:'shed',fraction:.83,inset:2,w:9,h:10},
 {id:'WRG-17',owner:'inggit-warung-menu-board',object:'warung',fraction:.85,inset:2,w:12,h:15},
 {id:'LST-07',owner:'yanzen-livestock-chicken-waterer',object:'coop',fraction:.82,inset:2,w:10,h:13},
 {"id":"HOM-10","owner":"yanzen-home-porch-bench","object":"home","fraction":0.19,"inset":4,"w":22,"h":12},
 {"id":"HOM-12","owner":"yanzen-home-door-doormat","object":"home","fraction":0.5,"inset":1,"w":14,"h":3},
 {"id":"SHD-06","owner":"yanzen-tool-shed-tool-rack","object":"shed","fraction":0.25,"inset":24,"w":15,"h":18},
 {"id":"SHD-08","owner":"yanzen-tool-shed-fertilizer-sack","object":"shed","fraction":0.4,"inset":3,"w":8,"h":12},
 {"id":"SHD-09","owner":"yanzen-tool-shed-seed-sack","object":"shed","fraction":0.58,"inset":3,"w":8,"h":12},
 {"id":"SHD-10","owner":"yanzen-tool-shed-storage-crate","object":"shed","fraction":0.73,"inset":19,"w":13,"h":10},
 {"id":"WRG-12","owner":"inggit-warung-coffee-glass","object":"table","fraction":0.23,"inset":2,"w":4,"h":5},
 {"id":"WRG-13","owner":"inggit-warung-tea-glass","object":"table","fraction":0.77,"inset":2,"w":4,"h":5},
 {"id":"WRG-14","owner":"inggit-warung-meal-plate","object":"table","fraction":0.5,"inset":8,"w":8,"h":4},
 {"id":"WRG-18","owner":"inggit-warung-hanging-lantern","object":"warung","fraction":0.17,"inset":32,"w":7,"h":12},
 {"id":"WRG-20","owner":"inggit-warung-waste-bin","object":"warung","fraction":0.08,"inset":2,"w":10,"h":14},
 {"id":"LST-04","owner":"yanzen-livestock-chicken-nest","object":"coop","fraction":0.24,"inset":3,"w":14,"h":7},
 {"id":"LST-11","owner":"yanzen-livestock-rice-straw-bundle","object":"coop","fraction":0.24,"inset":15,"w":12,"h":7},
 {"id":"LST-12","owner":"yanzen-livestock-chicken-feed-sack","object":"coop","fraction":0.53,"inset":3,"w":10,"h":12}
];
function transformProductionBindings(html,bindings){
 const replace=(from,to)=>{assert.equal(html.split(from).length,2,'Production binding source marker changed');html=html.replace(from,to)};
 const code='const productionBindings='+JSON.stringify(bindings)+';\n'+productionClient.toString()+'\nconst production=productionClient();\n';
 replace('const reviewProps=',code+'const reviewProps=');
 replace('function drawObject(o){if(drawReviewProp(o))return;', 'function drawObjectBaseline(o){if(drawReviewProp(o))return;');
 replace('function actor(', 'function drawObject(o){if(production.paintFaucet(o))return;drawObjectBaseline(o);production.paintAttachments(o)}\n function actor(');
 replace('await loadLivingMasters();$("world").hidden=false;', 'await loadLivingMasters();await production.load();$("world").hidden=false;');
 replace('<small id="living-art-status" role="status">Memuat aset hidup terbaru...</small>', '<small id="living-art-status" role="status">Memuat aset hidup terbaru...</small><p><label><input id="production-art-toggle" type="checkbox" checked> Detail HD baru (kandidat)</label></p><small id="production-art-status" role="status">Memuat detail HD...</small>');
 const coreBlock=t=>t.slice(t.indexOf('const core='),t.indexOf('})();const manifest=')+4);
 const core=new Function(coreBlock(html)+';return core')();
 const rectangles=[];
 for(const p of bindings){
  const o=core.D.objects.find(o=>o[0]===p.object);assert.ok(o,p.object);
  if(!p.state){
   const [, ,x,y,w,h]=o,px=x+w*p.fraction,py=y+h-p.inset/20;
   assert.ok(px>=x&&px<x+w&&py>=y&&py<y+h&&core.blocked(Math.floor(px),Math.floor(py)),'Attachment anchor outside protected object: '+p.id);
   const b={id:p.id,object:p.object,left:px*20-p.w/2,right:px*20+p.w/2,top:py*20-p.h,bottom:py*20};
   assert.ok(b.left>=x*20&&b.right<=(x+w)*20&&b.top>=y*20&&b.bottom<=(y+h)*20,'Attachment silhouette envelope outside footprint: '+p.id);
   for(const old of rectangles.filter(r=>r.object===p.object))assert.ok(!(b.left<old.right&&b.right>old.left&&b.top<old.bottom&&b.bottom>old.top),'Attachment envelopes overlap: '+p.id+' / '+old.id);
   rectangles.push(b);
  }
 }
 assert.equal(core.selfTest(),69);
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new Function(scripts[0][1]);
 return html;
}
function productionClient(){
 const loaded=new Map(),errors=[],drawn=new Set();
 let lastFaucet=null;
 const enabled=()=>!$("blueprint-only").checked&&$("production-art-toggle").checked;
 async function load(){
  for(const p of productionBindings){
   let im;
   try{
    const res=await fetch('/lab/psl02-review/masters/'+p.file,{credentials:'omit',redirect:'error'});
    if(!res.ok)throw Error('missing');
    const bytes=await res.arrayBuffer();
    if(bytes.byteLength!==p.bytes||hex(await crypto.subtle.digest('SHA-256',bytes))!==p.sha256)throw Error('hash');
    im=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    if(im.width!==p.width||im.height!==p.height)throw Error('dimensions');
    const bounds=livingBounds(im);
    if(bounds.some((v,i)=>Math.abs(v-p.bounds[i])>2))throw Error('alpha bounds');
    loaded.set(p.id,{im,bounds});
   }catch(e){if(im)im.close();errors.push(p.id+': '+e.message)}
  }
  $("production-art-status").textContent=loaded.size+'/'+productionBindings.length+' detail HD • '+errors.length+' gagal; fallback lama/dummy aktif • visual PENDING';
 }
 function paint(p,x,y){
  const a=loaded.get(p.id);if(!a)return false;
  const [l,t,r,b]=a.bounds,k=Math.min(p.w/(r-l),p.h/(b-t));
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(a.im,x-(l+r)*k/2,y-b*k,a.im.width*k,a.im.height*k);ctx.restore();
  drawn.add(p.id);return true;
 }
 function paintAttachments(o){
  if(!enabled())return;
  for(const p of productionBindings.filter(p=>!p.state&&p.object===o[0])){
   const x=(o[2]+o[4]*p.fraction)*TILE,y=(o[3]+o[5])*TILE-p.inset;
   if(!paint(p,x,y)){
    // Owner-authorized local review dummy; no final artwork or gameplay claim.
    ctx.save();ctx.fillStyle='#a49a7d';ctx.fillRect(x-p.w/2,y-p.h,p.w,p.h);
    ctx.strokeStyle='#615a48';ctx.strokeRect(x-p.w/2,y-p.h,p.w,p.h);ctx.restore();
   }
  }
 }
 function paintFaucet(o){
  if(o[0]!=='faucet'||!enabled()||!$("living-art-toggle").checked){if(o[0]==='faucet')lastFaucet=null;return false}
  const closed=loaded.get('WAT-14-CLOSED'),open=loaded.get('WAT-14-OPEN');
  // Pair admission is atomic; never show the wrong state when one image is missing.
  if(!closed||!open||closed.im.width!==open.im.width||closed.im.height!==open.im.height){lastFaucet=null;return false}
  const key=s.irrigation?'WAT-14-OPEN':'WAT-14-CLOSED',a=loaded.get(key);
  const [l,t,r,b]=closed.bounds,ob=open.bounds;
  const k=Math.min(13/(Math.max(r,ob[2])-Math.min(l,ob[0])),15/(Math.max(b,ob[3])-Math.min(t,ob[1])));
  const x=(o[2]+o[4]/2)*TILE,y=(o[3]+o[5])*TILE;
  ctx.save();
  // The new state art contains the tap only. Its basin/support is intentionally dummy.
  ctx.fillStyle='#766d58';ctx.fillRect(x-8,y-6,16,5);
  ctx.fillStyle='#b4a88d';ctx.fillRect(x-7,y-7,14,4);
  ctx.fillStyle='#887e6c';ctx.fillRect(x-3,y-15,6,8);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(a.im,x-(l+r)*k/2,y-6-b*k,a.im.width*k,a.im.height*k);ctx.restore();
  drawn.add(key);lastFaucet=key;
  // Keep the previous layer's diagnostics separate; no claim its artwork was drawn.
  return true;
 }
 return {load,paintFaucet,paintAttachments,loaded,errors,drawn,get lastFaucet(){return lastFaucet}};
}

function standaloneAdapter(model,mapped,core){
 const byHD=new Map(mapped.map(p=>[p.x+','+p.y,p])),byCanonical=new Map(mapped.map(p=>[p.legacyX+','+p.legacyY,p]));
 if(byHD.size!==48||byCanonical.size!==48)throw Error('Invalid farm identity map');
 const project=(view,game)=>{
  const plots={};for(const p of game.plots){const cell=byCanonical.get(p.x+','+p.y);if(!cell)throw Error('Unknown canonical plot');plots[cell.x+','+cell.y]={stage:p.stage,wet:p.watered,yields:p.harvests??0}}
  return {...view,game,day:game.day,seeds:game.seeds,harvest:game.harvested,irrigation:!!game.irrigationOpen,plots};
 };
 const initial=()=>project(core.initial(),model.newGame());
 function move(view,dir){
  const next=core.move(view,dir);if(next.x===view.x&&next.y===view.y)return next;
  // Same four successful outdoor tile steps per minute as Legacy movePlayer.
  const g=view.game,steps=(g.walkingSteps??0)+1;
  return project(next,{...g,walkingSteps:steps%4,minutes:Math.min(1320,g.minutes+Math.floor(steps/4))});
 }
 function equip(view,tool){
  const g=view.game,n=tool==='hand'?{...g,equippedTool:null}:model.equipFarmTool(g,tool);
  return project(view,n);
 }
 function interact(view,x,y,kind){
  if(Math.abs(view.x-x)+Math.abs(view.y-y)!==1)return {view,message:'Dekati objek terlebih dahulu.'};
  const g=view.game;
  if(kind==='faucet'){
   const f=core.D.objects.find(o=>o[0]==='faucet');
   if(!f||x!==f[2]||y!==f[3])return {view,message:'Dekati keran terlebih dahulu.'};
   const r=model.irrigateGarden({...g,player:{x:1,y:8,dir:'right'}});
   return {view:project(view,{...r.state,player:g.player}),message:r.message};
  }
  if(kind==='Bibit'){
   const n=core.D.objects.find(o=>o[0]==='nursery');
   if(!n||x!==n[2]||y!==n[3])return {view,message:'Dekati meja semai.'};
   return {view:project(view,{...g,nurseryChecked:true}),message:'Meja semai diperiksa. Bibit tersedia: '+g.seeds+'.'};
  }
  if(kind!=='farm')return {view,message:'Interaksi belum tersedia: '+kind};
  const cell=byHD.get(x+','+y);if(!cell||!core.farm(x,y))return {view,message:'Bukan petak kebun.'};
  const p=g.plots.find(p=>p.x===cell.legacyX&&p.y===cell.legacyY);
  let tool;
  // Legacy selects hand actions automatically without requiring a different equipped tool.
  if(p?.stage===3)tool='harvest';else if(p?.stage===-1)tool='seed';
  else if(p?.watered)return {view,message:'Sudah disiram · Tunggu hari berikutnya'};
  else if(p&&p.stage>=0&&g.equippedTool==='water')tool='water';
  else if(!p&&g.equippedTool==='hoe')tool='hoe';
  else return {view,message:p?'Perlu Gembor Penyiram':'Perlu Cangkul'};
  const r=model.applyFarmTool({...g,player:{x:cell.legacyX-1,y:cell.legacyY,dir:'right'}},tool);
  return {view:project(view,{...r.state,player:g.player}),message:r.message};
 }
 function qaDay(view){
  // QA only: do not invent a playable bed/room or expose this as normal sleep.
  const g=view.game,n=model.nextDay({...g,location:'home',player:{x:9,y:8,dir:'up'}});
  if(n.day!==g.day+1)throw Error('Legacy bed fixture no longer valid');
  return project(view,{...n,location:g.location,player:g.player});
 }
 const weather=view=>model.weatherForDay(view.game.day);
 const money=view=>model.formatGameRupiah(view.game.coins);
 const overview=view=>model.farmOverview(view.game);
 const level=view=>model.playerLevel(view.game);
 return {initial,move,equip,interact,qaDay,weather,money,overview,level};
}
function compileLegacyModel(ts,modelSource,cast,rooms){
 // Only repository-public fictional cast and room geometry are allowed dependencies.
 // No private residents, game client, auth, DB, network or actual player records.
 const js=ts.transpileModule(modelSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},reportDiagnostics:true});
 if(js.diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error))throw Error('Legacy model transpilation failed');
 const json=JSON.stringify({'../../../game-assets/catalog/cast.json':cast,'./yanzen-room-layout.json':rooms});
 return 'const legacyModel=(()=>{const exports={};const data='+json+';const require=id=>{if(!Object.hasOwn(data,id))throw Error("Unexpected model dependency");return data[id]};\n'+js.outputText+'\nreturn Object.freeze({newGame:exports.newGame,equipFarmTool:exports.equipFarmTool,applyFarmTool:exports.applyFarmTool,irrigateGarden:exports.irrigateGarden,nextDay:exports.nextDay,weatherForDay:exports.weatherForDay,formatGameRupiah:exports.formatGameRupiah,farmOverview:exports.farmOverview,playerLevel:exports.playerLevel});})();\n';
}
function transformStandalone(html,modelCode,mapped){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Standalone source marker changed: '+from);html=html.replace(from,to)};
 const code=modelCode+'\n'+standaloneAdapter.toString()+'\nconst life=standaloneAdapter(legacyModel,'+JSON.stringify(mapped)+',core);\n';
 replace('const $=id=>document.getElementById(id)',code.replace(/<\/script/gi,'<\\/script')+'const $=id=>document.getElementById(id)');
 replace('let s=core.initial(),imgs=', 'let s=life.initial(),imgs=');
 replace('s=core.initial();pos=', 's=life.initial();$("tool").value=s.game.equippedTool??"hand";syncTools();pos=');
 replace('s=core.nextDay(s);status("Hari berikutnya")','s=life.qaDay(s);status("Hari berikutnya (fixture QA)")');
 if(html.split('s=core.move(s,d)').length!==3)throw Error('Movement consumers changed');
 html=html.replaceAll('s=core.move(s,d)','s=life.move(s,d)');
 const start=html.indexOf(' if(kind==="faucet"){s=core.action(s,"irrigation")'),end=html.indexOf('\n function target(',start);
 if(start<0||end<0)throw Error('Action source changed');
 html=html.slice(0,start)+' const result=life.interact(s,x,y,kind);s=result.view;status(result.message)}'+html.slice(end);
 replace('function syncTools(){for(const b of toolButtons)b.setAttribute("aria-pressed",String(b.dataset.tool===$("tool").value))}', 'function syncTools(){s=life.equip(s,$("tool").value);$("tool").value=s.game.equippedTool??"hand";for(const b of toolButtons){b.disabled=b.dataset.tool!=="hand"&&!s.game.carriedTools.includes(b.dataset.tool);b.setAttribute("aria-pressed",String(b.dataset.tool===$("tool").value))}}');
 // Dedicated status row before the canvas, and menu access alongside the tool buttons.
 const h0=html.indexOf('<div id="psl-hud">'),h1=html.indexOf('<div id="mobile-controls"',h0);
 if(h0<0||h1<0)throw Error('HUD source changed');
 html=html.slice(0,h0)+html.slice(h1);
 replace('<canvas hidden id="world"', '<div id="psl-status-strip" aria-label="Status permainan"><span>Hari <b id="psl-day">1</b> · <b id="psl-clock">06:20</b> · <span id="psl-weather">cerah</span></span><span id="psl-money">Rp28.000</span><span>Lab</span></div><canvas hidden id="world"');
 replace('<button type="button" data-tool="water" aria-pressed="false">Gembor</button>', '<button type="button" data-tool="water" aria-pressed="false">Gembor</button><button type="button" id="game-menu-button" aria-label="Menu permainan" aria-haspopup="dialog">Menu</button>');
 replace('<p id="interaction" role="status">','<span id="psl-stock">Bibit <b id="psl-seeds">12</b> · Panen <b id="psl-harvest">0</b></span><p id="interaction" role="status">');
 replace('Hari berikutnya (dummy)','Hari berikutnya (fixture QA)');
 replace('<p>Progres di lab bersifat sementara. Keluar akan mengakhiri sesi ini.</p>','<section aria-label="Ringkasan kebun"><p id="standalone-summary"></p><p>Peralatan dibawa: <span id="standalone-tools"></span></p><p>Progres di lab bersifat sementara. Keluar akan mengakhiri sesi ini. Tidur di rumah, penyimpanan alat, penjualan dan pembelian belum tersedia.</p></section>');
 const j=html.indexOf('const refreshPslHud = (() => {'),k=html.indexOf(' async function v3Fetch(',j);
 if(j<0||k<0)throw Error('HUD refresh source changed');
 html=html.slice(0,j)+`function refreshPslHud(){
  const g=s.game,values={ "psl-day":s.day,"psl-clock":String(Math.floor(g.minutes/60)).padStart(2,"0")+":"+String(g.minutes%60).padStart(2,"0"),"psl-weather":life.weather(s),"psl-money":life.money(s),"psl-seeds":s.seeds,"psl-harvest":s.harvest};
  if(gameMenu.open){values["standalone-summary"]="Level "+life.level(s)+" · XP "+g.stats.xp+" · Aktivitas "+g.stats.actions+" · "+life.overview(s).next;values["standalone-tools"]=g.carriedTools.map(t=>t==="hoe"?"Cangkul":t==="water"?"Gembor":t).join(", ");}
  for(const [id,value] of Object.entries(values)){const el=$(id),v=String(value);if(el.textContent!==v)el.textContent=v}
 }\n`+html.slice(k);
 const css=`
 /* Owner-approved clean Legacy-inspired HUD. All persistent controls are outside the world. */
 #psl-status-strip{display:flex;flex:0 0 auto;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 10px;padding:5px 8px;background:#263d2c;color:#fff1cf;font:600 12px/1.35 system-ui,sans-serif;box-sizing:border-box}
 .hud-ready #mobile-controls{display:flex;position:static;transform:none;left:auto;right:auto;bottom:auto;flex:none;flex-direction:column;gap:4px;padding:4px 8px;background:#34291c;border:0;border-radius:0;pointer-events:auto}
 .hud-ready #hotbar{position:static;transform:none;display:flex;justify-content:center;flex-wrap:wrap;gap:4px;background:none;border:0;padding:0;pointer-events:auto}
 .hud-ready #hotbar button,#game-menu-button{position:static;inset:auto;min-height:44px;min-width:44px;margin:0;padding:5px 9px;touch-action:manipulation}
 .hud-ready #psl-controls{position:static;transform:none;max-width:none;pointer-events:auto;border-radius:0;background:#34291c;display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 10px}
 #psl-stock{white-space:nowrap;font-size:12px}
 .hud-ready #action-row{display:flex;align-items:center;justify-content:space-between;pointer-events:auto}
 @media (hover:hover) and (pointer:fine) and (min-width:601px){.hud-ready #action-row{display:none}}
 @media (orientation:landscape) and (any-pointer:coarse),(orientation:landscape) and (max-width:600px){
 .hud-ready #mobile-controls{flex-direction:row;justify-content:space-between;align-items:center}
 .hud-ready #hotbar{flex:1 1 auto}
 .hud-ready #action-row{flex:0 0 auto;gap:8px}
 .hud-ready #stick{width:72px;height:72px}
 .hud-ready #mobile-controls #action-button{width:52px;height:52px}
 .hud-ready #mobile-controls #run-button{width:44px;height:44px}
 }
 `;
 replace('</style>',css+'</style>');
 // Subtle ambient light only; rain watering is the actual Legacy model behavior.
 replace('livingInsects();\n if($("grid").checked)', 'livingInsects();if(!$("blueprint-only").checked){const m=s.game.minutes,w=life.weather(s);let tint=m>=1140?"#182a5550":m>=1020?"#9a603020":w==="hujan"?"#29496b18":w==="berawan"?"#42546b0d":null;if(tint){ctx.fillStyle=tint;ctx.fillRect(camera.x,camera.y,camera.w,camera.h)}}\n if($("grid").checked)');
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];if(scripts.length!==1)throw Error('Unexpected script count');new Function(scripts[0][1]);return html;
}
function standaloneChecks(model,mapped,core){
 const life=standaloneAdapter(model,mapped,core);let n=0;const check=(v,label)=>{if(!v)throw Error(label);n++};
 let s=life.initial();check(s.day===1&&s.seeds===12&&s.game.minutes===380&&s.game.coins===280,'initial Legacy defaults');
 for(const p of mapped){
  let a={...life.initial(),x:p.x-1,y:p.y,dir:'right'};
  a=life.interact(a,p.x,p.y,'farm').view;
  check(a.game.plots.length===1&&a.game.plots[0].x===p.legacyX&&a.game.plots[0].y===p.legacyY,'48 canonical hoe slots');
  a=life.interact(a,p.x,p.y,'farm').view;check(a.seeds===11&&a.plots[p.x+','+p.y].stage===0,'48 canonical plant slots');
  a=life.equip(a,'water');a=life.interact(a,p.x,p.y,'farm').view;check(a.game.plots[0].watered,'48 canonical water slots');
 }
 let p=mapped[0];s={...s,x:p.x-1,y:p.y};s=life.equip(s,'hand');check(life.interact(s,p.x,p.y,'farm').view===s,'hand cannot till');
 s=life.equip(s,'hoe');s=life.interact(s,p.x,p.y,'farm').view;s=life.interact(s,p.x,p.y,'farm').view;
 check(s.game.minutes===386&&s.game.stats.xp===10,'Legacy action clock and XP');
 s=life.equip(s,'water');s=life.interact(s,p.x,p.y,'farm').view;
 let wet=s;check(life.interact(wet,p.x,p.y,'farm').view===wet,'repeat water no extra cost');
 for(let i=0;i<3;i++){s=life.qaDay(s);if(i<2)s=life.interact(s,p.x,p.y,'farm').view}
 check(s.plots[p.x+','+p.y].stage===3,'Legacy next-day growth');s=life.interact(s,p.x,p.y,'farm').view;
 check(s.harvest===1&&s.game.coins===280&&s.game.plots[0].harvests===1,'harvest not a sale');
 check(s.day===4&&s.game.minutes===383,'day reset plus harvest time');
 let f=core.D.objects.find(o=>o[0]==='faucet');let a={...s,x:f[2]-1,y:f[3]};a=life.interact(a,f[2],f[3],'faucet').view;check(a.irrigation&&a.game.plots[0].watered,'irrigation supplies planted crop');
 a=life.interact(a,f[2],f[3],'faucet').view;check(!a.irrigation&&a.game.plots[0].watered,'closing preserves watering');
 a=life.qaDay(a);check(a.day===5&&life.weather(a)==='hujan'&&a.game.plots[0].watered,'rain day supplies crop');
 let b=life.initial(),steps=core.route(b,[[b.x+1,b.y]]);check(steps?.length>0,'clock route fixture');const start=b.game.minutes;
 for(let i=0;i<4;i++){const d=i%2? 'left':'right';b=life.move(b,d)}check(b.game.minutes===start+1,'four successful steps one minute');
 let blocked={...b,x:1,y:1};check(life.move(blocked,'left').game.minutes===blocked.game.minutes,'blocked move no time');
 check(life.interact(s,p.x+5,p.y,'farm').view===s,'reject remote action');
 check(life.initial().game.plots.length===0,'isolated reset');
 return n;
}

const batchMaterialIds=["TER-01","TER-02","TER-03","TER-04","TER-05","TER-06","TER-07","TER-08","TER-09","TER-10","TER-11","TER-12","INF-01","INF-03","INF-04","INF-05","INF-08","WAT-02"];
const batchHomeIds=["HOM-01","HOM-02","HOM-04","HOM-07","HOM-08","HOM-09"];
const batchEffectIds=["WAT-08","WAT-09","WAT-10","WAT-11","ANI-02","ANI-03","ANI-04","ANI-05","ANI-07","ANI-08","ANI-10"];
const batchGroundProps=[{"id":"VEG-15","x":1.4,"y":6.3,"w":18,"h":23},{"id":"VEG-18","x":6.8,"y":5.2,"w":22,"h":22},{"id":"VEG-20","x":13.7,"y":2.8,"w":23,"h":25},{"id":"VEG-12","x":46,"y":6.2,"w":22,"h":30},{"id":"VEG-07","x":0.8,"y":6,"w":48,"h":65,"boundary":true},{"id":"VEG-10","x":47.1,"y":8,"w":54,"h":70,"boundary":true},{"id":"VEG-24","x":0.65,"y":12.2,"w":15,"h":12,"boundary":true},{"id":"VEG-25","x":47.1,"y":16.2,"w":30,"h":13,"boundary":true},{"id":"DEC-02","x":0.65,"y":9.5,"w":16,"h":10,"boundary":true},{"id":"DEC-03","x":47.1,"y":4,"w":22,"h":16,"boundary":true},{"id":"DEC-04","x":0.65,"y":16.5,"w":16,"h":12,"boundary":true},{"id":"DEC-13","x":6.4,"y":6.5,"w":22,"h":10},{"id":"FRM-17","x":0.75,"y":14.8,"w":16,"h":30,"boundary":true},{"id":"FRM-13","x":0.7,"y":10.8,"w":22,"h":15,"boundary":true},{"id":"FRM-14","x":0.7,"y":17.7,"w":22,"h":16,"boundary":true},{"id":"FRM-15","x":0.7,"y":8.6,"w":5,"h":19,"boundary":true},{"id":"LST-03","x":47.1,"y":15,"w":22,"h":14,"boundary":true}];
const batchIds=["TER-01","TER-02","TER-03","TER-04","TER-05","TER-06","TER-07","TER-08","TER-09","TER-10","TER-11","TER-12","INF-01","INF-03","INF-04","INF-05","INF-08","WAT-02","HOM-01","HOM-02","HOM-04","HOM-07","HOM-08","HOM-09","WAT-08","WAT-09","WAT-10","WAT-11","ANI-02","ANI-03","ANI-04","ANI-05","ANI-07","ANI-08","ANI-10","VEG-15","VEG-18","VEG-20","VEG-12","VEG-07","VEG-10","VEG-24","VEG-25","DEC-02","DEC-03","DEC-04","DEC-13","FRM-17","FRM-13","FRM-14","FRM-15","LST-03"];
const baselineNativeIds=["FRM-09","LST-13","VEG-04","VEG-08","VEG-05","HOM-13","SHD-07","VEG-02","HOM-15","DEC-01","VEG-11","VEG-19","VEG-06","VEG-09","VEG-13","FRM-18","LST-08","LST-09","LST-10","ANI-06"];
function batchClient(){
 const loaded=new Map(),errors=[],drawn=new Set(),patterns=new Map();
 const active=()=>!$("blueprint-only").checked&&$("batch-art-toggle").checked;
 async function load(){
  // Bounded concurrent fetches. Each asset retains its own file and owner.
  for(let i=0;i<batchRows.length;i+=6)await Promise.all(batchRows.slice(i,i+6).map(async p=>{
   let im;try{const res=await fetch('/lab/psl02-review/masters/'+p.file,{credentials:'omit',redirect:'error'});if(!res.ok)throw Error('missing');
    const b=await res.arrayBuffer();if(b.byteLength!==p.bytes||hex(await crypto.subtle.digest('SHA-256',b))!==p.sha256)throw Error('hash');
    im=await createImageBitmap(new Blob([b],{type:'image/png'}));if(im.width!==p.width||im.height!==p.height)throw Error('dimensions');
    const bounds=p.material?[0,0,im.width,im.height]:livingBounds(im);
    loaded.set(p.id,{im,bounds});
   }catch(e){if(im)im.close();errors.push(p.id+': '+e.message)}
  }));
  $("batch-art-status").textContent=loaded.size+'/'+batchRows.length+' aset batch HD • '+errors.length+' gagal • skala/visual PENDING';
 }
 function pattern(id,normalized=false,repeat='repeat'){
  if(!active())return null;const a=loaded.get(id);if(!a)return null;
  const key=id+':'+normalized+':'+repeat;if(!patterns.has(key)){
   const p=ctx.createPattern(a.im,repeat);if(!p)return null;
   // Each pattern covers a continuous surface, not reusable sprite instances.
   const scale=22/a.im.width,sy=22/a.im.height;
   p.setTransform(new DOMMatrix([normalized?scale/MW:scale,0,0,normalized?sy/MH:sy,0,0]));patterns.set(key,p);
  }
  drawn.add(id);return patterns.get(key);
 }
 function paint(id,x,y,w,h,alpha=1){
  if(!active())return false;const a=loaded.get(id);if(!a)return false;
  const [l,t,r,b]=a.bounds,k=Math.min(w/(r-l),h/(b-t));
  ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=true;
  ctx.drawImage(a.im,x-(l+r)*k/2,y-b*k,a.im.width*k,a.im.height*k);ctx.restore();drawn.add(id);return true;
 }
 function softPatch(id,x,y,rx,ry,opacity){
  const p=pattern(id);if(!p)return;
  // A continuous material patch with a feathered, irregular perimeter; no new obstacle.
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,Math.PI*2);ctx.clip();ctx.scale(1/rx,1/ry);ctx.translate(-x,-y);
  ctx.globalAlpha=opacity;ctx.fillStyle=p;ctx.fillRect(x-rx,y-ry,2*rx,2*ry);ctx.restore();
 }
 function ground(){
  if(!active())return;
  const p=pattern('TER-01');if(p){ctx.save();ctx.globalAlpha=.8;ctx.fillStyle=p;ctx.fillRect(0,0,MW,MH);ctx.restore()}
  softPatch('TER-02',4.8*TILE,6.0*TILE,3.8*TILE,2*TILE,.28);
  softPatch('TER-03',13.4*TILE,15.5*TILE,2.1*TILE,2.7*TILE,.22);
  softPatch('TER-04',7.3*TILE,5.0*TILE,5.6*TILE,2.0*TILE,.32);
  softPatch('TER-05',3.5*TILE,4.9*TILE,3.0*TILE,1.6*TILE,.46);
  softPatch('TER-11',11.5*TILE,5.0*TILE,2.1*TILE,1.5*TILE,.35);
  if(life.weather(s)==='hujan')softPatch('TER-09',10.7*TILE,14.4*TILE,1.6*TILE,1.9*TILE,.46);
 }
 function material(name,fallback,normalized){
  const id={road:'INF-01',bank:'TER-12',water:'WAT-02',bridge:'INF-08'}[name];
  return id?pattern(id,normalized)||fallback:fallback;
 }
 function roads(roads){
  if(!active())return false;
  // All shoulders and surfaces follow the existing validated curves.
  for(const r of roads)curve(r.c,r.w+.026,'#78905e66');
  for(const r of roads)curve(r.c,r.w+.016,pattern('INF-05',true)||'#9e8e70');
  roads.forEach((r,i)=>curve(r.c,r.w,pattern(i<2?'INF-01':'INF-03',true)||'#777467'));
  return true;
 }
 function paths(){
  if(!active()||!$("living-paths").checked)return false;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  for(const path of LIVING_PATHS){ctx.beginPath();path.forEach(([x,y],i)=>{const a=(x+.5)*TILE,b=(y+.5)*TILE;i?ctx.lineTo(a,b):ctx.moveTo(a,b)});
   ctx.lineWidth=9;ctx.strokeStyle='#9d8c674f';ctx.stroke();ctx.lineWidth=6;ctx.strokeStyle=pattern('INF-04')||'#b7a27e';ctx.stroke();
  }ctx.restore();return true;
 }
 function beds(){
  if(!active())return;
  // Continuous beds; individual plot state PNGs still own the crop/plot visuals.
  for(const [x,y,w,h] of core.D.farms){
   const X=x*TILE,Y=y*TILE,W=w*TILE,H=h*TILE;
   rounded(ctx,X-3,Y-3,W+6,H+7,5,'#4e563a55');
   rounded(ctx,X-2,Y-2,W+4,H+4,3,'#896547');
   const p=pattern('TER-06');if(p)rounded(ctx,X-1,Y-1,W+2,H+2,2,p);
  }
  // The oriented transition is used on one horizontal edge, never repeated vertically.
  const p=pattern('TER-10',false,'repeat-x');if(p){ctx.save();ctx.translate(2*TILE,7.65*TILE);ctx.globalAlpha=.55;ctx.fillStyle=p;ctx.fillRect(0,0,8*TILE,7);ctx.restore()}
 }
 function soil(x,y,p){
  if(!active())return false;
  const pat=pattern(!p?'TER-06':p.wet?'TER-08':'TER-07');
  if(!pat)return false;ctx.fillStyle=pat;ctx.fillRect(x*TILE+.5,y*TILE+.5,TILE-1,TILE-1);return true;
 }
 function home(o){
  if(o[0]!=='home'||!active()||!batchHomeIds.every(id=>loaded.has(id)))return false;
  const x=(o[2]+o[4]/2)*TILE,y=(o[3]+o[5])*TILE;
  // Atomic candidate group: ground levels are fixed; facade openings need owner visual review.
  paint('HOM-07',x,y,100,12);
  paint('HOM-08',x,y+3,104,17);
  paint('HOM-09',x,y+9,24,13);
  ctx.save();ctx.fillStyle='#6d5036';ctx.fillRect(x-42,y-40,84,38);ctx.restore();
  paint('HOM-04',x,y-2,20,34);
  paint('HOM-02',x,y-2,100,49);
  paint('HOM-01',x,y-32,114,44);
  return true;
 }
 function scenery(){
  if(!active())return [];
  return batchGroundProps.map((p,i)=>({depth:p.y*TILE,order:200+i,draw:()=>paint(p.id,p.x*TILE,p.y*TILE,p.w,p.h)}));
 }
 function effects(){
  if(!active())return;
  // Single independently owned effect per location. Positions follow the existing river centerline.
  const riverAt=t=>roadCenterline(core.D.water,t).map((v,i)=>v*(i?MH:MW));
  for(const [id,t,w,h] of [['WAT-08',.23,16,6],['WAT-09',.48,18,4],['WAT-10',.67,16,5],['ANI-08',.38,9,5]]){
   const [x,y]=riverAt(t);paint(id,x,y,w,h,id==='ANI-08'?.45:.72)
  }
  if(s.irrigation)paint('WAT-11',9.3*TILE,11.9*TILE,15,5,.7);
  // Small ambient fauna use a fixed owner and a modest deterministic drift, no NPC or capture mechanic.
  const drift=lowMotion.matches?0:Math.sin(ambientTime*.8)*2;
  for(const [id,x,y,w,h] of [['ANI-02',7.0,7.1,6,5],['ANI-03',6.8,5.5,4,4],['ANI-04',5.6,5.3,8,8],['ANI-05',44.3,5.8,9,8],['ANI-07',1.5,11.4,7,5],['ANI-10',1.5,6.8,5,4]])paint(id,x*TILE+drift,y*TILE,w,h);
 }
 return {load,ground,material,roads,paths,beds,soil,home,scenery,effects,loaded,errors,drawn};
}
function transformBatch(html,batchRows){
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error('Batch source marker changed: '+a);html=html.replace(a,b)};
 const code='const batchRows='+JSON.stringify(batchRows)+';\nconst batchHomeIds='+JSON.stringify(batchHomeIds)+';\nconst batchGroundProps='+JSON.stringify(batchGroundProps)+';\n'+batchClient.toString()+'\nconst batch=batchClient();\n';
 replace('const productionBindings=',code+'const productionBindings=');
 replace('await production.load();$("world").hidden=false;','await production.load();await batch.load();$("world").hidden=false;');
 replace('function artMaterial(name,fallback,normalized=false){','function artMaterial(name,fallback,normalized=false){const native=batch.material(name,null,normalized);if(native)return native;');
 replace('function paintRoadSurfaces(roads){','function paintRoadSurfaces(roads){if(batch.roads(roads))return;');
 replace('function drawLivingPaths(){','function drawLivingPaths(){if(batch.paths())return;');
 replace('const D=core.D;\n curve(D.water','batch.ground();const D=core.D;\n curve(D.water');
 replace(' paintDoorLandings();\n for(const [a,b,w,h] of D.farms)',' paintDoorLandings();batch.beds();\n for(const [a,b,w,h] of D.farms)');
 replace('ctx.drawImage(soil,x*TILE,y*TILE,TILE,TILE);if(p?.stage>=0)', 'if(batch.soil(x,y,p)){ctx.save();ctx.globalAlpha=.34;ctx.drawImage(soil,x*TILE,y*TILE,TILE,TILE);ctx.restore()}else ctx.drawImage(soil,x*TILE,y*TILE,TILE,TILE);if(p?.stage>=0)');
 replace('drawObjectBaseline(o);production.paintAttachments(o)','if(!batch.home(o))drawObjectBaseline(o);else drawReviewProp(o,"home-pot",.93);production.paintAttachments(o)');
 replace('...reviewScenery.map(([id,px,py],i) => ({','...batch.scenery(),...reviewScenery.map(([id,px,py],i) => ({');
 replace('livingInsects();if(!','livingInsects();batch.effects();if(!');
 replace('<small id="production-art-status" role="status">Memuat detail HD...</small>','<small id="production-art-status" role="status">Memuat detail HD...</small><p><label><input id="batch-art-toggle" type="checkbox" checked> Material dan komposisi HD (kandidat)</label></p><small id="batch-art-status" role="status">Memuat batch HD...</small>');
 // Fixed actor world scale; widen field of view without adding player-controlled zoom.
 replace('let w=portrait?240*aspect:320,h=portrait?240:320/aspect;', 'let w=portrait?320*aspect:420,h=portrait?320:420/aspect;');
 const core=new Function(html.slice(html.indexOf('const core='),html.indexOf('})();const manifest=')+4)+';return core')();
 for(const p of batchGroundProps){
  if(p.boundary){if(!core.blocked(Math.floor(p.x),Math.floor(p.y)))throw Error('Boundary prop not on closed seam: '+p.id)}
  else if(core.blocked(Math.floor(p.x),Math.floor(p.y))||core.farm(Math.floor(p.x),Math.floor(p.y)))throw Error('Ground detail anchor overlaps solid or farm: '+p.id);
 }
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];if(scripts.length!==1)throw Error('Unexpected scripts');new Function(scripts[0][1]);return html;
}
const allowedAssetDispositions=new Set(['IMPLEMENT','REPLACE','VARIANT','EXISTING','DEFER','QUARANTINE']);
function classifyArt(rows){
 const byId=new Map(rows.map(r=>[r.id,r]));
 const existing=new Set(bindingSpecs.map(p=>p.id)),baseline=new Set(baselineNativeIds);
 const defer={
  'HOM-03':'Side wall fit and openings need architectural review','SHD-03':'Shed side wall needs matching facade and roof','SHD-05':'Door aperture fit needs measured placement','SHD-12':'Interior warehouse consumer not active',
  'FRM-08':'Trellis footprint and individual crop ownership need validation','FRM-10':'Separate nursery rack requires footprint','FRM-16':'Garden gate needs open/closed collision and approach','FRM-19':'Harvest pile must depend on inventory, not static abundance',
  'HOM-14':'Laundry rack needs solid footprint','HOM-16':'Gate needs collision and access','LST-02':'Coop door needs aperture and state','LST-05':'Egg display requires actual nest stock','LST-14':'Compost heap needs unique solid footprint','LST-15':'Shovel storage or held-item consumer not implemented',
  'WRG-15':'Shelf socket needed','WRG-16':'Counter fit and service access','WRG-19':'Awning clearance and occlusion',
  'INF-06':'One isolated dash cannot be duplicated into multiple owners','INF-07':'Curb segment alignment and unique instance files needed','INF-09':'Bridge railing alignment and passage clearance','INF-10':'Bridge foundation and elevation review','INF-11':'Ramp geometry and slope review','INF-12':'Drainage route and footprint unverified','INF-13':'Culvert connection unverified','INF-14':'Sign target and collision needed','INF-15':'Lamp footprint needed','INF-16':'Road barrier geometry and collision needed',
  'WAT-03':'Oriented riverbank seam fit unverified','WAT-04':'Rocky bank alignment and footprint','WAT-05':'Retaining wall alignment and footprint','WAT-06':'River stone placement and clearance','WAT-07':'Large rock needs solid footprint','WAT-13':'Story sluice is outside current standalone scope','WAT-18':'Pipe attachment and water route','WAT-20':'Cistern footprint and hydraulic relationship',
  'DEC-05':'Pot footprint and identity','DEC-06':'Planter footprint and identity','DEC-07':'Gentong footprint and identity','DEC-08':'Basket inventory/attachment','DEC-09':'Tray attachment','DEC-10':'Bench footprint and seat socket','DEC-11':'Lamp footprint','DEC-12':'Community board interaction','DEC-14':'Bamboo stack footprint'
 };
 return rows.map(r=>{
  let status,reason;
  if(batchMaterialIds.includes(r.id)){status='REPLACE';reason='Continuous surface or soil-state candidate; geometry unchanged'}
  else if(batchHomeIds.includes(r.id)){status='REPLACE';reason='Atomic home candidate group; facade fit pending visual QA'}
  else if(batchEffectIds.includes(r.id)){status=r.id==='WAT-11'?'VARIANT':'IMPLEMENT';reason='Individual visual-only effect/ambient owner; not new gameplay'}
  else if(batchGroundProps.some(p=>p.id===r.id)){status='IMPLEMENT';reason='Boundary or low ground-cover review placement'}
  else if(existing.has(r.id)){status=r.id.startsWith('WAT-14')?'VARIANT':'IMPLEMENT';reason='Existing production binding'}
  else if(baseline.has(r.id)){status='EXISTING';reason='Existing native-plan owner; exact master bytes and current runtime consumption remain unverified'}
  else {status='DEFER';reason=defer[r.id]||'Owner placement or functional dependency not yet verified'}
  return {id:r.id,owner:r.owner,status,reason};
 });
}
mkdirSync(source);
try{
 run('git',['init','-q']);run('git',['remote','add','origin','https://github.com/dianyanzen/YZ-Farm-Life.git']);
 for(const sha of [base,engineering,art]){
  run('git',['fetch','--depth=1','--no-tags','origin',sha]);
  assert.equal(git('rev-parse','FETCH_HEAD').toString().trim(),sha);
 }
 run('git',['checkout','--detach',engineering]);
 run(process.execPath,['tests/game-world-projection.mjs']);
 run(process.execPath,['tests/game-farm-projection.mjs']);
 run(process.execPath,['--test','scripts/migration/psl02-farm-projection.test.mjs']);
 const {farmRenderCells,resolveFarmTile}=await import('file://'+join(source,'src/lib/game/farm-projection.mjs'));
 const modelSource=readFileSync(join(source,'src/lib/game/model.ts'),'utf8'),cast=JSON.parse(readFileSync(join(source,'game-assets/catalog/cast.json'),'utf8')),rooms=JSON.parse(readFileSync(join(source,'src/lib/game/yanzen-room-layout.json'),'utf8'));
 const modelCode=compileLegacyModel(require('typescript'),modelSource,cast,rooms);
 const legacyModel=new Function(modelCode+';return legacyModel')();
 const mapped=farmRenderCells([],'hd').map(p=>({id:p.index+1,x:p.x,y:p.y,legacyX:p.canonicalX,legacyY:p.canonicalY}));
 assert.equal(mapped.length,48);for(const p of mapped)assert.deepEqual(resolveFarmTile('field','hd',p),{x:p.legacyX,y:p.legacyY});
 run('git',['checkout','--detach',base]);
 run(process.execPath,['scripts/deploy/build-psl02-hd-art-tester.mjs',release],source,{...process.env,YZ_QA_TOOLS:tools,CHROMIUM_PATH:chromiumPath});
 const old=JSON.parse(readFileSync(join(release,'lab/psl02-review/summary.json'),'utf8'));
 assert.equal(old.revision,base);assert.equal(old.status,'SCOPED_BROWSER_QA_PASS');
 const prefix='game-assets/candidates/environments/psl02/production-masters/';
 const manifest=JSON.parse(git('show',art+':'+prefix+'manifest.json').toString().replace(/^\uFEFF/,''));
 assert.equal(new Set(bindingSpecs.map(p=>p.id)).size,bindingSpecs.length);assert.equal(new Set(bindingSpecs.map(p=>p.owner)).size,bindingSpecs.length);
 assert.equal(manifest.assets.length,136);
 const rows=[],seen=new Set(),rejected=[],bindings=[],batchRows=[];
 const assetsDir=join(release,'lab/psl02-review/masters');mkdirSync(assetsDir);
 for(const x of manifest.assets){
  const p=x.candidateFile||x.sourceFile,digest=x.candidateSHA256||x.sourceSHA256;
  assert.match(x.assetId,/^[A-Z]+-\d+(?:-[A-Z]+)?$/);
  assert.match(p,/^(?:masters|derived)\/[A-Za-z0-9_-]+\.png$/);
  assert.match(digest,/^[a-f0-9]{64}$/i);
  assert.match(x.provenance,/ImageGen|Python|procedural|deterministic|CPU/i);
  assert.equal(x.status,'HD_MASTER_CANDIDATE_NOT_RUNTIME_APPROVED');assert.ok(!seen.has(p));seen.add(p);
  const bytes=git('show',art+':'+prefix+p);assert.equal(hash(bytes),digest.toLowerCase(),x.assetId+' source hash');
  const meta=await sharp(bytes).metadata();assert.equal(meta.format,'png');
  assert.ok(meta.width>0&&meta.height>0&&meta.width<=4096&&meta.height<=4096);
  const small=await sharp(bytes).resize({width:384,height:384,fit:'inside',withoutEnlargement:true}).png({compressionLevel:9}).toBuffer();
  const file=x.assetId.toLowerCase()+'.png';assert.ok(!existsSync(join(assetsDir,file)));
  writeFileSync(join(assetsDir,file),small);
  rows.push({id:x.assetId,name:String(x.name),owner:String(x.ownerId),file,sha256:hash(small),sourceSHA256:digest.toLowerCase(),sourceWidth:meta.width,sourceHeight:meta.height,review:'PENDING'});
  if(batchIds.includes(x.assetId)){
   const sm=await sharp(small).metadata(),material=batchMaterialIds.includes(x.assetId);
   if(!material)assert.equal(sm.hasAlpha,true,x.assetId+' requires alpha');
   batchRows.push({id:x.assetId,owner:x.ownerId,file,sha256:hash(small),bytes:small.length,width:sm.width,height:sm.height,material});
  }
  const spec=bindingSpecs.find(p=>p.id===x.assetId);
  if(spec){
   assert.equal(x.ownerId,spec.owner);assert.equal(meta.hasAlpha,true);
   const {data,info}=await sharp(small).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const bounds=[info.width,info.height,0,0];let transparent=false;
   for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const a=data[(y*info.width+x)*4+3];if(a===0)transparent=true;if(a>=16){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x+1);bounds[3]=Math.max(bounds[3],y+1)}}
   assert.ok(transparent&&bounds[2]>bounds[0]&&bounds[3]>bounds[1]);
   bindings.push({...spec,file,sha256:hash(small),bytes:small.length,width:info.width,height:info.height,bounds});
  }
 }
 assert.equal(bindings.length,bindingSpecs.length);assert.equal(new Set(bindings.map(b=>b.sha256)).size,bindings.length);
 const pair=bindings.filter(b=>b.state);assert.equal(pair.length,2);assert.equal(pair[0].width,pair[1].width);assert.equal(pair[0].height,pair[1].height);
 const playable=join(release,'lab/psl02/index.html');
 assert.equal(batchRows.length,batchIds.length);assert.equal(new Set(batchRows.map(p=>p.owner)).size,batchRows.length);
 const intake=classifyArt(rows);assert.equal(intake.length,136);assert.ok(intake.every(p=>allowedAssetDispositions.has(p.status)),'Asset intake uses only canonical dispositions');
 const counts=Object.fromEntries([...new Set(intake.map(p=>p.status))].map(k=>[k,intake.filter(p=>p.status===k).length]));
 console.log('FULL_ART_INTAKE '+JSON.stringify({counts,batch:batchRows.length}));
 const baseline=readFileSync(playable,'utf8'),integrated=transformBatch(transformStandalone(transformProductionBindings(baseline,bindings),modelCode,mapped),batchRows);
 const coreBlock=t=>t.slice(t.indexOf('const core='),t.indexOf('})();const manifest=')+4);
 assert.equal(coreBlock(integrated),coreBlock(baseline));
 const coreForTests=new Function(coreBlock(integrated)+';return core')();const standaloneAssertions=standaloneChecks(legacyModel,mapped,coreForTests);assert.ok(standaloneAssertions>=155);console.log('STANDALONE_LEGACY_MODEL_PASS '+standaloneAssertions);
 writeFileSync(playable,integrated);
 const cards=rows.map(r=>'<article><img loading="lazy" src="masters/'+esc(r.file)+'" alt="'+esc(r.name)+'"><h2>'+esc(r.id)+' · '+esc(r.name)+'</h2><p>'+esc(r.owner)+' · '+r.sourceWidth+' × '+r.sourceHeight+'</p><p>'+esc(intake.find(p=>p.id===r.id).status)+' · '+esc(intake.find(p=>p.id===r.id).reason)+'</p></article>').join('');
 const points=mapped.map(p=>'<div class="cell" style="grid-column:'+(p.x+1)+';grid-row:'+(p.y+1)+'" title="Legacy '+p.legacyX+','+p.legacyY+'">'+p.id+'</div>').join('');
 const html='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PSL-02 — Review aset terbaru</title><style>body{font:15px system-ui;margin:0;padding:16px;background:#233229;color:#f9efd7}main{max-width:1200px;margin:auto}a{color:#ffe4a4}p{line-height:1.5}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:10px}article{padding:9px;background:#354b3a;border-radius:10px;overflow-wrap:anywhere}img{width:100%;aspect-ratio:1;object-fit:contain;background:#6d945e;border-radius:6px}h2{font-size:14px;margin:8px 0}article p{font-size:12px;margin:4px 0}.map{display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(16,20px);max-width:440px;gap:2px}.cell{display:grid;place-items:center;background:#876849;color:white;border-radius:2px;font-size:11px}</style><main><h1>Review aset PSL-02</h1><p><a href="/lab/psl02/">Mainkan lab PSL-02</a> · <a href="/lab/psl02-review/">Bukti visual</a> · <a href="/lab/psl02-review/masters.json">Manifest QA</a></p><p>136 kandidat artwork terbaru. '+bindings.length+' file binding lama dan '+batchRows.length+' file batch baru terhubung ke lab; klasifikasi seluruh 136 kandidat tersedia di bawah; skala, penempatan dan persetujuan visual masih diperlukan. Penyangga keran bersifat dummy.</p><p>Artwork: '+art.slice(0,12)+' · Engineering: '+engineering.slice(0,12)+'</p><div class="cards">'+cards+'</div><h2>48 identitas petak legacy → HD</h2><p>Pemetaan dari modul runtime yang sama; ini bukan aktivasi navigasi atau save HD.</p><div class="map">'+points+'</div></main></html>';
 writeFileSync(join(release,'lab/psl02-review/masters.html'),html);
 const links='<p><a href="/lab/psl02-review/masters">Review 136 aset Codex terbaru</a></p><p><a href="/lab/psl02-review/production-faucet-desktop.png">Keran HD desktop</a> · <a href="/lab/psl02-review/production-east-desktop.png">Warung dan kandang HD desktop</a> · <a href="/lab/psl02-review/production-east-mobile.png">Warung HD mobile</a></p>';
 for(const p of ['index.html','lab/index.html','lab/psl02-review/index.html']){
  const path=join(release,p),s=readFileSync(path,'utf8');
  const next=s.includes('</main>')?s.replace('</main>',links+'</main>'):s.replace('</html>',links+'</html>');
  assert.notEqual(s,next);writeFileSync(path,next);
 }
 const reviewPath=join(release,'lab/psl02-review/index.html'),reviewSource=readFileSync(reviewPath,'utf8');
 const oldHeading='<h1>PSL-02 — HD Artwork Candidate</h1>';
 const oldSummary='<p>24 master asli + 10 aset hidup terbaru, ukuran dan posisi sementara. Hewan statis untuk tinjauan visual, bukan fitur baru. Persetujuan visual belum diberikan.</p>';
 const historicalHeading='<h1>PSL-02 — Bukti visual historis</h1>';
 const historicalSummary='<p>Capture di halaman ini berasal dari kandidat awal 24 master asli + 10 aset hidup, sebelum HUD bersih dan intake 136 aset. Gunakan <a href="/lab/psl02/">kandidat permainan terkini</a> dan <a href="/lab/psl02-review/masters">katalog 136 aset</a> untuk review saat ini. Capture ini bukan bukti visual untuk kandidat terkini.</p>';
 assert.equal(reviewSource.split(oldHeading).length,2);assert.equal(reviewSource.split(oldSummary).length,2);
 writeFileSync(reviewPath,reviewSource.replace(oldHeading,historicalHeading).replace(oldSummary,historicalSummary));
 const csp="default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self' blob: data:;connect-src 'self' blob: data:;object-src 'none';base-uri 'none';form-action 'none'";
 const server=createServer((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.method!=='GET'||!/^\/lab\/(?:psl02\/|psl02-review\/)[A-Za-z0-9_./-]*$/.test(p)||p.split('/').includes('..')){res.writeHead(404).end();return}
  const key=p.endsWith('/')?p+'index.html':p;
  if(!/\.(?:html|png|json)$/.test(key)){res.writeHead(404).end();return}
  const file=join(release,key.slice(1));try{const bytes=readFileSync(file);res.writeHead(200,{'Content-Type':key.endsWith('.png')?'image/png':key.endsWith('.json')?'application/json':'text/html; charset=utf-8','Content-Security-Policy':csp});res.end(bytes)}catch{res.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;const results=[];
 try{
  browser=await chromium.launch({headless:true,executablePath:chromiumPath,args:['--no-sandbox']});
  for(const [device,viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]]){
   const page=await browser.newPage({viewport,hasTouch:device==='mobile'});const errors=[],outbound=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){outbound.push(r.request().url());return r.abort()}return r.continue()});
   await page.goto(origin+'/lab/psl02-review/masters.html');
   assert.equal(await page.locator('article').count(),136);
   assert.equal(await page.locator('.cell').count(),48);
   const decoded=await page.evaluate(async()=>{const images=[...document.images];for(const i of images)i.loading='eager';await Promise.all(images.map(i=>i.decode()));return images.filter(i=>i.naturalWidth>0).length});
   assert.equal(decoded,136);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   await page.goto(origin+'/lab/psl02/');
   await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('V3_READY'),null,{timeout:120000});
   assert.deepEqual(await page.evaluate(()=>production.errors),[]);
   assert.deepEqual(await page.evaluate(()=>batch.errors),[]);
   assert.equal(await page.evaluate(()=>batch.loaded.size),batchRows.length);
   await page.waitForFunction(()=>['TER-01','TER-06','INF-01','INF-03','INF-08','WAT-02','HOM-01','HOM-02','HOM-04','VEG-07'].every(id=>batch.drawn.has(id)));
   assert.equal(await page.evaluate(()=>production.loaded.size),bindings.length);
   await page.waitForFunction(n=>production.drawn.size===n&&production.lastFaucet==='WAT-14-CLOSED',bindings.length-1);
   assert.equal(await page.evaluate(()=>core.selfTest()),69);
   assert.equal(await page.locator('#psl-map,#psl-hud,.psl-farm-card').count(),0);
   assert.equal(await page.locator('#hotbar #game-menu-button').count(),1);
   assert.equal(await page.evaluate(()=>{const c=document.getElementById('world').getBoundingClientRect(),a=document.getElementById('psl-status-strip').getBoundingClientRect(),b=document.getElementById('mobile-controls').getBoundingClientRect();return a.bottom<=c.top+1&&b.top>=c.bottom-1}),true);
   await page.locator('#game-menu-button').click();assert.equal(await page.locator('#game-menu').evaluate(e=>e.open),true);
   await page.locator('#resume-game').click();assert.equal(await page.locator('#game-menu').evaluate(e=>e.open),false);
   // Drive actual lab action dispatch against a canonical plot; no production account/save.
   await page.evaluate(()=>{s={...life.initial(),x:2,y:7,dir:'front'};pos={x:s.x,y:s.y};$("tool").value="hoe";syncTools();act(2,8,"farm");act(2,8,"farm");$("tool").value="water";syncTools();act(2,8,"farm")});
   assert.equal(await page.evaluate(()=>s.game.plots[0].x===3&&s.game.plots[0].y===8&&s.game.plots[0].watered&&s.seeds===11&&s.game.minutes===389),true);
   await page.waitForFunction(()=>batch.drawn.has('TER-08'));
   await page.screenshot({path:join(release,'lab/psl02-review/standalone-farm-'+device+'.png')});
   await page.evaluate(()=>{s=life.initial();pos={x:s.x,y:s.y};$("tool").value="hoe";syncTools();follow(true)});
   if(device==='mobile'){
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>{const c=$("world").getBoundingClientRect(),a=$("psl-status-strip").getBoundingClientRect(),b=$("mobile-controls").getBoundingClientRect();return a.bottom<=c.top+1&&b.top>=c.bottom-1&&c.height>100});
    await page.screenshot({path:join(release,'lab/psl02-review/standalone-landscape.png')});
    await page.setViewportSize(viewport);
   }
   // Actual existing target/approach/action path, not a forced state assignment.
   await page.evaluate(()=>{const o=core.D.objects.find(o=>o[0]==='faucet');target(o[2],o[3])});
   await page.waitForFunction(()=>s.irrigation&&production.lastFaucet==='WAT-14-OPEN',null,{timeout:30000});
   await page.waitForFunction(()=>batch.drawn.has('WAT-11'));
   await page.screenshot({path:join(release,'lab/psl02-review/production-faucet-'+device+'.png')});
   await page.evaluate(()=>{const o=core.D.objects.find(o=>o[0]==='faucet');target(o[2],o[3])});
   await page.waitForFunction(()=>!s.irrigation&&production.lastFaucet==='WAT-14-CLOSED');
   await page.evaluate(()=>{document.getElementById('production-art-toggle').checked=false;production.drawn.clear()});
   await page.waitForFunction(()=>production.lastFaucet===null);
   assert.equal(await page.evaluate(()=>production.drawn.size),0);
   await page.evaluate(()=>{document.getElementById('production-art-toggle').checked=true});
   await page.waitForFunction(n=>production.drawn.size===n,bindings.length-1);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   // All bound owners must be drawn, not just a count of arbitrary images.
   const visible=await page.evaluate(()=>[...production.drawn].sort());
   assert.deepEqual(visible,bindings.filter(p=>p.state!=='open').map(p=>p.id).sort());
   await page.evaluate(()=>{queue=core.route(s,[core.D.targets.warung]);autoRun=true});
   await page.waitForFunction(()=>s.x===core.D.targets.warung[0]&&s.y===core.D.targets.warung[1]&&pos.x===s.x&&pos.y===s.y,null,{timeout:30000});
   await page.screenshot({path:join(release,'lab/psl02-review/production-east-'+device+'.png')});
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   results.push({device,decoded,productionBindings:bindings.length,faucetToggle:'PASS',fallbackToggle:'PASS',eastRoute:'PASS',standaloneLegacy:'PASS',cleanHud:'PASS',batchLoaded:batchRows.length,batchDrawn:await page.evaluate(()=>batch.drawn.size),status:'PASS',externalRequests:0,pageErrors:0});
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],outbound=[];
  try{
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){outbound.push(u.href);return r.abort()}if(/\/masters\/(?:wat-14-open|hom-10)\.png$/.test(u.pathname))return r.fulfill({status:404,body:'missing fixture'});return r.continue()});
   await page.goto(origin+'/lab/psl02/');await page.waitForFunction(()=>document.getElementById('tester-ready').textContent.startsWith('V3_READY'),null,{timeout:120000});
   assert.equal(await page.evaluate(()=>production.loaded.size),bindings.length-2);
   assert.equal(await page.evaluate(()=>production.errors.length),2);
   assert.equal(await page.evaluate(()=>production.lastFaucet),null);
   await page.evaluate(()=>{const o=core.D.objects.find(o=>o[0]==='faucet');target(o[2],o[3])});
   await page.waitForFunction(()=>s.irrigation,null,{timeout:30000});
   assert.equal(await page.evaluate(()=>production.lastFaucet),null);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   results.push({device:'desktop-missing-assets-fixture',missing:2,gameplay:'PASS',baselineFaucet:'PASS',status:'PASS'});
  }finally{await page.close()}
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
 const report={status:'SCOPED_REVIEW_PASS',base,engineering,art,assets:rows.length,standaloneAssertions,results,rows,plotMapping:mapped,productionBindings:bindings,batchRows,intake,counts,visualApproval:'PENDING',runtimeAdmission:'NOT_GRANTED',officialRelease:'NOT_GRANTED'};
 writeFileSync(join(release,'lab/psl02-review/masters.json'),JSON.stringify(report,null,2));
 const out=join(tools,'dist');assert.ok(!existsSync(out));cpSync(release,out,{recursive:true});
 console.log('TESTER_REVIEW_BUILD_PASS '+JSON.stringify({base,engineering,art,assets:rows.length,standaloneAssertions,counts,batch:batchRows.length,results,visualApproval:'PENDING'}));
}finally{rmSync(root,{recursive:true,force:true})}
