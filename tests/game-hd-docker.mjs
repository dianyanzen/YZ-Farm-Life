// Local QA only. Use synthetic accounts and exercise the authenticated game.
import {chromium} from '@playwright/test';
import {browserPath} from './browser-path.mjs';
import {execFileSync} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const [port,sha,mode] = process.argv.slice(2);
assert.match(port,/^30\d\d$/);
assert.match(sha,/^[a-f0-9]{40}$/);
const name='yz-finish-'+port+'-'+sha.slice(0,8);
const [target]=JSON.parse(execFileSync('docker',['inspect',name],{encoding:'utf8'}));
assert.equal(target.Config.Labels['org.opencontainers.image.revision'],sha);
assert.equal(target.Config.Labels.QA_CANDIDATE,'true');
assert.deepEqual(target.NetworkSettings.Ports['3000/tcp'],[{HostIp:'127.0.0.1',HostPort:port}]);
assert.ok(target.Config.Env.some(v=>/^SUPABASE_URL_INTERNAL=http:\/\/host\.docker\.internal:\d+$/.test(v)));
const base='http://127.0.0.1:'+port;
const out=resolve('../qa/finish-'+sha.slice(0,8)+(mode==='room-light'||mode==='room-review'||mode==='room-before'?'-'+mode:mode==='hd-only'?'-hd-only':mode==='quest'?'-quest':mode==='isolation'?'-isolation':mode==='days'?'-days':mode==='activities'?'-activities':mode==='context'?'-context':mode==='gait'?'-gait':mode==='walk'?'-walk':mode==='motion'?'-motion':mode==='interiors'?'-interiors':mode==='field'?'-field':''));
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:await browserPath(),headless:true});
const context=await browser.newContext({viewport:{width:1366,height:900},hasTouch:true,reducedMotion:['motion','walk','gait','context','activities'].includes(mode)?'no-preference':'reduce'});
const page=await context.newPage();
const errors=[];
const report={sha,image:target.Image,errors,checks:[],screenshots:{}};
const check=label=>{report.checks.push(label);console.log(label)};
const shot=async label=>{
  const data=await page.screenshot({path:out+'/'+label+'.png'});
  report.screenshots[label]=createHash('sha256').update(data).digest('hex');
};
page.on('pageerror',e=>errors.push(e.name));
page.on('console',m=>{if(m.type()==='error')errors.push('console '+m.text().slice(0,65))});
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),new URL(r.url()).pathname.slice(0,65))});
await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
const ready=async(view=page)=>{
  await view.waitForFunction(()=>document.querySelector('iframe[title="Kebun Yanzen HD"]')?.dataset.runtimeReady==='true');
  const f=view.frames().find(f=>f.url().includes('/game/hd-psl02/index.html'));
  await f.waitForFunction(()=>!runtimePaused&&!world.hidden&&initialSyncResolved);
  return f;
};
const read=async()=>page.evaluate(async()=>{const r=await fetch('/api/game/save',{cache:'no-store'});if(!r.ok)throw Error('save GET '+r.status);return r.json()});
const fixture=async fields=>{
  const r=await page.evaluate(async fields=>{
    const {data,updatedAt}=await (await fetch('/api/game/save',{cache:'no-store'})).json();
    if(!data)throw Error('missing synthetic save');
    return (await fetch('/api/game/save',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:{...data,...fields},expectedUpdatedAt:updatedAt})})).status;
  },fields);
  assert.equal(r,200);
  await page.reload({waitUntil:'domcontentloaded'});
  return ready();
};
async function finishDialogue(page) {
  for (let n = 0; n < 16; n++) {
    const advance = page.locator('.yzg-dialog-copy button').first();
    if (!(await advance.count())) return;
    const label = (await advance.innerText()).trim();
    const pageLabel = await page.locator('.yzg-dialog-head .yzg-sr-only').innerText();
    await advance.click();
    if (label.includes('Tampilkan teks')) {
      await page.waitForFunction(() => {
        const text = document.querySelector('.yzg-dialog-copy button')?.textContent ?? '';
        return text.includes('Lanjut') || !text;
      }, null, {timeout:3000});
    } else {
      await page.waitForFunction(previous => {
        const current = document.querySelector('.yzg-dialog-head .yzg-sr-only')?.textContent ?? '';
        return current !== previous || !document.querySelector('.yzg-dialog-copy button');
      }, pageLabel, {timeout:3000});
    }
  }
  throw new Error('Dialogue did not reach its interaction options');
}
const action=page.locator('.yzg-context-button');
const roomScene=room=>page.locator('svg[data-hd-room="'+room+'"]');
const roomTile=async(room,x,y)=>{
  await page.locator('.yzg-context-button:enabled').waitFor();
  const point=await roomScene(room).evaluate(async(svg,[x,y])=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const {x:left,y:top}=new DOMPoint(x*20+10,y*20+10).matrixTransform(svg.getScreenCTM());
    return {left,top};
  },[x,y]);
  await page.touchscreen.tap(point.left,point.top);
};
const saved=async (fn, matches = () => true)=>{
  const put=page.waitForResponse(r=>r.url()===base+'/api/game/save'&&r.request().method()==='PUT'&&r.status()===200&&matches(r.request().postDataJSON().data),{timeout:15000});
  await fn();await put;
  return (await read()).data;
};
async function signup(view){
  const email='qa-'+randomUUID()+'@example.com',password=randomUUID()+'!Aa8';
  await view.goto(base+'/login',{waitUntil:'networkidle'});
  await view.getByRole('button',{name:'Daftar sekarang'}).click();
  await view.locator('#email').fill(email);
  await view.locator('#password').fill(password);
  await view.getByRole('button',{name:'Buat akun',exact:true}).click();
  await view.waitForURL('**/game',{timeout:30000,waitUntil:'domcontentloaded'});
  await ready(view);
  return {email,password};
}
async function isolation(first){
  const {createClient}=await import('@supabase/supabase-js');
  const env=target.Config.Env;
  const internal=env.find(v=>/^SUPABASE_URL_INTERNAL=http:\/\/host\.docker\.internal:\d+$/.test(v));
  const key=env.find(v=>v.startsWith('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_'))?.split('=')[1];
  assert.ok(key,'Local publishable key required');
  const origin='http://127.0.0.1:'+internal.split(':').at(-1);
  const client=()=>createClient(origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const second=await browser.newContext({serviceWorkers:'block'});
  const peer=await second.newPage();
  await peer.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  peer.on('pageerror',e=>errors.push(e.name));
  peer.on('console',m=>{if(m.type()==='error')errors.push('secondary browser error')});
  const accounts=[{view:page,credentials:first},{view:peer,credentials:await signup(peer)}];
  const endpoint=base+'/api/game/save';
  const get=async view=>{
    const response=await view.request.get(endpoint,{maxRedirects:0});
    assert.equal(response.status(),200);
    assert.match(response.headers()['cache-control'],/private.*no-store/);
    return response.json();
  };
  for(const [index,account] of accounts.entries()){
    const {view,credentials}=account;
    const db=client();
    const {data,error}=await db.auth.signInWithPassword(credentials);
    assert.ok(!error&&data.user,'Synthetic account login failed');
    account.db=db;
    account.id=data.user.id;
    const written=view.waitForResponse(r=>r.url()===endpoint&&r.request().method()==='PUT'&&r.status()===200);
    await view.getByRole('button',{name:/Simpan/}).first().click();
    await written;
    const {data:save,updatedAt}=await get(view);
    assert.ok(save&&updatedAt);
    account.coins=330+index;
    const put=await view.request.put(endpoint,{headers:{Origin:base},maxRedirects:0,
      data:{data:{...save,coins:account.coins},expectedUpdatedAt:updatedAt}});
    assert.equal(put.status(),200);
    const current=await get(view);
    assert.equal(current.data.coins,account.coins);
    account.revision=current.updatedAt;
  }
  assert.ok(accounts[0].id!==accounts[1].id);
  check('two isolated browser sessions saved distinct HD states');
  const ids=accounts.map(a=>a.id);
  for(const [index,{db,id,coins}] of accounts.entries()){
    const other=accounts[1-index];
    const table=()=>db.from('yz_game_saves');
    const visible=await table().select('user_id,data->>coins').in('user_id',ids);
    assert.ok(!visible.error&&visible.data.length===1&&visible.data[0].user_id===id);
    assert.equal(Number(visible.data[0].coins),coins);
    // Limit every direct database operation to these two disposable users.
    const update=await table().update({version:1}).eq('user_id',other.id).select('version');
    assert.ok(!update.error&&update.data.length===0,'Foreign update must affect zero rows');
    const insert=await table().insert({user_id:other.id,version:1,data:{}});
    assert.equal(insert.error?.code,'42501','Foreign insert must fail the RLS check');
  }
  check('Supabase RLS restricted reads, updates and inserts in both directions');
  for(const {view,coins,revision} of accounts){
    assert.equal((await get(view)).updatedAt,revision);
    // Reload schedules a legitimate autosave, so compare the original revision before it.
    await view.reload({waitUntil:'domcontentloaded'});
    await ready(view);
    const state=await get(view);
    assert.equal(state.data.coins,coins);
    assert.ok(Date.parse(state.updatedAt)>=Date.parse(revision));
    await view.getByText('Rp '+(coins*100).toLocaleString('id-ID'),{exact:false}).first().waitFor({timeout:5000});
  }
  await second.close();
  check('foreign writes left revisions unchanged and each HUD reloaded its own balance');
}
try{
  const anon=await context.request.get(base+'/api/game/save');
  assert.equal(anon.status(),401);
  const credentials=await signup(page);
  check('anonymous denied, signup and HD ready');
  if(mode==='room-light'){
    await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    for(const room of ['home','shed']){
      const home=room==='home';
      const hdPosition={x:home?3:11,y:5,dir:'up'};
      await fixture({location:'field',hdPosition,minutes:1140});
      await saved(()=>action.click(),d=>d.location===room);
      const svg=roomScene(room);
      await svg.waitFor();
      await page.waitForLoadState('networkidle');
      const opacity=key=>svg.locator('[data-room-key="'+key+'"]').getAttribute('opacity');
      assert.equal(await opacity(room+'LampLight'),'1');
      assert.equal(await opacity(room+'WindowLight'),'0');
      const tile=home?[14,8]:[16,9],object=home?'homeTable':'shedRake';
      await roomTile(room,...tile);
      await svg.locator('[data-room-player][data-x="'+tile[0]+'"][data-y="'+tile[1]+'"]').waitFor({timeout:5000});
      await svg.locator('[data-room-key="'+object+'"][opacity="0.44"]').waitFor({timeout:2500});
      if(home)assert.equal(await opacity('homeJournal'),'0.44');
      await shot(room+'-evening');
      await roomTile(room,12,12);
      await svg.locator('[data-room-player][data-x="12"][data-y="12"]').waitFor({timeout:5000});
      await svg.locator('[data-room-key="'+object+'"][opacity="1"]').waitFor({timeout:2500});
      await saved(()=>roomTile(room,12,13),d=>d.location==='field');
      await ready();
      check(room+' evening lighting, furniture occlusion and restoration');
    }
  }else if(mode==='room-review'||mode==='room-before'){
    // The previous build has its desk inspection at an empty tile on the back wall.
    // Keep the visual baseline separate, without claiming the new desk contract.
    const before=mode==='room-before';
    const {buildSync}=await import('esbuild');
    const model={exports:{}};
    new Function('module',buildSync({stdin:{resolveDir:process.cwd(),contents:
      "export {movePlayer,getActionContext} from './src/lib/game/model'; export {planTapRoute} from './src/lib/game/tap-navigation'"},
      bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text)(model);
    const {planTapRoute,movePlayer,getActionContext}=model.exports;
    await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    report.rooms=[];
    for(const room of ['home','shed']){
      const home=room==='home', hdPosition={x:home?3:11,y:5,dir:'up'};
      await page.setViewportSize({width:1366,height:900});
      await fixture({hdPosition,location:'field',minutes:480});
      const entered=await saved(()=>action.filter({hasText:home?'Masuk rumah':'Masuk gudang'}).click(),s=>s.location===room);
      assert.deepEqual(entered.hdPosition,hdPosition);
      const svg=roomScene(room), player=svg.locator('[data-room-player]');
      await player.waitFor();
      await page.waitForLoadState('networkidle');
      const coords=()=>player.evaluate(p=>[+p.dataset.x,+p.dataset.y]);
      assert.deepEqual(await coords(),[12,12]);
      const settle=async()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      for(const [device,width,height] of [['desktop',1366,900],['portrait',390,844],['landscape',844,390]]){
        await page.setViewportSize({width,height});
        await settle();
        const geometry=await svg.evaluate(svg=>{
          const scene=svg.getBoundingClientRect(), m=svg.getScreenCTM();
          const p=svg.querySelector('[data-room-player]');
          const keys=[...svg.querySelectorAll('[data-room-key]')].map(n=>n.dataset.roomKey);
          const before=key=>!!(svg.querySelector('[data-room-key="'+key+'"]').compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING);
          const room=svg.dataset.hdRoom;
          const fit=[[160,120],[340,280]].every(([x,y])=>{
            const pt=new DOMPoint(x,y).matrixTransform(m);
            return pt.x>=scene.left-1&&pt.x<=scene.right+1&&pt.y>=scene.top-1&&pt.y<=scene.bottom+1;
          });
          return {width:Math.round(scene.width),height:Math.round(scene.height),scale:+m.a.toFixed(3),
            fit,keys,depth:before(room+'Floor')&&before(room==='home'?'homeBed':'shedRack')&&!before(room+'FrontWall')};
        });
        await shot(room+'-'+device);
        report.rooms.push({room,device,...geometry});
        assert.ok(geometry.fit&&geometry.depth&&geometry.scale>0,room+' '+device+' camera and depth');
        assert.equal(new Set(geometry.keys).size,geometry.keys.length);
        assert.equal(await page.locator('.yzg-phaser-host,main canvas').count(),0);
      }
      if(!before){
        const items=await svg.evaluate(root=>[...root.querySelectorAll('image[data-room-key]')].map(el=>{
          const {x,y,width,height}=el.getBBox();
          return {key:el.dataset.roomKey,source:el.getAttribute('href'),canvas:[x,y,width,height],
            rotation:el.getAttribute('transform')||'none',opacity:Number(el.getAttribute('opacity'))};
        }));
        const {readFileSync}=await import('node:fs');
        const layout=JSON.parse(readFileSync('src/lib/game/yanzen-room-layout.json','utf8'))[room];
        const byKey=new Map(layout.map(o=>[o.key,o]));
        assert.equal(items.length,layout.length+2);
        assert.equal(new Set(items.map(i=>i.source)).size,items.length);
        for(const {key} of layout)assert.ok(items.some(i=>i.key===key),key);
        report.furnishings??={};
        report.furnishings[room]=items.map(i=>{
          const b=byKey.get(i.key);
          return {...i,placement:b&&[b.x,b.y,b.width,b.height],anchor:b&&[b.x+b.width/2,b.y+b.height],
            depth:b?.depth,footprint:b?.tiles??[]};
        });
      }
      check(room+' camera fit and floor, furniture, actor, foreground order on three viewports');
      await page.getByRole('button',{name:'Atas',exact:true}).tap();
      await player.locator('xpath=self::*[@data-y="11"]').waitFor({timeout:2000});
      await page.setViewportSize({width:390,height:844});
      await page.getByRole('button',{name:'Bawah',exact:true}).tap();
      await player.locator('xpath=self::*[@data-y="12"]').waitFor({timeout:2000});
      await page.setViewportSize({width:1366,height:900});
      await settle();
      let state=entered;
      const move=async dir=>{
        state=movePlayer(state,dir);
        await page.keyboard.press('Arrow'+dir[0].toUpperCase()+dir.slice(1));
        await page.waitForTimeout(245);
        assert.deepEqual(await coords(),[state.player.x,state.player.y],room+' '+dir);
      };
      const face=async (x,y,dir,kind)=>{
        const path=planTapRoute(state,x,y);
        assert.ok(path,room+' access '+x+','+y);
        for(const step of path.steps)await move(step);
        assert.deepEqual(await coords(),[x,y]);
        await move(dir);
        assert.deepEqual(await coords(),[x,y],room+' collision at '+x+','+y);
        const expected=getActionContext(state);
        assert.equal(expected.kind,kind);
        await action.filter({hasText:expected.label}).waitFor({timeout:3000});
        return expected;
      };
      await face(9,8,'up',home?'sleep':'storage');
      await shot(room+'-access');
      await page.keyboard.press('e');
      if(home){
        await page.getByRole('button',{name:'Belum tidur',exact:true}).click();
        const inspect=async (x,y)=>{
          const expected=await face(x,y,'right','inspect');
          await action.click();
          await page.locator('.yzg-toast').filter({hasText:expected.text}).waitFor({timeout:3000});
        };
        await inspect(14,7);
        if(!before){
          await inspect(13,9);
          await page.setViewportSize({width:390,height:844});
          for(const [x,y,name] of [[15,7,'lemari'],[14,9,'meja']]){
            await roomTile('home',x,y);
            await action.filter({hasText:'Periksa '+name}).waitFor({timeout:5000});
            await page.locator('.yzg-toast').filter({hasText:name==='lemari'?/Pakaian kebunmu/:/Meja kerja/}).waitFor({timeout:5000});
          }
          check('portrait touch routes select the actual cabinet and desk');
        }
      }else{
        await page.getByRole('dialog',{name:'Gudang peralatan'}).getByRole('button',{name:'Tutup'}).click();
      }
      check(room+' mobile D-pad, keyboard approach, collision and contextual interaction');
      await page.setViewportSize({width:844,height:390});
      const returned=await saved(()=>roomTile(room,12,13),d=>d.location==='field');
      assert.deepEqual(returned.hdPosition,hdPosition);
      await ready();
      check(room+' landscape tap to exit, HD farm restoration');
    }
  }else if(mode==='hd-only'){
    const initial=await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const onlyHD=async()=>{
      assert.equal(await page.locator('.yzg-phaser-host,main canvas').count(),0);
      assert.equal(await page.getByRole('button',{name:/Peta Klasik|^Peta HD$/i}).count(),0);
      assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>
        /characters\/(stage1|yanzen-gaits|yanzen-turns)\.png/.test(e.name))),false);
    };
    await onlyHD();
    for(const path of ['/game/canvas','/game/phaser']){
      const r=await page.request.get(base+path,{maxRedirects:0});
      assert.ok([307,308].includes(r.status()));
      assert.equal(new URL(r.headers().location,base).pathname,'/game');
    }
    check('HD only, retired entry points redirect and no classic textures');
    const manifest=base+'/game/hd-psl02/assets/frames/manifest.json';
    await page.route(manifest,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
    await page.setViewportSize({width:708,height:600});
    await page.reload({waitUntil:'domcontentloaded'});
    const retry=page.getByRole('button',{name:'Coba lagi',exact:true});
    await retry.waitFor();
    await onlyHD();
    assert.equal(await page.locator('iframe').count(),0);
    await shot('recovery');
    await page.unroute(manifest);
    await retry.click();
    const f=await ready();
    await f.waitForFunction(()=>imgs.size===80);
    await onlyHD();
    const after=(await read()).data;
    for(const key of ['day','minutes','coins','plots','bonds'])assert.deepEqual(after[key],initial[key]);
    await shot('restored-hd');
    check('corrupt manifest shows retry only, 80 HD frames recovered and save retained');
  }else if(mode==='isolation'){
    await isolation(credentials);
  }else if(mode==='quest'){
    const initial=await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const quest=page.getByRole('button',{name:/Dua toples di warung/i});
    const talk=async(x,y,extra={})=>{
      const f=await fixture({hdPosition:{x,y,dir:'up'},minutes:420,...extra});
      await f.waitForFunction(()=>motionFrames.size===158);
      await action.filter({hasText:/Bicara/}).click({timeout:5000});
      await page.locator('.yzg-dialog-copy').waitFor();
      await finishDialogue(page);
    };
    const advance=async phase=>saved(()=>quest.click({timeout:5000}),d=>d.personalQuests?.C08?.phase===phase);
    await talk(33,7,{harvested:6,story:{...initial.story,orderAccepted:true,orderDone:false}});
    const first=await advance(1);
    assert.equal(first.harvested,2);
    assert.equal(first.story.orderDone,true);
    assert.equal(first.coins,initial.coins+160);
    check('main order consumed four cucumbers once and paid 160 before personal quest');
    await talk(34,13);
    await advance(2);
    check('Widi advances Inggit quest');
    await talk(33,7);
    const delivery=await advance(3);
    assert.equal(delivery.harvested,0);
    assert.equal(delivery.coins,first.coins);
    assert.equal(delivery.story.orderAccepted,true);
    check('personal quest consumed only the remaining two cucumbers');
    await talk(33,7,{day:2});
    const reward=await advance(4);
    assert.equal(reward.coins,delivery.coins+110);
    assert.equal(reward.bonds.C08.points,delivery.bonds.C08.points+45);
    await page.reload({waitUntil:'domcontentloaded'});
    await ready();
    await action.filter({hasText:/Bicara/}).click();
    await page.locator('.yzg-dialog-copy').waitFor();
    await finishDialogue(page);
    assert.equal(await quest.count(),0);
    const final=(await read()).data;
    assert.equal(final.personalQuests.C08.phase,4);
    assert.equal(final.coins,reward.coins);
    assert.equal(final.bonds.C08.points,reward.bonds.C08.points);
    check('next-day fixture reward persisted and cannot be repeated');
  }else if(mode==='activities'){
    const initial=await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const scene=async(x,y,dir,extra={})=>{
      const f=await fixture({hdPosition:{x,y,dir},minutes:420,equippedTool:'hoe',...extra});
      await f.waitForFunction(()=>motionFrames.size===158);
      await f.evaluate(()=>{
        const ids=new Map([...motionFrames].map(([id,row])=>[row.image,id]));
        window.rendered=new Set();
        const draw=ctx.drawImage;
        ctx.drawImage=function(image,...args){
          const id=ids.get(image);
          if(id)rendered.add(id);
          return draw.call(this,image,...args);
        };
      });
      return async (prefix,min=2)=>{
        await f.waitForFunction(({prefix,min})=>[...rendered].filter(k=>k.startsWith(prefix)).length>=min,
          {prefix,min},{timeout:4000});
        check('drawn '+prefix);
      };
    };
    const crop=await scene(2,7,'down',{seeds:12,plots:[]});
    await saved(()=>action.click(),d=>d.plots[0]?.stage===-1);
    await crop('hoe-down-');
    await saved(()=>action.click(),d=>d.seeds===11);
    await crop('seed-down-');
    await saved(()=>page.getByRole('button',{name:'Pilih Gembor Penyiram',exact:true}).click(),d=>d.equippedTool==='water');
    await saved(()=>action.click(),d=>d.plots[0].watered);
    await crop('water-down-');
    const tap=await scene(10,12,'right',{irrigationOpen:false,plots:[{x:3,y:8,stage:0,watered:false}]});
    await saved(()=>action.click(),d=>d.irrigationOpen&&d.plots[0].watered);
    await tap('faucet-right-');
    const reap=await scene(2,7,'down',{plots:[{x:3,y:8,stage:3,watered:true}]});
    await saved(()=>action.click(),d=>d.harvested===initial.harvested+1);
    await reap('harvest-down-');
    const rod=await scene(19,10,'right',{equippedTool:'fishing_rod',carriedTools:['hoe','water','fishing_rod'],
      storedTools:['axe','sickle','pickaxe'],fishing:{...initial.fishing,bait:2}});
    await saved(()=>action.click(),d=>d.fishing.bait===1);
    await rod('fish-right-');
    await saved(()=>page.getByRole('button',{name:'Angkat joran'}).click(),d=>d.fishing.stats.cancelled===1);
  }else if(mode==='context'){
    const initial=await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const scene=async(x,y,dir,extra={})=>{
      const f=await fixture({hdPosition:{x,y,dir},minutes:420,equippedTool:'hoe',...extra});
      await f.waitForFunction(()=>motionFrames.size===158);
      return f;
    };
    const prompt=async(label,verb)=>{
      await action.filter({hasText:label}).waitFor({timeout:4500});
      assert.equal(await page.locator('.yzg-action small').textContent(),verb);
    };
    const field=await scene(2,7,'down',{plots:[]});
    await prompt('Cangkul tanah','CANGKUL');
    await saved(()=>action.click(),d=>d.plots.length===1);
    await prompt('Tanam benih','TANAM');
    await page.keyboard.down('Shift');
    try{await field.waitForFunction(()=>shift,null,{timeout:3000})}finally{await page.keyboard.up('Shift')}
    await field.waitForFunction(()=>!shift);
    check('hoe to plant hint and desktop Shift down/up');
    const nest=await scene(37,15,'up',{poultry:{feed:1,eggs:0,nest:2,fedDay:0}});
    await prompt('Periksa telur','AMBIL');
    await nest.evaluate(()=>{
      window.taken=new Set();
      const watch=()=>{if(currentPose.startsWith('take-'))taken.add(currentPose);requestAnimationFrame(watch)};
      watch();
    });
    await saved(()=>action.click(),d=>d.poultry.eggs===2&&d.poultry.nest===0);
    await nest.waitForFunction(()=>taken.size>=2,null,{timeout:4000});
    check('collect two eggs and play take animation');
    await scene(31,7,'right');
    await prompt(/Bicara dengan .*Nani/i,'BICARA');
    await action.click();
    await page.locator('.yzg-dialog-copy').waitFor();
    await finishDialogue(page);
    const before=initial.bonds.C01.points;
    await saved(()=>page.getByRole('button',{name:/mendengar ceritamu/i}).click(),d=>d.bonds.C01.points===before+12);
    await page.reload({waitUntil:'domcontentloaded'});
    await ready();
    assert.equal((await read()).data.bonds.C01.points,before+12);
    check('Nani conversation and bond persisted through reload');
    await page.setViewportSize({width:390,height:844});
    await scene(33,7,'right',{minutes:887});
    await prompt(/Bicara dengan .*Inggit/i,'BICARA');
    await shot('mobile-hint');
    await page.locator('.yzg-action').tap();
    await page.locator('.yzg-dialog-copy').waitFor();
    check('mobile contextual action opens Inggit dialogue');
  }else if(mode==='gait'){
    await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const f=await fixture({hdPosition:{x:3,y:8,dir:'right'},minutes:420,plots:[]});
    await f.waitForFunction(()=>imgs.size===80&&!lowMotion.matches);
    // Observe the actual individual images passed to the game canvas, including their full source.
    await f.evaluate(()=>{
      const names=new Map([...imgs].map(([name,image])=>[image,name]));
      const original=ctx.drawImage;
      window.gaitDraws=new Set();
      ctx.drawImage=function(image,...args){
        const result=original.call(this,image,...args);
        if(names.has(image))gaitDraws.add(args.length===4?names.get(image):'unexpected source rectangle');
        return result;
      };
    });
    report.gait={};
    for(const gait of ['walking','running']){
      if(gait==='running'){
        await page.setViewportSize({width:390,height:844});
        await page.locator('.yzg-run').tap();
        await f.waitForFunction(()=>shift);
      }
      for(const [key,dir,axis,sign,end] of [['d','right','x',1,8],['s','front','y',1,13],['a','left','x',-1,3],['w','back','y',-1,8]]){
        await f.evaluate(()=>gaitDraws.clear());
        await page.keyboard.down(key);
        try{
          await f.waitForFunction(({axis,sign,end})=>sign*(pos[axis]-end)>=0,{axis,sign,end},{timeout:5000});
        }finally{await page.keyboard.up(key)}
        await f.waitForFunction(()=>clip==='idle_9');
        const frames=await f.evaluate(()=>[...gaitDraws].filter(name=>!name.startsWith('A01-idle_9-')));
        report.gait[gait+'-'+dir]=frames;
        assert.equal(frames.length,8,'Expected all eight individual frames for '+gait+' '+dir);
        for(const name of frames)assert.match(name,new RegExp('^A01-'+gait+'-'+dir+'-0[0-7][.]png$'));
        check(gait+' '+dir+' rendered '+frames.length+' distinct frames before idle');
      }
      await shot(gait+'-rest');
    }
  }else if(mode==='walk'){
    await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const f=await fixture({hdPosition:{x:33,y:7,dir:'right'},minutes:887,walkingSteps:3});
    await f.waitForFunction(()=>residentAt(34,7)?.id==='C08');
    await f.evaluate(()=>{
      window.framesSeen=new Set();
      const watch=()=>{
        const actor=walkers.find(w=>w.id==='C08');
        if(actor?.step)framesSeen.add(actor.frame);
        requestAnimationFrame(watch);
      };
      watch();
    });
    await page.keyboard.down('s');
    try{await f.waitForFunction(()=>pos.y>=8,null,{timeout:4000})}finally{await page.keyboard.up('s')}
    await f.waitForFunction(()=>residentAt(35,7)?.id==='C08',null,{timeout:8000});
    assert.deepEqual(await f.evaluate(()=>[...framesSeen].sort()),[0,2]);
    await shot('after-step');
    check('14:47 to 14:48 C08 traverses both movement frames and stops at new schedule tile');
    const blocked=await fixture({hdPosition:{x:34,y:7,dir:'down'},minutes:887,walkingSteps:0});
    await blocked.waitForFunction(()=>walkers.some(w=>w.id==='C08'&&w.retry>0));
    await blocked.evaluate(()=>{
      window.closestApproach=Infinity;
      const measure=()=>{
        const actor=walkers.find(w=>w.id==='C08');
        if(actor)window.closestApproach=Math.min(window.closestApproach,
          Math.hypot((actor.px??actor.x)-pos.x,(actor.py??actor.y)-pos.y));
        requestAnimationFrame(measure);
      };
      measure();
    });
    const key=await blocked.evaluate(()=>{
      const actor=walkers.find(w=>w.id==='C08');
      if(actor.x===34&&actor.y===7)throw Error('Spawn overlap');
      return actor.y===8?'d':'s';
    });
    await page.keyboard.down(key);
    try{
      await blocked.waitForFunction(()=>Math.hypot(pos.x-34,pos.y-7)>=1,null,{timeout:3500});
    }finally{await page.keyboard.up(key)}
    await blocked.waitForFunction(()=>residentAt(34,7)?.id==='C08',null,{timeout:5000});
    assert.ok(await blocked.evaluate(()=>Number.isFinite(closestApproach)&&closestApproach>=.5));
    check('occupied C08 spawn respects player and retries after the player leaves');
  }else if(mode==='motion'){
    const {rows}=await import('./game-hd-schedules.mjs');
    await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const scene=async(x,y,dir,minutes=420)=>{
      const f=await fixture({hdPosition:{x,y,dir},minutes,coins:280,equippedTool:'hoe'});
      await f.waitForFunction(()=>motionFrames.size===158);
      await f.evaluate(()=>{
        window.poses=new Set();
        const watch=()=>{if(currentPose)poses.add(currentPose);requestAnimationFrame(watch)};
        watch();
      });
      return f;
    };
    const farm=await scene(2,7,'down');
    assert.deepEqual(await farm.evaluate(rows=>{
      const last={},bad=new Set();
      for(const {projected} of rows)for(const n of projected){
        const prev=last[n.id];
        if(core.blocked(n.x,n.y)||!staticGroundAt(...feet(n.x,n.y))||
          (prev&&(prev.x!==n.x||prev.y!==n.y)&&!core.route(prev,[[n.x,n.y]],(x,y,a,b)=>!projected.some(o=>o.id!==n.id&&o.x===a&&o.y===b)&&staticSegment(feet(x,y),feet(a,b)))))bad.add([n.id,n.x,n.y].join());
        last[n.id]=n;
      }
      return [...bad];
    },rows),[]);
    check('158 decoded frames and traversable schedule transitions');
    await saved(()=>action.click(),d=>d.plots.length===1);
    await farm.waitForFunction(()=>[...poses].filter(k=>k.startsWith('hoe-')).length>=2);
    check('A01 hoe sequence and saved plot');
    await page.keyboard.down('d');
    try{await farm.waitForFunction(()=>pos.x>=3&&phase>0)}finally{await page.keyboard.up('d')}
    check('A01 gait advances with displacement');
    const stall=await scene(33,7,'up');
    assert.equal(await stall.evaluate(()=>s.warungStaffed&&!!inggitSprite&&walkers.length===3),true);
    await shot('staffed');
    await action.click();
    await page.locator('.yzg-dialog-copy').waitFor();
    await finishDialogue(page);
    await page.locator('.yzg-market summary').click();
    await saved(()=>page.getByRole('button',{name:/Bala-bala/}).first().click(),d=>d.coins===265);
    await stall.waitForFunction(()=>poses.size>=2);
    check('Inggit dialogue, single purchase and consumption animation');
    await page.setViewportSize({width:390,height:844});
    const walk=await scene(33,7,'right',887);
    await walk.waitForFunction(()=>!s.warungStaffed&&residentAt(34,7)?.id==='C08');
    await shot('cleanup-mobile');
    await action.tap();
    await page.locator('.yzg-dialog-copy').waitFor();
    await finishDialogue(page);
    assert.equal(await page.locator('.yzg-market').count(),0);
    check('mobile C08 interaction after counter closes');
  }else if(mode==='field'){
    const initial=await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const river=await fixture({hdPosition:{x:19,y:10,dir:'right'},minutes:420,equippedTool:'fishing_rod',
      carriedTools:['hoe','water','fishing_rod'],storedTools:['axe','sickle','pickaxe'],fishing:{...initial.fishing,bait:8}});
    let fish;
    for(let n=1;n<=8;n++){
      await river.waitForFunction(()=>!runtimePaused&&canCastHere());
      await saved(()=>action.click(),d=>d.fishing.stats.casts===n);
      await river.waitForFunction(()=>fishingView?.phase==='bite'||!runtimePaused,null,{timeout:14000});
      if(await river.evaluate(()=>fishingView?.phase==='bite'))await action.click();
      await river.waitForFunction(()=>!runtimePaused);
      await page.waitForFunction(async count=>{
        const {data:{fishing:f}}=await (await fetch('/api/game/save',{cache:'no-store'})).json();
        return f.caught+f.stats.noBite+f.stats.missed+f.stats.escaped===count;
      },n,{polling:600,timeout:8000});
      fish=(await read()).data.fishing;
      assert.equal(fish.bait,8-n);
      if(fish.caught===1)break;
    }
    assert.equal(fish.caught,1,'No landed fish in eight unmodified casts');
    assert.equal(fish.fish.lele+fish.fish.nila,1);
    check('natural catch saved after '+fish.stats.casts+' attempt(s)');
    const farm=await fixture({hdPosition:{x:2,y:7,dir:'down'},equippedTool:'hoe',plots:[]});
    const canvas=farm.locator('#world');
    for(let y=8;y<=13;y++){
      for(let i=0;i<8;i++){
        const x=y%2?9-i:2+i;
        const position=await farm.evaluate(({x,y})=>{
          const r=world.getBoundingClientRect();
          return {x:((x+.5)*TILE-camera.x)*r.width/camera.w,y:((y+.5)*TILE-camera.y)*r.height/camera.h};
        },{x,y});
        const data=await saved(()=>canvas.click({position}),d=>d.plots.some(p=>p.x===x+1&&p.y===y&&p.stage===-1));
        assert.equal(data.plots.length,(y-8)*8+i+1);
        await farm.waitForFunction(k=>s.plots[k]?.stage===-1,x+','+y);
      }
      check('eight projected HD hoe targets in row '+y);
    }
    await page.reload({waitUntil:'domcontentloaded'});
    const restored=await ready();
    await restored.waitForFunction(()=>Object.keys(s.plots).length===48);
    assert.equal((await read()).data.fishing.caught,1);
    await shot('plots');check('48 plots and catch reloaded');
  }else if(mode==='days'){
    await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    const hdPosition={x:3,y:5,dir:'up'};
    await fixture({hdPosition,day:4,minutes:480,plots:[{x:3,y:8,stage:0,watered:true}],
      poultry:{feed:0,eggs:0,nest:0,fedDay:4},irrigationOpen:false});
    for(const day of [5,6]){
      await saved(()=>action.filter({hasText:'Masuk rumah'}).click(),d=>d.location==='home');
      await roomTile('home',9,7);
      const morning=await saved(()=>page.getByRole('button',{name:'Tidur sampai pagi',exact:true}).click(),d=>d.day===day);
      assert.equal(morning.minutes,380);
      assert.equal(morning.stats.nights,day-4);
      assert.equal(morning.poultry.nest,1);
      assert.equal(morning.plots[0].stage,day-4);
      assert.equal(morning.plots[0].watered,day===5);
      await page.locator('.yzg-sleep-scene').waitFor({state:'hidden'});
      assert.equal(morning.location,'home');
      await saved(()=>roomTile('home',12,13),d=>d.location==='field');
      const frame=await ready();
      await frame.waitForFunction(day=>s.day===day&&s.plots['2,8']?.wet===(day===5)&&s.plots['2,8'].stage===day-4,day);
      await page.getByText(day===5?/Hari 5.*hujan/:/Hari 6.*cerah/).first().waitFor({timeout:5000});
      check('morning '+day+', growth, weather, one egg and HD return');
    }
    await page.reload({waitUntil:'domcontentloaded'});
    await ready();
    const state=(await read()).data;
    assert.deepEqual(state.hdPosition,hdPosition);
    assert.equal(state.day,6);
    assert.equal(state.poultry.nest,1);
    assert.equal(state.plots[0].stage,2);
    check('continuous two-night save survives reload');
  }else if(mode==='interiors'){
    await ready();
    const original=await saved(()=>page.getByRole('button',{name:/Simpan/}).first().click());
    for(const room of ['shed','home']){
      const hdPosition={x:room==='shed'?11:3,y:5,dir:'up'};
      await fixture({location:'field',hdPosition,day:1,minutes:480,stats:{...original.stats,xp:50},
        plots:[{x:3,y:8,stage:0,watered:true}],irrigationOpen:false});
      const entered=await saved(()=>action.filter({hasText:room==='shed'?'Masuk gudang':'Masuk rumah'}).click(),d=>d.location===room);
      assert.deepEqual(entered.hdPosition,hdPosition);
      await roomScene(room).waitFor();
      await page.reload({waitUntil:'domcontentloaded'});
      await roomScene(room).waitFor();
      assert.equal(await page.locator('.yzg-hd-world-frame').count(),0);
      if(room==='home')await page.setViewportSize({width:390,height:844});
      await shot('inside-'+room);
      if(room==='shed'){
        for(const key of ['ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowLeft','ArrowLeft','ArrowLeft','ArrowUp']){
          await page.keyboard.press(key);
          await page.waitForTimeout(255);
        }
        await action.filter({hasText:'Buka gudang peralatan'}).click();
      }else await roomTile(room,9,7);
      if(room==='shed'){
        const dialog=page.getByRole('dialog',{name:'Gudang peralatan'});
        const transfer=(tool,name)=>dialog.locator('.yzg-storage-item').filter({hasText:tool}).getByRole('button',{name});
        const rod=await saved(()=>transfer('Joran Pancing','Ambil').click(),d=>d.carriedTools.includes('fishing_rod'));
        assert.ok(rod.carriedTools.includes('fishing_rod'));
        assert.ok(await transfer('Kapak','Ambil').isDisabled());
        const upgrade=await saved(()=>dialog.getByRole('button',{name:'Upgrade',exact:true}).click(),d=>d.bagTier===2);
        assert.equal(upgrade.bagTier,2);assert.equal(upgrade.coins,160);
        const store=await saved(()=>transfer('Cangkul','Simpan').click(),d=>d.storedTools.includes('hoe'));
        assert.ok(store.storedTools.includes('hoe')&&!store.carriedTools.includes('hoe'));
        await shot('warehouse');
        await dialog.getByRole('button',{name:'Tutup'}).click();
        check('HD shed entry, rod retrieval, capacity, upgrade and storage');
      } else {
        const morning=await saved(()=>page.getByRole('button',{name:'Tidur sampai pagi',exact:true}).click(), state=>state.day===2);
        assert.equal(morning.day,2);assert.equal(morning.minutes,380);
        assert.equal(morning.plots[0].stage,1);assert.equal(morning.stats.nights,1);
        await page.locator('.yzg-sleep-scene').waitFor({state:'hidden'});
        await shot('bedside');
        check('HD home entry, sleep and crop growth');
      }
      assert.equal(await page.locator('.yzg-phaser-host,main canvas').count(),0);
      if(room==='home')await page.setViewportSize({width:844,height:390});
      await saved(()=>roomTile(room,12,13),d=>d.location==='field');
      await ready();
      const restored=(await read()).data;
      assert.equal(restored.location,'field');assert.deepEqual(restored.hdPosition,hdPosition);
      assert.equal(restored.bagTier,2);assert.equal(restored.coins,160);
      if(room==='shed')await saved(()=>page.getByRole('button',{name:'Pilih Joran Pancing',exact:true}).click());
    }
    await page.reload({waitUntil:'domcontentloaded'});
    const frame=await ready();
    await frame.waitForFunction(()=>s.day===2&&s.plots['2,8']?.stage===1&&rodSelected);
    await shot('morning');check('morning reload, equipped rod and HD projection');
  }else{
    for(const [label,width,height] of [['desktop',1366,900],['portrait',390,844],['landscape',844,390]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(750);
      await shot(label);
      const bounds=await page.locator('iframe[title="Kebun Yanzen HD"]').boundingBox();
      assert.ok(bounds&&bounds.height>140&&bounds.y>=0&&bounds.y+bounds.height<=height+1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.locator('.yzg-phone-trigger').tap();
      await page.getByRole('button',{name:/Panduan/}).tap();
      await page.getByText('Catatan kebun saat ini',{exact:true}).waitFor();
      await shot(label+'-phone');
      await page.keyboard.press('Escape');
      if(await page.locator('.yzg-phone-content').isVisible())await page.keyboard.press('Escape');
      check(label+' HD and Phone');
    }
    await page.setViewportSize({width:1366,height:900});
    const moved=await saved(async()=>{await page.keyboard.down('ArrowDown');await page.waitForTimeout(350);await page.keyboard.up('ArrowDown');await page.getByRole('button',{name:/Simpan/}).first().click()});
    assert.ok(moved.hdPosition);
    await page.reload({waitUntil:'domcontentloaded'});await ready();
    assert.deepEqual((await read()).data.hdPosition,moved.hdPosition);
    check('HD movement and save reload');
    if(mode!=='baseline'){
      await fixture({location:'field',hdPosition:{x:2,y:7,dir:'down'},seeds:12,plots:[],equippedTool:'hoe',minutes:420});
      const hoe=await saved(()=>action.click());assert.equal(hoe.plots[0].stage,-1);
      const plant=await saved(()=>action.click());assert.equal(plant.seeds,11);
      await page.getByRole('button',{name:'Pilih Gembor Penyiram',exact:true}).click();
      await page.waitForTimeout(900);
      const water=await saved(()=>action.click());assert.ok(water.plots[0].watered);
      assert.equal(water.stats.xp,hoe.stats.xp+10);
      check('hoe plant water XP');
      await fixture({hdPosition:{x:7,y:7,dir:'up'},personalQuests:{C01:{phase:2,day:1,baseline:0}}});
      const nursery=await saved(()=>action.click());assert.ok(nursery.nurseryChecked);
      await shot('nursery');check('nursery');
      await fixture({hdPosition:{x:10,y:12,dir:'right'},irrigationOpen:false,plots:[{x:3,y:8,stage:0,watered:false}]});
      const irrigate=await saved(()=>action.click());assert.ok(irrigate.irrigationOpen&&irrigate.plots[0].watered);check('irrigation');
      await fixture({hdPosition:{x:2,y:7,dir:'down'},plots:[{x:3,y:8,stage:3,watered:true}]});
      const harvest=await saved(()=>action.click());assert.equal(harvest.harvested,irrigate.harvested+1);check('harvest');
      const f=await fixture({hdPosition:{x:19,y:10,dir:'right'},minutes:420,equippedTool:'fishing_rod',carriedTools:['hoe','water','fishing_rod'],storedTools:['axe','sickle','pickaxe'],fishing:{...harvest.fishing,bait:2}});
      assert.ok(await f.evaluate(()=>canCastHere()));
      const cast=await saved(()=>action.click());assert.equal(cast.fishing.bait,1);assert.equal(cast.minutes,422);
      await shot('fishing');
      const cancel=await saved(()=>page.getByRole('button',{name:'Angkat joran'}).click());
      assert.equal(cancel.fishing.stats.cancelled,1);check('cast, cost, cancellation');
    }
  }
  assert.deepEqual(errors,[]);
  report.status='PASS';
}finally{
  if(!report.status){report.status='FAIL';await shot('failure').catch(()=>{});}
  writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
  await browser.close();
}
