const HD_CHANNEL = "yz-farm-life-hd-runtime";
const EMBEDDED = new URLSearchParams(location.search).get("embedded") === "1";
let runtimePaused = false;
let rodSelected = false;
let fishingView = null;

// Resolve both banks and the bridge against the same curved surfaces as collision.
function isCastWater(x, y) {
  const [px, py] = feet(x, y);
  const river = closestBoundary(px, py, riverBoundary);
  const deck = closestBoundary(px, py, deckBoundary);
  return river.distance < river.segment.radius && deck.distance > deck.segment.radius;
}

function canCastHere() {
  const [dx, dy] = DIR[s.dir];
  const deck = closestBoundary(...center(), deckBoundary);
  return rodSelected && groundAt(...center()) && deck.distance > deck.segment.radius &&
    isCastWater(pos.x + dx * 2, pos.y + dy * 2);
}

function drawBridgeFishing(now) {
  if (!fishingView) return;
  const player = bridgePosition();
  const elapsed = Math.max(0, now - fishingView.start);
  const pose = fishingView.phase ? sharedFishing.fishingGeometry(player, fishingView.phase, elapsed, 2) : undefined;
  const popup = fishingView.outcome ? {outcome:fishingView.outcome, species:fishingView.species, elapsed} : undefined;
  ctx.save();
  ctx.scale(TILE / sharedFishing.FISHING_TILE_PX, TILE / sharedFishing.FISHING_TILE_PX);
  sharedFishing.drawFishingGear(ctx, player, pose, {popup});
  ctx.restore();
}

let bridgeStepTimer = 0;
let bridgeAssetSequence = 0;
let lastBridgeSnapshotKey = "";
const pendingBridgeAssets = new Map();
let initialSyncResolved = false;
let resolveInitialSync;
const initialSyncPromise = new Promise(resolve => { resolveInitialSync = resolve; });

function postToParent(type, extra = {}) {
  if (EMBEDDED) window.parent.postMessage(Object.assign({ channel: HD_CHANNEL, type }, extra), "*");
}

function directionFromCore(direction) {
  if (direction === "back") return "up";
  if (direction === "front") return "down";
  return direction === "left" || direction === "right" ? direction : "down";
}

function directionToCore(direction) {
  if (direction === "up") return "back";
  if (direction === "down") return "front";
  return direction === "left" || direction === "right" ? direction : null;
}

function bridgePosition() {
  return { x: pos.x, y: pos.y, dir: directionFromCore(s.dir) };
}

function farmCommand(x,y) {
  const plot=s.plots[x+","+y], tool=$("tool").value;
  if(plot?.stage===3)return "harvest";
  if(plot?.stage===-1)return "plant";
  if(!plot && tool==="hoe")return "hoe";
  return plot?.stage>=0 && tool==="water" ? "water" : null;
}

function facingHint() {
  if(rodSelected && canCastHere())return "fish";
  const [dx,dy]=DIR[s.dir], x=s.x+dx, y=s.y+dy;
  const person=residentAt(x,y);
  if(person)return person.id;
  const kind=context(x,y);
  if(kind==="farm")return farmCommand(x,y) || "farm";
  return objectAt(x,y)?.[0] || (kind==="fish" ? null : kind);
}

function reportBridgePosition(force = false) {
  if (!EMBEDDED) return;
  const position = bridgePosition();
  const hint = facingHint();
  const key = [Math.floor(position.x), Math.floor(position.y), position.dir, hint].join(",");
  if (!force && key === lastBridgeSnapshotKey) return;
  lastBridgeSnapshotKey = key;
  postToParent("snapshot", { snapshot: { position, hint } });
}

function validBridgePosition(value) {
  return !!value && typeof value === "object" &&
    typeof value.x === "number" && Number.isFinite(value.x) && value.x >= 0 && value.x < core.W &&
    typeof value.y === "number" && Number.isFinite(value.y) && value.y >= 0 && value.y < core.H &&
    ["up", "down", "left", "right"].includes(value.dir);
}

