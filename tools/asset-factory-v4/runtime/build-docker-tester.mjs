import {build} from 'esbuild';
import {mkdir,readFile,writeFile,cp,stat} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {apiFixture} from '../../../tests/game-ui-api-fixture.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const output=resolve(process.argv[2] || '../YZ-V4-Docker-Package-20261212');
const sprites=resolve(process.argv[3] || 'experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/banana/sprites');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const hash=s=>createHash('sha256').update(s).digest('hex');
await mkdir(output,{recursive:true});
const manifest=JSON.parse(await readFile(resolve(sprites,'manifest.json'),'utf8'));
const registryFolder=resolve(root,'experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/runtime-registry');
let registry={schemaVersion:1,assets:[]};
try {registry=JSON.parse(await readFile(resolve(registryFolder,'registry.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const overlay=resolve(root,'tools/asset-factory-v4/runtime/vegetation-overlay.ts');
const source=await readFile(resolve(root,'src/lib/game/phaser-world.ts'),'utf8');
function once(s,a,b){if(s.split(a).length!==2)throw Error('Shared Phaser adapter contract drift: '+a);return s.replace(a,b);}
let patched=source;
patched=once(patched,'const faucet=this.textures.get("yz-map-faucet-"+(open?"open":"closed")).getSourceImage();','const faucetState=open?"open":"closed";const overrideKey="yz-v4-faucet-"+faucetState;const baseKey="yz-map-faucet-"+faucetState;const faucet=this.textures.get(this.textures.exists(overrideKey)?overrideKey:baseKey).getSourceImage();');
patched=once(patched,'      this.irrigation.setVisible(true).setTexture("yz-irrigation-"+(frame.state.irrigationOpen?"open":"closed"));','      const irrigationState=frame.state.irrigationOpen?"open":"closed";this.irrigation.setVisible(true).setTexture("yz-irrigation-"+irrigationState);(window as any).__YZ_V4_ACTIVE_IRRIGATION_STATE=irrigationState;');
patched=once(patched,'outdoorObjects(location,minutes).map(prop => {','outdoorObjects(location,minutes).map((prop,index) => {');
patched=once(patched,'  preload() {','  preload() { preloadVegetation(this);');
patched=once(patched,'    this.mapProps = [];','    this.mapProps = []; resetVegetation();');
patched=once(patched,'const image=this.add.image(prop.x,prop.y,"yz-map-"+prop.asset).setOrigin(.5,1);','const candidate=createVegetation(this,prop,index); const image=candidate || this.add.image(prop.x,prop.y,"yz-map-"+prop.asset).setOrigin(.5,1);');
patched=once(patched,'if(prop.displayW && prop.displayH) image.setDisplaySize','if(candidate) {} else if(prop.displayW && prop.displayH) image.setDisplaySize');
patched=once(patched,'if (sprite.texture.key !== "yz-map-"+prop.asset) sprite.setTexture','if (!preserveVegetationTexture(sprite) && sprite.texture.key !== "yz-map-"+prop.asset) sprite.setTexture');
patched=once(patched,'  update(time: number, delta: number) {','  update(time: number, delta: number) { updateVegetation(time);');
patched=once(patched,'    this.drawNPCs(frame);','    updateVegetation(this.game.loop.time,frame); this.drawNPCs(frame);');
// Expose the real scene for screenshot instrumentation only; production source is byte-preserved.
patched=once(patched,'    const zoom = Math.max(RENDER_SCALE, camera.width / WIDTH, camera.height / HEIGHT);','    if ((window as any).__YZ_V4_OVERVIEW) { camera.setZoom(Math.min(camera.width/WIDTH,camera.height/HEIGHT)); camera.centerOn(WIDTH/2,HEIGHT/2); return; } const zoom = Math.max(RENDER_SCALE, camera.width / WIDTH, camera.height / HEIGHT);');
patched=`import {preloadVegetation,resetVegetation,createVegetation,updateVegetation,preserveVegetationTexture} from ${JSON.stringify(overlay)};\n`+patched;
const sha=git('rev-parse','HEAD');
const identity={sourceCommit:sha,sourceDirty:git('status','--porcelain').length>0,
  sharedRendererSha256:hash(source),testerAdapterSha256:hash(patched),spriteManifestSha256:hash(JSON.stringify(manifest)),
  createdUtc:new Date().toISOString(),scope:'LOCAL_DOCKER_ONLY',transport:'browser-local synthetic save',ownerApproved:false};
const built=await build({absWorkingDir:root,stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import Game from './src/app/game/game-client'; window.__YZ_V4_BUILD=${JSON.stringify(identity)};window.__YZ_V4_MANIFEST=await fetch('/lab/asset-factory-v4/banana/sprites/manifest.json').then(r=>r.json());window.__YZ_V4_REGISTRY=await fetch('/lab/asset-factory-v4/runtime-registry/registry.json').then(r=>r.json());createRoot(document.getElementById('root')).render(<Game engine="phaser"/>);`,resolveDir:root,loader:'tsx'},
  outfile:resolve(output,'app.js'),bundle:true,format:'esm',jsx:'automatic',metafile:true,external:['/game/*'],
  define:{'process.env.NODE_ENV':'"development"','process.env.NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE':'"0"','process.env.NEXT_PUBLIC_YZ_A01_RUNTIME_QA':'"0"'},
  plugins:[{name:'local-tester-adapters',setup(b){
    b.onLoad({filter:/[\\/]phaser-world\.ts$/},()=>({contents:patched,loader:'ts',resolveDir:resolve(root,'src/lib/game')}));
    b.onResolve({filter:/^next\/(link|image|navigation)$/},a=>({path:a.path,namespace:'qa'}));
    b.onLoad({filter:/.*/,namespace:'qa'},a=>({contents:a.path==='next/navigation'?`const router={replace:url=>window.__redirect=url};export function useRouter(){return router}`:`import React from 'react';export default function Adapter({sizes,priority,...p}){return React.createElement('${a.path==='next/link'?'a':'img'}',p)}`,resolveDir:root}));
  }}]});
const forbidden=Object.keys(built.metafile.inputs).filter(x=>/supabase|server-only|[\\/]api[\\/]/.test(x));
if(forbidden.length)throw Error('Forbidden server/auth bundle dependency '+forbidden.join(','));
await cp(resolve(root,'public/game/assets'),resolve(output,'game/assets'),{recursive:true});
await cp(sprites,resolve(output,'lab/asset-factory-v4/banana/sprites'),{recursive:true});
await mkdir(resolve(output,'lab/asset-factory-v4/runtime-registry'),{recursive:true});
if(registry.assets.length)await cp(registryFolder,resolve(output,'lab/asset-factory-v4/runtime-registry'),{recursive:true});
else await writeFile(resolve(output,'lab/asset-factory-v4/runtime-registry/registry.json'),JSON.stringify(registry,null,2));
const seed=await build({absWorkingDir:root,stdin:{contents:`import {newGame} from './src/lib/game/model'; export default {...newGame(), phoneRead:true, player:{x:12,y:6,dir:'left'}};`,resolveDir:root,loader:'ts'},bundle:true,write:false,platform:'node',format:'cjs'});
const {createRequire}=await import('node:module');const vm=await import('node:vm');const mod={exports:{}};
vm.runInNewContext(seed.outputFiles[0].text,{module:mod,exports:mod.exports,require:createRequire(import.meta.url)});
const data=mod.exports.default;
const initialize=`<script>if(!localStorage.getItem('yz-test-save'))localStorage.setItem('yz-test-save',JSON.stringify({data:${JSON.stringify(data)}}));</script>`;
await writeFile(resolve(output,'index.html'),`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self' blob: data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'"><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><title>YZ Farm Life — Docker V4</title><style>body{margin:0}*{box-sizing:border-box}.yzg-objective{display:none}.yzg-viewport{image-rendering:pixelated}@media(max-width:700px){.yzg-page--phaser .yzg-buttons{display:flex;flex-wrap:wrap;gap:5px;white-space:normal;overflow:visible;min-width:0}.yzg-page--phaser .yzg-buttons button{flex:1 1 90px;min-height:38px;padding:6px}.yzg-page--phaser .yzg-controls{min-width:0}.yzg-page--phaser .yzg-toolbelt{min-width:0}.yzg-page--phaser .yzg-tools{min-width:0}}</style><div id="root"></div>${initialize}${apiFixture}<script type="module" src="/app.js"></script></html>`);
await writeFile(resolve(output,'build-identity.json'),JSON.stringify(identity,null,2));
await writeFile(resolve(output,'bundle-inputs.json'),JSON.stringify(Object.keys(built.metafile.inputs),null,2));
console.log(JSON.stringify({output,identity,bundleBytes:(await stat(resolve(output,'app.js'))).size,inputs:Object.keys(built.metafile.inputs).length}));
