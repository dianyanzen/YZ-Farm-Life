import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const game=readFileSync("src/app/game/page.tsx","utf8");
assert.match(game,/readPrivateResidents/,"The authenticated HD game must fetch the validated canonical NPC roster");
assert.match(game,/residents=\{residents\}/,"The HD game must pass the roster to YZ Phone and dialogue");
for(const route of ["src/app/game/phaser/page.tsx","src/app/game/canvas/page.tsx"]){
 const source=readFileSync(route,"utf8");
 assert.match(source,/redirect\("\/game"\)/,"Retired renderers must return to the single HD runtime: "+route);
}
const server=readFileSync("src/lib/game/server-resident-data.ts","utf8");
assert.match(server,/YZ_GAME_RESIDENT_ROSTER_JSON/);
assert.match(server,/docker\?\?env\?\?publishedResidents/,"Docker first, sensitive branch snapshot second, legacy fallback last");
console.log("PASS: authenticated /game uses the canonical roster and retired renderer routes redirect to HD");
