import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

// Real route modules, Web Request/Response, in-memory PostgREST contract double.
const origin = "https://game.example";
const uid = "fixture-user";
const oldRevision = "2026-11-28T00:00:00.000Z";
let row = null;
let pauseRead = null;
let authenticated = true;
function table() {
  let operation = "read", payload, filters = [];
  const builder = {
    select() { return this; },
    eq(key, value) { filters.push([key, value]); return this; },
    insert(value) { operation = "insert"; payload = value; return this; },
    update(value) { operation = "update"; payload = value; return this; },
    async maybeSingle() { return execute(); },
    async single() { return execute(); },
  };
  async function execute() {
    if (operation === "insert") {
      if (row) return { data: null, error: { code: "23505" } };
      row = { ...payload };
      return { data: { updated_at: row.updated_at }, error: null };
    }
    const matches = row && filters.every(([key, value]) => row[key] === value);
    if (!matches) return { data: null, error: null };
    if (operation === "update") row = { ...row, ...payload };
    const data = { ...row };
    if (operation === "read" && pauseRead) {
      const wait = pauseRead;
      pauseRead = null;
      await wait();
    }
    return { data, error: null };
  }
  return builder;
}
const db = {
  auth: { async getUser() { return { data: { user: authenticated ? { id: uid } : null }, error: null }; } },
  from(name) { assert.equal(name, "yz_game_saves"); return table(); },
};
const modules = new Map();
function load(path) {
  if (modules.has(path)) return modules.get(path);
  const compiled = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const testModule = { exports: {} };
  const require = name => {
    if (name === "next/server") return { NextResponse: Response };
    if (name === "@/lib/supabase/server") return { createClient: async () => db };
    if (name === "@/lib/game/model") return { newGame: () => ({ version: 1, day: 1 }), safeLoad: v => v?.version === 1 ? v : null };
    if (name.startsWith("@/lib/game/")) return load("src/lib/game/" + name.split("/").at(-1) + ".ts");
    throw Error("Unexpected import " + name);
  };
  vm.runInNewContext(compiled, { exports: testModule.exports, module: testModule, require, console, Request, Response,
    TextEncoder, TextDecoder, URL, Date, process: { env: { YZ_GAME_PUBLIC_ORIGIN: origin } } });
  modules.set(path, testModule.exports);
  return testModule.exports;
}
const { PUT, POST } = load("src/app/api/game/save/route.ts");
const { readBoundedGameJson } = load("src/lib/game/bounded-json.ts");
function request(method, body, headers = {}) {
  return new Request(origin + "/api/game/save", { method, headers: { origin, "content-type": "application/json", ...headers }, body });
}
const save = (rev, day = 7) => request("PUT", JSON.stringify({ data: { version: 1, day }, expectedUpdatedAt: rev }));
const reset = () => request("POST");
const seed = () => { row = { user_id: uid, data: { version: 1, day: 5 }, updated_at: oldRevision }; };

assert.equal((await PUT(request("PUT", "{}", { origin: "https://other.example" }))).status, 403);
assert.equal((await PUT(request("PUT", "{}", { "content-type": "application/json-invalid" }))).status, 415);
authenticated = false;
assert.equal((await PUT(save(null))).status, 401);
assert.equal((await POST(reset())).status, 401);
authenticated = true;
assert.equal((await PUT(request("PUT", "{"))).status, 400);
assert.equal((await PUT(request("PUT", "x", { "content-length": "140001" }))).status, 413);
let canceled = false;
const oversized = new Request(origin, { method: "PUT", duplex: "half",
  body: new ReadableStream({ pull(c) { c.enqueue(new Uint8Array(70001)); }, cancel() { canceled = true; } }) });
assert.equal((await readBoundedGameJson(oversized, 140000)).status, 413);
assert.equal(canceled, true);
const bytes = new TextEncoder().encode('"é"');
const split = new Request(origin, { method: "PUT", duplex: "half", body: new ReadableStream({
  start(c) { c.enqueue(bytes.slice(0, 2)); c.enqueue(bytes.slice(2)); c.close(); },
}) });
assert.equal((await readBoundedGameJson(split, bytes.length)).value, "é");
assert.equal((await readBoundedGameJson(request("PUT", '"é"'), 3)).status, 413);
assert.equal((await readBoundedGameJson(request("PUT", new Uint8Array([0xff])), 10)).status, 400);
assert.equal((await readBoundedGameJson(request("PUT", "{}", { "content-length": "-1" }), 10)).status, 400);

// A PUT succeeds while reset is suspended after reading the old revision.
seed();
let resume, reached;
const waiting = new Promise(resolve => { reached = resolve; });
pauseRead = () => new Promise(resolve => { resume = resolve; reached(); });
const pending = POST(reset());
await waiting;
const saved = await PUT(save(oldRevision));
assert.equal(saved.status, 200);
const newer = row.updated_at;
resume();
assert.equal((await pending).status, 409);
assert.equal(row.data.day, 7);
assert.equal(row.updated_at, newer);

// Two simultaneous resets cannot both commit the same baseline.
seed();
const both = await Promise.all([POST(reset()), POST(reset())]);
assert.deepEqual(both.map(r => r.status).sort(), [200, 409]);
assert.equal(row.data.day, 1);
assert.ok(Date.parse(row.updated_at) > Date.parse(oldRevision));
assert.equal((await PUT(save(oldRevision))).status, 409);
row = null;
assert.equal((await POST(reset())).status, 200);
assert.equal(row.data.day, 1);
assert.equal((await PUT(save(null))).status, 409);
console.log("PASS: save API origin/auth, media type, bounded UTF-8 body, reset CAS and stale save contract (mock DB)");
