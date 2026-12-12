import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const base=(process.argv[2]||'http://127.0.0.1:3013').replace(/\/$/,'');
const beforeBase=(process.argv[3]||'http://127.0.0.1:3013').replace(/\/$/,'');
const evidenceDir=resolve(process.argv[4]||'../YZ-V4-Runtime-Evidence-20261212/hd-canonical-f59-integrated-after-correction');
const captureBefore=process.argv.includes('--capture-before')&&!process.argv.includes('--skip-before');
await mkdir(evidenceDir,{recursive:true});
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath});
const report={schemaVersion:1,status:'FAIL',baseUrl:base,beforeUrl:captureBefore?beforeBase:null,captureBefore,evidenceDir,expected:{sceneId:'psl02-hd-living-map',mapRevisionPrefix:'psl02-living-map-f59f46d5-integrated-',canonicalBaseCommit:'f59f46d557fb27d506d301502e93532d0efcfe52',grid:{columns:48,rows:24,tilePixels:40},farmPlotCount:48},before:{},after:{},errors:[],failedRequests:[]};
try{
  if(captureBefore)for(const [label,viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:393,height:852}]]) {
    const page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:label==='mobile',hasTouch:label==='mobile'});
    const responseErrors=[];
    page.on('pageerror',e=>responseErrors.push(String(e.message)));
    page.on('requestfailed',r=>responseErrors.push(r.url()+': '+(r.failure()?.errorText||'request failed')));
    page.on('response',r=>{if(r.status()>=400)responseErrors.push(r.status()+' '+r.url());});
    await page.goto(beforeBase+'/',{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(1200);
    const beforeRuntime=await page.evaluate(()=>({
      title:document.title,url:location.href,
      canvas:[...document.querySelectorAll('canvas')].map(c=>({width:c.width,height:c.height,cssWidth:Math.round(c.getBoundingClientRect().width),cssHeight:Math.round(c.getBoundingClientRect().height)})),
      build:window.__YZ_V4_BUILD||null,
      mapIdentity:window.__YZ_HD_BUILD_IDENTITY||null
    })).catch(e=>({evaluationError:String(e)}));
    await page.screenshot({path:resolve(evidenceDir,'before-legacy-'+label+'-'+viewport.width+'x'+viewport.height+'.png'),fullPage:true});
    report.before[label]={url:beforeRuntime.url,title:beforeRuntime.title,canvas:beforeRuntime.canvas,buildIdentity:beforeRuntime.build,observedHDIdentity:beforeRuntime.mapIdentity};
    await page.close();
  }
  for(const [label,viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:393,height:852}]]) {
    const page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:label==='mobile',hasTouch:label==='mobile'});
    const errors=[];
    const offOrigin=[];
    const origin=new URL(base).origin;
    page.on('pageerror',e=>errors.push(String(e.message)));
    page.on('requestfailed',r=>errors.push(r.url()+': '+(r.failure()?.errorText||'request failed')));
    page.on('request',r=>{try{if(new URL(r.url()).origin!==origin)offOrigin.push(r.url());}catch{offOrigin.push(r.url());}});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    const response=await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response?.status(),200,'root route should resolve into the canonical HD scene');
    await page.evaluate(()=>{void loadCodexCandidates();void loadCodexSurfaces();});
    await page.waitForFunction(()=>window.__YZ_HD_BUILD_IDENTITY?.sceneId==='psl02-hd-living-map'&&typeof core!=='undefined'&&document.getElementById('world'),null,{timeout:30000});
    await page.waitForFunction(()=>!document.getElementById('world').hidden&&codexCandidateState.state==='READY'&&codexSurfaceState.state==='READY'&&codexCandidateImages.has('banana')&&codexCandidateImages.has('nursery')&&irrigationArt.has('closed')&&irrigationArt.has('open'),null,{timeout:90000});
    const inspection=await page.evaluate(async()=>{
      const identity=window.__YZ_HD_BUILD_IDENTITY;
      const manifest=await (await fetch('/build-identity.json')).json();
      const sceneManifest=await (await fetch('/runtime-scene-manifest.json')).json();
      const assetIntegration=await (await fetch('/lab/psl02/runtime-asset-integration.json')).json();
      const audit=core.audit();
      const selfTest=core.selfTest();
      const farms=core.D.farms.reduce((n,b)=>n+b[2]*b[3],0);
      const dimensions={columns:core.W,rows:core.H,tilePixels:core.T,worldPixels:[core.W*core.T,core.H*core.T]};
      return {
        url:location.href,title:document.title,identity,manifest,sceneManifest,assetIntegration,
        dimensions,farmPlotCount:farms,selfTestChecks:selfTest,audit,
        canvas:(()=>{const c=document.getElementById('world');const r=c.getBoundingClientRect();return {width:c.width,height:c.height,cssWidth:Math.round(r.width),cssHeight:Math.round(r.height),visible:r.width>0&&r.height>0}})(),
        mobile:{viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth},
        waterPathPoints:core.D.water.length,roadPaths:core.D.roads.length,deckPoints:core.D.deck.length,
        objects:core.D.objects.map(o=>({id:o[0],x:o[2],y:o[3],kind:o[6]})),
        runtimeAssets:{bananaLoaded:codexCandidateImages.has('banana'),bananaRow:codexCandidateRows.find(r=>r.owner==='banana')?.id||null,nurseryLoaded:codexCandidateImages.has('nursery'),codexState:codexCandidateState.state,candidateRows:codexCandidateRows.length,candidateLoaded:codexCandidateImages.size,candidateOwners:codexCandidateRows.map(r=>({id:r.id,owner:r.owner,sha256:r.sha256})),surfaceState:codexSurfaceState.state,surfaceRows:codexSurfaceRows.length,surfaceLoaded:codexSurfaceImages.size,surfaceOwners:codexSurfaceRows.map(r=>({id:r.id,owner:r.owner,sha256:r.sha256})),irrigationClosed:irrigationArt.has('closed'),irrigationOpen:irrigationArt.has('open')},
        camera:{x:camera.x,y:camera.y,width:camera.w,height:camera.h},
        contacts:{blockedRiver:core.blocked(23,10),walkableDeckApproach:!core.blocked(23,20),blockedMapEdge:core.blocked(0,20)},
        titleText:document.querySelector('h1')?.textContent||null
      };
    });
    const servedIdentity=await (await page.context().request.get(base+'/build-identity.json')).json();
    assert.equal(inspection.url,base+'/lab/psl02/','root should redirect to /lab/psl02/');
    assert.equal(inspection.identity.buildId,servedIdentity.buildId,'injected and served build identity must match');
    assert.equal(inspection.identity.sceneId,'psl02-hd-living-map');
    assert.ok(inspection.identity.mapRevision.startsWith('psl02-living-map-f59f46d5-integrated-'));
    assert.equal(inspection.identity.canonicalBaseCommit,'f59f46d557fb27d506d301502e93532d0efcfe52');
    assert.equal(inspection.identity.mapSourceCommit,inspection.identity.projectLabCommit);
    assert.equal(inspection.identity.mapSourceCommit,inspection.identity.sourceCommit);
    assert.equal(inspection.identity.labSha,inspection.sceneManifest.labSha);
    assert.equal(inspection.identity.projectLabSourceDirty,false,'built Lab scene must come from committed source');
    assert.equal(inspection.identity.renderer,'Project Lab PSL-02 Canvas 2D');
    assert.equal(inspection.dimensions.columns,48);
    assert.equal(inspection.dimensions.rows,24);
    assert.equal(inspection.dimensions.tilePixels,40);
    assert.equal(inspection.dimensions.worldPixels[0],1920);
    assert.equal(inspection.dimensions.worldPixels[1],960);
    assert.equal(inspection.farmPlotCount,48);
    assert.equal(inspection.audit.plots,48);
    assert.equal(inspection.audit.reachablePlots,48);
    assert.ok(inspection.selfTestChecks>=50,'core spatial and farming self-test must execute');
    assert.deepEqual(inspection.contacts,{blockedRiver:true,walkableDeckApproach:true,blockedMapEdge:true});
    assert.equal(inspection.canvas.visible,true,'HD map canvas should be visible');
    if(label==='mobile')assert.equal(inspection.mobile.overflow,false,'mobile scene must fit viewport');
    assert.ok(!(inspection.dimensions.columns===32&&inspection.dimensions.rows===16&&inspection.dimensions.tilePixels===20),'reject Legacy 32x16x20 map fingerprint');
    assert.equal(inspection.identity.productionReplacement,false);
    assert.equal(inspection.identity.ownerVisualApproval,false);
    assert.equal(inspection.runtimeAssets.bananaLoaded,true,'banana tree V3.1 runtime sprite must load into the map owner slot');
    assert.equal(inspection.runtimeAssets.bananaRow,'banana-tree-v3.1');
    assert.equal(inspection.runtimeAssets.nurseryLoaded,true,'existing FRM-09 must remain active in the nursery slot');
    assert.equal(inspection.runtimeAssets.codexState,'READY','all authored Project Lab candidates must finish loading before play is enabled');
    assert.equal(inspection.runtimeAssets.candidateRows,51,'all pre-existing HD candidate rows must be enumerated');
    assert.equal(inspection.runtimeAssets.candidateLoaded,51,'all 51 existing HD candidate images must load and pass their embedded SHA-256 checks');
    assert.equal(inspection.runtimeAssets.surfaceState,'READY','all authored Project Lab materials must finish loading');
    assert.equal(inspection.runtimeAssets.surfaceRows,9,'all local HD surface materials must be enumerated');
    assert.equal(inspection.runtimeAssets.surfaceLoaded,9,'all 9 existing HD surface images must load and pass their embedded SHA-256 checks');
    assert.equal(inspection.runtimeAssets.irrigationClosed,true,'WAT-14 closed visual state must load');
    assert.equal(inspection.runtimeAssets.irrigationOpen,true,'WAT-14 open visual state must load');
    assert.deepEqual(inspection.assetIntegration.assets.map(a=>a.id).sort(),['FRM-09','WAT-14-closed','WAT-14-open','banana-tree-v3.1'].sort());
    assert.deepEqual(offOrigin,[],'runtime must not request external resources');
    assert.deepEqual(errors,[],'runtime must have no browser or asset-loading errors');
    await page.screenshot({path:resolve(evidenceDir,'after-hd-'+label+'-'+viewport.width+'x'+viewport.height+'.png'),fullPage:true});
    let bananaPlacement=null;
    if(label==='desktop'){
      const previousCamera=await page.evaluate(()=>({x:camera.x,y:camera.y}));
      bananaPlacement=await page.evaluate(()=>{const o=core.D.objects.find(row=>row[0]==='banana');const x=(o[2]+o[4]/2)*TILE,y=(o[3]+o[5])*TILE;const expectedCamera=[clamp(x-camera.w/2,0,MW-camera.w),clamp(y-camera.h/2,0,MH-camera.h)];window.__yzQaOriginalFollow=follow;follow=()=>{};camera.x=expectedCamera[0];camera.y=expectedCamera[1];draw(performance.now());return {tile:[o[2],o[3]],footprint:[o[4],o[5]],asset:codexCandidateRows.find(row=>row.owner==='banana')?.id,expectedCamera:[...expectedCamera,camera.w,camera.h]};});
      try{
        await page.waitForTimeout(300);
        bananaPlacement.observedCamera=await page.evaluate(()=>[camera.x,camera.y,camera.w,camera.h]);
        assert.deepEqual(bananaPlacement.observedCamera,bananaPlacement.expectedCamera,'banana in-map evidence must use the explicit HD camera preset, not the player follow camera');
        await page.screenshot({path:resolve(evidenceDir,'after-banana-v3-1-in-map-desktop-1280x900.png'),fullPage:true});
      }finally{
        await page.evaluate(previous=>{follow=window.__yzQaOriginalFollow;delete window.__yzQaOriginalFollow;camera.x=previous.x;camera.y=previous.y;draw(performance.now())},previousCamera);
      }
    }
    const mechanics={};
    if(label==='desktop'){
      const clickTile=async(x,y)=>{
        const point=await page.evaluate(([tx,ty])=>{const box=world.getBoundingClientRect();const fx=((tx+.5)*TILE-camera.x)/camera.w,fy=((ty+.5)*TILE-camera.y)/camera.h;const px=world.clientLeft+fx*world.clientWidth,py=world.clientTop+fy*world.clientHeight;return{x:px,y:py,fx,fy,hit:document.elementFromPoint(box.left+px,box.top+py)?.id||null};},[x,y]);
        assert.ok(point.fx>=0&&point.fx<1&&point.fy>=0&&point.fy<1,'gameplay target must be visible '+JSON.stringify({x,y,point}));
        assert.equal(point.hit,'world','gameplay pointer must hit the Project Lab map canvas');
        await page.locator('#world').click({position:{x:point.x,y:point.y}});
      };
      await clickTile(9,8);
      await page.waitForFunction(()=>s.plots['9,8']?.stage===-1,null,{timeout:8000});
      await clickTile(9,8);
      await page.waitForFunction(()=>s.plots['9,8']?.stage===0&&s.seeds===11,null,{timeout:8000});
      await clickTile(11,12);
      await page.waitForFunction(()=>s.irrigation===true,null,{timeout:15000});
      await page.screenshot({path:resolve(evidenceDir,'after-wat14-open-desktop-1280x900.png'),fullPage:true});
      mechanics.hoePlantAndOpen={status:'PASS',tile:'9,8',seeds:await page.evaluate(()=>s.seeds),irrigationOpen:await page.evaluate(()=>s.irrigation)};
      await clickTile(11,12);
      await page.waitForFunction(()=>s.irrigation===false,null,{timeout:10000});
      await page.screenshot({path:resolve(evidenceDir,'after-wat14-closed-desktop-1280x900.png'),fullPage:true});
      mechanics.closedState={status:'PASS',irrigationOpen:await page.evaluate(()=>s.irrigation)};
    }
    report.after[label]={url:inspection.url,title:inspection.title,buildId:inspection.identity.buildId,sourceCommit:inspection.identity.sourceCommit,labSha:inspection.identity.labSha,gameSha:inspection.identity.gameSha,mapRevision:inspection.identity.mapRevision,mapSourceCommit:inspection.identity.mapSourceCommit,canonicalBaseCommit:inspection.identity.canonicalBaseCommit,renderer:inspection.identity.renderer,sceneId:inspection.identity.sceneId,dimensions:inspection.dimensions,farmPlotCount:inspection.farmPlotCount,selfTestChecks:inspection.selfTestChecks,audit:inspection.audit,canvas:inspection.canvas,mobile:inspection.mobile,waterPathPoints:inspection.waterPathPoints,roadPaths:inspection.roadPaths,deckPoints:inspection.deckPoints,objects:inspection.objects,runtimeAssets:inspection.runtimeAssets,assetIntegration:inspection.assetIntegration,camera:inspection.camera,bananaPlacement,contacts:inspection.contacts,mechanics,errors,offOriginRequests:offOrigin};
    await page.close();
  }
  report.status='PASS';
}catch(e){report.error=String(e?.stack||e);throw e;}
finally{
  report.completedAt=new Date().toISOString();
  await writeFile(resolve(evidenceDir,'runtime-target-validation.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
  console.log('HD_RUNTIME_VALIDATION='+report.status+' | BUILD='+(report.after.desktop?.buildId||'UNKNOWN')+' | GRID='+(report.after.desktop?.dimensions?.columns||'?')+'x'+(report.after.desktop?.dimensions?.rows||'?')+' | PLOTS='+(report.after.desktop?.farmPlotCount||'?'));
}
