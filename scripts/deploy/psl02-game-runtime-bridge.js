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

function reportBridgePosition(force = false) {
  if (!EMBEDDED) return;
  const position = bridgePosition();
  const key = [Math.floor(position.x), Math.floor(position.y), position.dir].join(",");
  if (!force && key === lastBridgeSnapshotKey) return;
  lastBridgeSnapshotKey = key;
  postToParent("snapshot", { snapshot: { position } });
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
  } else if (message.type === "fishing") {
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
addEventListener("keydown", event => {
  if (!EMBEDDED || event.repeat || event.target.matches("input,select,textarea,button")) return;
  if (event.key.toLowerCase() === "p") {
    event.preventDefault();
    postToParent("open-phone");
  }
});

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
