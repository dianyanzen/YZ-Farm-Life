import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync("src/app/api/game/character-bible/[id]/route.ts", "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
let user = null, reads = 0;
const env = {};
const testModule = { exports: {} };
const require = name => {
  if (name === "next/server") return { NextResponse: Response };
  if (name === "@/lib/supabase/server") return {
    createClient: async () => ({ auth: { getUser: async () => ({ data: { user }, error: null }) } }),
  };
  if (name === "@/lib/game/server-resident-data") return {
    loadGameResidentData: async () => {
      reads++;
      return { residents: [{ id: "A03" }], bibles: { A03: { approval: "draft", sections: {} } } };
    },
  };
  throw Error("Unexpected import " + name);
};
vm.runInNewContext(compiled, { module: testModule, exports: testModule.exports, require, process: { env } });
const get = id => testModule.exports.GET(new Request("https://game.example/api/game/character-bible/" + id),
  { params: Promise.resolve({ id }) });
assert.equal((await get("A03")).status, 401);
user = { id: "ordinary" };
assert.equal((await get("A03")).status, 403, "missing allowlist fails closed");
env.GAME_BIBLE_EDITOR_USER_IDS = " editor , another ";
assert.equal((await get("A03")).status, 403);
user = { id: "edit" };
assert.equal((await get("A03")).status, 403, "partial IDs are not accepted");
assert.equal(reads, 0, "unauthorized requests must not read private files");
user = { id: "editor" };
assert.equal((await get("A01")).status, 404);
assert.equal((await get("../private")).status, 404);
assert.equal(reads, 0);
const result = await get("A03");
assert.equal(result.status, 200);
assert.equal(result.headers.get("cache-control"), "private, no-store, max-age=0");
assert.equal((await result.json()).profile.approval, "draft");
assert.equal(reads, 1);
assert.equal((await get("A04")).status, 404);
console.log("PASS: legacy editorial route deny-by-default, exact allowlist and no-store (mock DB)");
