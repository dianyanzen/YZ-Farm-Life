import "./game-world-projection.mjs";
import "./game-farm-projection.mjs";
import "./game-hd-farm-shared.mjs";
import "./game-hd-farm-assets.mjs";
import assert from "node:assert/strict";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `export * from "./src/lib/game/model";
      export { planTapRoute } from "./src/lib/game/tap-navigation";`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const model = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
const { WORLD, areaBlocked, isRiverWaterTile, movePlayer, newGame, planTapRoute, routeBarrierAt } = model;
const stateAt = (location, x, y) => ({ ...newGame(), location, player: {x, y, dir: "down"} });
const positions = state => [state.player.x, state.player.y];

// The painted south fence ends at tiles 18–19, where the authored gate
// currently represents a closed route. Both fence runs and the gate block movement.
for (let x = 1; x < WORLD.width - 1; x++) {
  const state = stateAt("field", x, WORLD.height - 2);
  assert.equal(areaBlocked("field", x, WORLD.height - 1, state), true, "south boundary at tile " + x);
  assert.deepEqual(positions(movePlayer(state, "down")), positions(state), "movement cannot cross the south boundary");
}
for (const x of [18, 19]) {
  assert.equal(routeBarrierAt("field", x, 15)?.id, "field_selatan");
  const plan = planTapRoute(stateAt("field", x, 14), x, 15);
  assert.equal(plan?.interact, true, "the closed gate remains inspectable");
  assert.equal(plan?.exit, null);
}

const riverRow = 12;
const wetTiles = Array.from({length: WORLD.width}, (_, x) => x).filter(x => isRiverWaterTile(x, riverRow));
assert.ok(wetTiles.length >= 2);
const west = wetTiles[0] - 1;
const east = wetTiles.at(-1) + 1;
const river = stateAt("sungai", west, riverRow);
assert.equal(areaBlocked("sungai", west, riverRow, river), false);
assert.deepEqual(positions(movePlayer(river, "right")), positions(river), "ordinary walking stops at the riverbank");
assert.equal(planTapRoute(river, wetTiles[0], riverRow), null, "without a fishing rod the river is not a tap destination");

const crossing = planTapRoute(river, east, riverRow);
assert.ok(crossing?.steps.length, "the opposite bank is reachable");
let walker = river;
const visited = [];
for (const direction of crossing.steps) {
  const next = movePlayer(walker, direction);
  assert.notDeepEqual(positions(next), positions(walker), "each planned step is traversable by actual movement");
  assert.equal(isRiverWaterTile(next.player.x, next.player.y), false);
  visited.push(next.player);
  walker = next;
}
assert.deepEqual(positions(walker), [east, riverRow]);
assert.ok(visited.some(tile => tile.y === 13 && wetTiles.includes(tile.x)), "the route crosses via the playable bridge row");
console.log("PASS: south fence and closed gate collision, riverbank movement, and tap path over the bridge");