function applyBridgeSync(state) {
  if (!state || typeof state !== "object" || !validBridgePosition(state.position) ||
      !Number.isInteger(state.day) || state.day < 1 || state.day > 100000 ||
      !Number.isInteger(state.seeds) || state.seeds < 0 ||
      !Number.isInteger(state.harvested) || state.harvested < 0 ||
      typeof state.irrigation !== "boolean" ||
      typeof state.warungStaffed !== "boolean" ||
      !Array.isArray(state.canonicalPlots) || state.canonicalPlots.length > 48) return;
  const canonicalPlots = [];
  const seen = new Set();
  for (const plot of state.canonicalPlots) {
    if (!plot || !Number.isInteger(plot.x) || plot.x < 3 || plot.x > 10 ||
        !Number.isInteger(plot.y) || plot.y < 8 || plot.y > 13 ||
        !Number.isInteger(plot.stage) || plot.stage < -1 || plot.stage > 3 ||
        typeof plot.watered !== "boolean" ||
        (plot.harvests !== undefined && (!Number.isInteger(plot.harvests) || plot.harvests < 0 || plot.harvests > 3))) return;
    const key = plot.x + "," + plot.y;
    if (seen.has(key)) return;
    seen.add(key);
    canonicalPlots.push({ x: plot.x, y: plot.y, stage: plot.stage, watered: plot.watered, harvests: plot.harvests || 0 });
  }
  const nextCoreDirection = directionToCore(state.position.dir);
  if (!nextCoreDirection) return;
  // Older saves can contain a syntactically valid coordinate inside the river.
  // Recover those to the nearest walkable tile so movement can resume.
  const restoredPosition = core.nearestWalkable(state.position.x, state.position.y);
  const nextX = Math.floor(restoredPosition.x);
  const nextY = Math.floor(restoredPosition.y);
  const sameCell = s.x === nextX && s.y === nextY && s.dir === nextCoreDirection;
  s = core.withFarm(s, canonicalPlots);
  s = Object.assign({}, s, {
    x: nextX,
    y: nextY,
    dir: nextCoreDirection,
    day: state.day,
    seeds: state.seeds,
    harvest: state.harvested,
    irrigation: state.irrigation,
    warungStaffed: state.warungStaffed,
    message: ""
  });
  if (!sameCell || (!held && !padDir && !queue.length)) {
    pos = { x: restoredPosition.x, y: restoredPosition.y };
    follow(true);
  }
  if(Array.isArray(state.residents)){
    scheduledResidents=state.residents;
    if(!motionLoad)motionLoad=loadMotion().catch(()=>postToParent("blocked",{message:"Gerak karakter belum bisa dimuat."}));
    else syncWalkers();
  }
  rodSelected = state.tool === "fishing_rod";
  if (typeof state.tool === "string") $("tool").value = state.tool === "hoe" || state.tool === "water" ? state.tool : "hand";
  refreshPslHud();
  if (!initialSyncResolved) {
    initialSyncResolved = true;
    resolveInitialSync();
  }
  // Persist a corrected legacy water coordinate back through the parent game.
  reportBridgePosition(true);
}

function waitForInitialBridgeSync() {
  if (initialSyncResolved) return Promise.resolve();
  return Promise.race([
    initialSyncPromise,
    new Promise(resolve => setTimeout(resolve, 1800))
  ]);
}

function requestParentAsset(group, path) {
  if (!EMBEDDED) return fetch("./assets/" + group + "/" + path, { credentials: "omit", redirect: "error" });
  return new Promise((resolve, reject) => {
    const requestId = String(++bridgeAssetSequence);
    const timer = setTimeout(() => {
      pendingBridgeAssets.delete(requestId);
      reject(new Error("Aset HD tidak merespons."));
    }, 20000);
    pendingBridgeAssets.set(requestId, { resolve, reject, timer });
    postToParent("asset-request", { requestId, group, path });
  });
}

