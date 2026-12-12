// Docker Tester build adapter. The shipped renderer and save model stay authoritative.
const state = {scene: null as any, profile: 'breeze', reduced: false, time: 0,
  props: [] as any[], registryProps: [] as any[], faucetOverrides: [] as any[], registry: null as any, manifest: null as any, frame: null as any};
const prefix = '/lab/asset-factory-v4/banana/sprites/';
export function preloadVegetation(scene: any) {
  state.scene = scene;
  state.manifest = (window as any).__YZ_V4_MANIFEST;
  state.registry = (window as any).__YZ_V4_REGISTRY;
  state.faucetOverrides = [];
  if (!state.manifest || new URLSearchParams(location.search).get('baseline') === '1') return;
  for (const a of state.registry?.assets || []) {
    // A technical-pass candidate may still require visual/owner review.  It
    // is intentionally admissible in the isolated Tester so the Lab can be
    // inspected before any Legacy promotion; admission is not approval.
    if (!a.delivery?.path || !['RUNTIME_READY','DOCKER_INTEGRATED','RUNTIME_PASS','VISUAL_REVIEW_REQUIRED','TECHNICAL_PASS_RUNTIME_REGISTRY_REVIEW_REQUIRED','LAB_STATE_OVERRIDE_PENDING_RUNTIME_QA'].includes(a.status)) continue;
    const path = a.delivery.path;
    if (path.startsWith('/') || path.includes('..') || path.includes(':')) throw Error('Unsafe registry path');
    if (a.runtimeBinding?.consumer === 'phaser-irrigation-state') {
      if (new URLSearchParams(location.search).get('baselineFaucet') === '1') continue;
      const slot = a.runtimeBinding.state;
      if (!['open','closed'].includes(slot) || state.faucetOverrides.some((entry:any)=>entry.state===slot))
        throw Error('Invalid or duplicate irrigation-state override');
      const textureKey = 'yz-v4-faucet-' + slot;
      scene.load.image(textureKey, '/lab/asset-factory-v4/runtime-registry/' + path);
      state.faucetOverrides.push({assetId:a.assetId,state:slot,sourceSha256:a.sourceSha256,textureKey});
      continue;
    }
    scene.load.image('yz-v4-registry-' + a.assetId, '/lab/asset-factory-v4/runtime-registry/' + path);
  }
  for (const [name, clip] of Object.entries<any>(state.manifest.clips)) {
    scene.load.spritesheet('yz-v4-banana-' + name, prefix + clip.sheet,
      {frameWidth: state.manifest.frameWidth, frameHeight: state.manifest.frameHeight});
  }
}
export function resetVegetation() {state.props = [];state.registryProps = [];}
export function createVegetation(scene: any, prop: any, index: number) {
  const m = state.manifest;
  if (new URLSearchParams(location.search).get('baseline') !== '1') {
    const a = (state.registry?.assets || []).find((a:any)=>a.match?.legacyAsset===prop.asset&&a.match.x===prop.x&&a.match.y===prop.y&&a.match.location===scene.lastLocation);
    if (a && scene.textures.exists('yz-v4-registry-' + a.assetId)) {
      const d=a.delivery;
      const image=scene.add.image(prop.x,prop.y,'yz-v4-registry-'+a.assetId)
        .setOrigin(d.origin.x,d.origin.y).setDisplaySize(d.displaySizeLogical.width,d.displaySizeLogical.height);
      image.setData('v4registry',a.assetId);state.registryProps.push({image,asset:a});return image;
    }
  }
  if (!m || prop.asset !== 'pohon-pisang' || new URLSearchParams(location.search).get('baseline') === '1') return null;
  const clip = m.clips[state.profile] || m.clips.breeze;
  if (!scene.textures.exists('yz-v4-banana-' + state.profile)) return null;
  const anchor = m.anchorPixels;
  const h = m.visibleBounds ? m.visibleBounds[3] - m.visibleBounds[1] : 64;
  const image = scene.add.sprite(prop.x, prop.y, 'yz-v4-banana-' + state.profile, 0)
    .setOrigin(anchor.x / m.frameWidth, anchor.y / m.frameHeight)
    .setScale(54 * (prop.scale ?? 1) / h);
  image.texture.setFilter(1); // Phaser NEAREST, only the experimental pixel sprite.
  image.setData('v4banana', true);
  state.props.push({image, index, phase: ((index * 11) % clip.frameCount), rate: .94 + (index % 5) * .025});
  return image;
}
export function updateVegetation(time: number, frame?: any) {
  state.time = time;
  if (frame) {state.frame = frame; state.reduced = frame.reducedMotion;}
  const m = state.manifest;
  if (!m) return;
  const profile = state.reduced ? 'idle' : state.profile;
  const c = m.clips[profile];
  if (!c) return;
  for (const p of state.props) {
    const f = state.reduced ? 0 : (Math.floor(time / 1000 * c.frameRate * p.rate) + p.phase) % c.frameCount;
    const key = 'yz-v4-banana-' + profile;
    if (p.image.texture.key !== key) p.image.setTexture(key, f);
    else p.image.setFrame(f);
    p.image.texture.setFilter(1);
  }
}
export function preserveVegetationTexture(image: any) {return image?.getData('v4banana') === true || Boolean(image?.getData('v4registry'));}
const api = {
  modelState() {return state.frame ? structuredClone(state.frame.state) : null;},
  setProfile(profile: string) {if (!state.manifest?.clips[profile]) throw Error('Unknown vegetation profile'); state.profile = profile;},
  snapshot() {
    const s = state.scene, f = state.frame;
    return {engine: 'shared Phaser renderer + shared React game + synthetic local save transport',
      baseline: new URLSearchParams(location.search).get('baseline') === '1',
      profile: state.profile, ready: Boolean(s?.ready), time: state.time,
      location: f?.state.location, player: f?.state.player, plots: f?.state.plots,
      camera: s ? {zoom:s.cameras.main.zoom,width:s.cameras.main.width,height:s.cameras.main.height,
        scrollX:s.cameras.main.scrollX,scrollY:s.cameras.main.scrollY} : null,
      actor: s?.actor ? {x:s.actor.x,y:s.actor.y,depth:s.actor.depth} : null,
      bananas:state.props.map(p=>({x:p.image.x,y:p.image.y,scale:p.image.scaleX,depth:p.image.depth,
        frame:p.image.frame.name,texture:p.image.texture.key,visible:p.image.visible,alpha:p.image.alpha})),
      fps:s?.game.loop.actualFps, children:s?.children.length,
      registryAssets:state.registryProps.map(p=>({assetId:p.asset.assetId,sourceSha256:p.asset.sourceSha256,
        x:p.image.x,y:p.image.y,width:p.image.displayWidth,height:p.image.displayHeight,depth:p.image.depth})),
      faucetOverrides:state.faucetOverrides,
      activeIrrigationState:(window as any).__YZ_V4_ACTIVE_IRRIGATION_STATE || null,
      build:(window as any).__YZ_V4_BUILD};
  },
  overview(enabled = true) {
    const s = state.scene;if (!s) return;
    if (enabled) {s.cameras.main.setZoom(Math.min(s.cameras.main.width/640,s.cameras.main.height/320));s.cameras.main.setScroll(0,0);}
    (window as any).__YZ_V4_OVERVIEW = enabled;
  },
  overlay(enabled = true) {
    const s=state.scene;if (!s) return;
    s.__v4debug?.destroy();if (!enabled) return;
    const g=s.add.graphics().setDepth(9999);s.__v4debug=g;
    g.lineStyle(.5,0xffffff,.2);
    for(let x=0;x<=640;x+=20)g.lineBetween(x,0,x,320);
    for(let y=0;y<=320;y+=20)g.lineBetween(0,y,640,y);
    g.lineStyle(1,0xff4444,1).strokeRect(280,80,20,20);
    g.lineStyle(1,0xffdd44,1);
    for(const p of state.props){g.strokeRect(p.image.x-p.image.displayWidth/2,p.image.y-p.image.displayHeight,p.image.displayWidth,p.image.displayHeight);g.lineBetween(p.image.x-5,p.image.y,p.image.x+5,p.image.y);}
  }
};
(window as any).__YZ_V4 = api;
