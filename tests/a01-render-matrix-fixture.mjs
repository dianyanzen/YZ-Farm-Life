import { a01RuntimeQaAssets } from "../src/lib/game/a01-runtime-qa";
import { activityAssets } from "../src/lib/game/character-activities";
import { drawWorld } from "../src/lib/game/draw-world";
import { newGame } from "../src/lib/game/model";

// Inject deterministic field frames into the real renderers. Gameplay input
// and save coverage are exercised separately by the starter-room browser test.
export async function exerciseA01RenderMatrix(engine) {
  const host = document.getElementById("root");
  host.style.width = "min(100vw, 900px)";
  host.style.height = "min(75vh, 600px)";
  const canvas = document.createElement("canvas");
  const state = { ...newGame(), location: "field" };
  const position = { ...state.player, dir: "down" };
  const base = { state, position, camera: position, plots: state.plots, pose: null, ambient: 1, running: false, reducedMotion: false };
  const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  let draw;
  let adapter;
  if (engine === "phaser") {
    const { mountPhaserWorld } = await import("../src/lib/game/phaser-world");
    adapter = await mountPhaserWorld(host);
    draw = frame => adapter.draw(frame);
  } else {
    canvas.width = 300;
    canvas.height = 200;
    host.append(canvas);
    const assets = { ...activityAssets, ...a01RuntimeQaAssets() };
    const entries = await Promise.all(Object.entries(assets).map(async ([key, url]) => {
      const image = new Image();
      image.src = url.startsWith("/") ? url : "/game/assets/" + url;
      await image.decode();
      return [key, image];
    }));
    const art = { activityAssets: Object.fromEntries(entries) };
    draw = f => drawWorld(canvas, f.state, art, f.position, f.pose, f.running,
      f.action, f.camera, f.ambient, f.plots, f.weight, undefined, f.fishing, f.activity);
  }
  const cases = [
    ["basic-down-1", {}],
    ["walk-down-2", { pose: 2 }],
    ["run-down-2", { pose: 2, running: true }],
    ["weight-down-1", { weight: { row: 0, column: 1, shiftX: 0, shiftY: 1 } }],
    ...["hoe", "seed", "water", "harvest"].map(tool => [
      tool + "-down-2", { action: { use: { tool, origin: position, target: position, before: state.plots }, frame: 1, effect: 0 } },
    ]),
    ["fish-down-1", { state: { ...state, location: "sungai" }, fishing: { session: { phase: "casting", elapsed: 0 } } }],
    ["faucet-down-2", { activity: { key: "faucet-2" } }],
    ["take-down-2", { activity: { key: "take-2" } }],
    ["legacy:sit-2", { activity: { key: "sit-2" } }],
    ["sleep-down-2", { activity: { key: "sleep-2" } }],
    ["eat-down-3", { activity: { key: "bala-bala-3" } }],
    ["drink-down-3", { activity: { key: "kopi-hitam-3" } }],
  ];
  try {
    for (const [expected, overrides] of cases) {
      window.__a01Drawn.clear();
      draw({ ...base, ...overrides });
      await paint();
      if (!window.__a01Drawn.has(expected)) throw new Error(`${engine} did not render ${expected}: ${[...window.__a01Drawn]}`);
    }
    return cases.map(([key]) => key);
  } finally {
    adapter?.destroy();
  }
}