function setBridgeMovement(direction, pressed) {
  const coreDirection = directionToCore(direction);
  if (!coreDirection) return;
  if (bridgeStepTimer) {
    clearTimeout(bridgeStepTimer);
    bridgeStepTimer = 0;
  }
  if (pressed) {
    cancel();
    keysDown.set("__hd-parent", coreDirection);
    held = coreDirection;
  } else {
    keysDown.delete("__hd-parent");
    held = Array.from(keysDown.values()).at(-1) || null;
    if (!held) reportBridgePosition(true);
  }
}

function handleBridgeMessage(event) {
  if (!EMBEDDED || event.source !== window.parent) return;
  const message = event.data;
  if (!message || message.channel !== HD_CHANNEL || typeof message.type !== "string") return;
  if (message.type === "asset-response") {
    if (typeof message.requestId !== "string") return;
    const pending = pendingBridgeAssets.get(message.requestId);
    if (!pending) return;
    pendingBridgeAssets.delete(message.requestId);
    clearTimeout(pending.timer);
    if (typeof message.error === "string" || !(message.bytes instanceof ArrayBuffer)) {
      pending.reject(new Error("Aset HD tidak dapat dimuat."));
      return;
    }
    const bytes = message.bytes;
    pending.resolve({ ok: true, arrayBuffer: async () => bytes });
  } else if (message.type === "sync") {
    applyBridgeSync(message.state);
  } else if (message.type === "input") {
    if (runtimePaused || !["up", "down", "left", "right"].includes(message.direction)) return;
    setBridgeMovement(message.direction, message.phase === "down");
  } else if (message.type === "step") {
    if (runtimePaused || !["up", "down", "left", "right"].includes(message.direction)) return;
    setBridgeMovement(message.direction, true);
    bridgeStepTimer = setTimeout(() => setBridgeMovement(message.direction, false), 245);
  } else if (message.type === "action") {
    if (!runtimePaused) facingAction();
  } else if (message.type === "tool") {
    $("tool").value = message.tool === "hoe" || message.tool === "water" ? message.tool : "hand";
  } else if (message.type === "run") {
    shift = message.enabled === true && !runtimePaused;
  } else if (message.type === "animate") {
    if(["hoe","water","harvest","seed","faucet","take","bala-bala","nasi-tutug","teh-hangat","kopi-hitam"].includes(message.key))
      actorGesture={key:message.key,started:performance.now()};
  } else if (message.type === "fishing") {
    actorGesture=null;
    fishingView = message.phase || message.outcome ? {...message, start:performance.now()} : null;
  } else if (message.type === "pause") {
    runtimePaused = message.paused === true;
    if (runtimePaused) {
      release();
      shift = false;
      reportBridgePosition(true);
    }
  }
}

