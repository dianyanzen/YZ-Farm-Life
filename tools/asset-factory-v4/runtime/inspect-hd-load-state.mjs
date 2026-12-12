import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[],fails=[],responses=[];
page.on('pageerror',e=>errors.push(String(e.message)));
page.on('requestfailed',r=>fails.push({url:r.url(),failure:r.failure()?.errorText}));
page.on('response',r=>{if(r.status()>=400)responses.push({url:r.url(),status:r.status()})});
await page.goto(process.argv[2]||'http://127.0.0.1:3014/',{waitUntil:'domcontentloaded',timeout:30000});
await page.waitForFunction(()=>typeof core!=='undefined',{timeout:15000});
await page.waitForTimeout(Number(process.argv[3]||10000));
const state=await page.evaluate(()=>({
  url:location.href,identity:window.__YZ_HD_BUILD_IDENTITY||null,title:document.title,
  core:{grid:typeof core==='undefined'?null:[core.W,core.H,core.T],checks:typeof core==='undefined'?null:core.selfTest()},
  candidateRows:typeof codexCandidateRows==='undefined'?null:codexCandidateRows.length,
  candidateImages:typeof codexCandidateImages==='undefined'?null:[...codexCandidateImages.keys()],
  candidateState:typeof codexCandidateState==='undefined'?null:codexCandidateState,
  irrigation:typeof irrigationArt==='undefined'?null:[...irrigationArt.keys()],
  codexSurfaces:typeof codexSurfaceState==='undefined'?null:codexSurfaceState,
  readout:document.querySelector('#readout')?.textContent||null,
  canvas:document.getElementById('world')?.getBoundingClientRect().toJSON()||null
}));
console.log(JSON.stringify({state,errors,fails,responses},null,2));
await browser.close();