window.addEventListener("message", handleBridgeMessage);
// The focused sandbox receives keyboard events instead of the parent window.
addEventListener("keydown", event => {
  if (!EMBEDDED || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (runtimePaused) {
    event.stopImmediatePropagation();
    if (fishingView?.phase && !event.repeat && ["e", "escape", " ", "enter"].includes(key)) {
      event.preventDefault();
      postToParent("fishing-input", {cancel:key === "escape"});
    }
  } else if (key === "e" && !event.repeat && !world.hidden) {
    event.preventDefault();
    event.stopImmediatePropagation();
    facingAction();
  }
}, true);
addEventListener("pointerdown", event => {
  if (runtimePaused) event.stopImmediatePropagation();
}, true);
// The parent supplies only scheduled field residents. Never infer identity from a portrait.
const motionFrames = new Map();
let motionLoad, scheduledResidents = [], walkers = [], actorGesture = null, currentPose = "";
async function loadMotion() {
  const response = await requestParentAsset("motion","index.json");
  const manifest = JSON.parse(new TextDecoder().decode(await response.arrayBuffer()));
  if (manifest.length !== 158 || new Set(manifest.map(r=>r.key)).size!==158) throw Error("Incomplete motion inventory");
  const loaded = new Map();
  for(let i=0;i<manifest.length;i+=8)await Promise.all(manifest.slice(i,i+8).map(async row=>{
    const bytes=await (await requestParentAsset("motion",row.key+".png")).arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
    if(digest!==row.sha256)throw Error("Motion digest mismatch");
    const image=await createImageBitmap(new Blob([bytes],{type:"image/png"}));
    loaded.set(row.key,{image,anchor:row.anchor});
  }));
  for(const [key,record] of loaded)motionFrames.set(key,record);
  syncWalkers();
}

// A cardinal step reserves the remaining segment, including both endpoints.
// The player can be anywhere between tiles, even on a long tap-to-walk route.
function nearStep(px,py,x,y,a,b) {
  const dx=Math.max(0,Math.min(x,a)-px,px-Math.max(x,a));
  const dy=Math.max(0,Math.min(y,b)-py,py-Math.max(y,b));
  return dx*dx+dy*dy < .25;
}
function residentBlocks(w,x,y) {
  const px=w.px??w.x,py=w.py??w.y;
  return nearStep(x,y,px,py,w.step?.x??px,w.step?.y??py);
}
function residentEdgeClear(actor,x,y,a,b) {
  if(nearStep(pos.x,pos.y,x,y,a,b))return false;
  if(walkers.some(w=>w!==actor && (residentBlocks(w,a,b) ||
    nearStep(w.px??w.x,w.py??w.y,x,y,a,b) ||
    (w.step && nearStep(w.step.x,w.step.y,x,y,a,b)))))return false;
  return !scheduledResidents.some(r=>r.id!==actor.id&&r.x===a&&r.y===b) &&
    staticSegment(feet(x,y),feet(a,b));
}
function syncWalkers() {
  if(!motionFrames.size)return;
  walkers=walkers.filter(w=>scheduledResidents.some(g=>g.id===w.id));
  for(const goal of scheduledResidents){
    let actor=walkers.find(w=>w.id===goal.id);
    if(!actor){
      const available=(x,y)=>!core.blocked(x,y)&&staticGroundAt(...feet(x,y))&&
        !nearStep(pos.x,pos.y,x,y,x,y)&&!walkers.some(w=>residentBlocks(w,x,y))&&
        !scheduledResidents.some(r=>r.id!==goal.id&&r.x===x&&r.y===y);
      const start=[[goal.x,goal.y],...Object.values(DIR).map(([dx,dy])=>[goal.x+dx,goal.y+dy])]
        .find(([x,y])=>available(x,y));
      if(!start)continue;
      actor={...goal,x:start[0],y:start[1],frame:1,route:[]};
      walkers.push(actor);
    }
    if(actor.goal?.x!==goal.x || actor.goal?.y!==goal.y){
      // Finish an in-flight step before routing to the new schedule location.
      actor.route=[];
      actor.retry=0;
    }
    actor.goal=goal;
  }
}
function staticSegment(a,b){
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
  for(let i=1;i<=count;i++)if(!staticGroundAt(a[0]+(b[0]-a[0])*i/count,a[1]+(b[1]-a[1])*i/count))return false;
  return true;
}
function atResidentGoal(w){return !w.step && w.x===w.goal.x && w.y===w.goal.y}
function residentAt(x,y){return walkers.find(w=>w.x===x&&w.y===y&&atResidentGoal(w))}
function occupiedByResident(x,y){
  return walkers.some(w=>residentBlocks(w,x/TILE-.5,(y-FOOT_OFFSET)/TILE-.5));
}
function beginResidentStep(w,dt){
  if(atResidentGoal(w)){w.dir=w.goal.dir;return}
  if((w.retry-=dt)>0)return;
  const edge=(x,y,a,b)=>residentEdgeClear(w,x,y,a,b);
  if(w.route.length){
    const [dx,dy]=DIR[w.route[0]];
    if(!edge(w.x,w.y,w.x+dx,w.y+dy))w.route=[];
  }
  if(!w.route.length){
    const {x,y}=w.goal;
    const occupant=walkers.find(o=>o!==w&&residentBlocks(o,x,y));
    if(!occupant && !nearStep(pos.x,pos.y,x,y,x,y)){
      w.route=core.route(w,[[x,y]],edge)??[];
    }else if(occupant && !occupant.step && occupant.goal.x===w.x && occupant.goal.y===w.y){
      // A direct exchange needs one free side tile before either actor can arrive.
      const side=Object.keys(DIR).find(dir=>{
        const [dx,dy]=DIR[dir], a=w.x+dx,b=w.y+dy;
        return !core.blocked(a,b)&&edge(w.x,w.y,a,b);
      });
      if(side)w.route=[side];
    }
    // A player or another resident may be standing in the only corridor.
    if(!w.route.length){w.retry=350;return}
  }
  const dir=w.route.shift(),[dx,dy]=DIR[dir];
  w.dir=directionFromCore(dir);
  w.step={x:w.x+dx,y:w.y+dy,elapsed:0};
}
function drawResidents(dt){
  return walkers.map((w,index)=>{
    if(!runtimePaused && !w.step)beginResidentStep(w,dt);
    if(w.step && !runtimePaused){
      const dest=w.step;
      dest.elapsed+=dt;
      const t=lowMotion.matches?1:Math.min(1,dest.elapsed/sharedActors.stepDuration);
      w.px=w.x+(dest.x-w.x)*t;w.py=w.y+(dest.y-w.y)*t;
      w.frame=t<.5?0:2;
      if(t===1){w.x=dest.x;w.y=dest.y;w.step=null;w.frame=1}
    }
    const [x,y]=feet(w.px??w.x,w.py??w.y);
    return {depth:y,order:500+index,draw:()=>{
      const {image,anchor:[fx,fy,height]}=motionFrames.get(w.id+"-"+w.dir+"-"+w.frame);
      const k=(BODY/2)/height;
      oval(ctx,x,y,7,2.6,"#40593230");
      ctx.drawImage(image,x-fx*k,y-fy*k,image.width*k,image.height*k);
    }};
  });
}

function drawPlayerMotion(x,y,now,active){
  currentPose="";
  if(!motionFrames.size)return false;
  const dir=directionFromCore(s.dir);
  let key,prop,offset,angle;
  if(fishingView?.phase){
    const pose=sharedFishing.fishingGeometry(bridgePosition(),fishingView.phase,now-fishingView.start,2);
    key="fish-"+dir+"-"+(pose.spriteFrame+1);
  }else if(actorGesture){
    const elapsed=now-actorGesture.started;
    const tool=actorGesture.key;
    const timings=sharedActors.farmTimings[tool];
    if(timings){
      const index=timings.findIndex(end=>elapsed<end);
      if(index<0||active||lowMotion.matches){actorGesture=null;return false}
      key=tool+"-"+dir+"-"+(index+1);
      if(tool!=="harvest"||index!==0){
        const [hx,hy]=sharedActors.farmHands[tool][index];
        prop="held-"+tool;
        offset=[dir==="left"?24-hx:hx,hy-(dir==="up"?2:0)];
        angle=(dir==="left"?-1:1)*(index-1)*(tool==="hoe"?.65:.25);
      }
    }else{
      const f=sharedActors.activityFrame({id:tool,started:actorGesture.started},now,lowMotion.matches,dir);
      if(!f){actorGesture=null;return false}
      const selection=sharedActors.a01QaActivity(f.key);
      key=selection.body;prop=selection.item;offset=selection.socket;
    }
  }
  const frame=motionFrames.get(key);
  if(!frame)return false;
  currentPose=key;
  ctx.save();
  oval(ctx,x,y,7,2.8,"#40593230");
  ctx.translate(x,y);
  ctx.scale(BODY/58,BODY/58);
  ctx.imageSmoothingEnabled=false;
  ctx.translate(-frame.anchor[0],-frame.anchor[1]);
  ctx.drawImage(frame.image,0,0);
  if(prop){
    const held=motionFrames.get(prop);
    ctx.translate(...offset);
    if(angle)ctx.rotate(angle);
    ctx.drawImage(held.image,-held.anchor[0],-held.anchor[1]);
  }
  ctx.restore();
  return true;
}
