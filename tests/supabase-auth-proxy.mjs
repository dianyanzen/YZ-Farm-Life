import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const loopback = "http://127.0.0.1:3002";
const lan = "http://192.168.254.254:3002";
const env = {
  YZ_GAME_PUBLIC_ORIGIN: loopback,
  YZ_GAME_ALLOWED_ORIGINS: lan,
  SUPABASE_URL_INTERNAL: "http://supabase.internal:32548",
};
let upstreamCalls = [];
let upstreamResponse = Response.json({ id: "synthetic-user" }, {
  headers: { "set-cookie": "internal=must-not-leak", "x-request-id": "fixture-request" },
});

function compile(path, requireMap = {}) {
  const source = readFileSync(path, "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const testModule = { exports: {} };
  const sandbox = {
    exports: testModule.exports,
    module: testModule,
    require(name) {
      if (Object.hasOwn(requireMap, name)) return requireMap[name];
      throw new Error("Unexpected import " + name);
    },
    process: { env },
    URL, Request, Response, Headers, TextEncoder, TextDecoder, Uint8Array, AbortSignal,
    fetch: async (url, options) => {
      upstreamCalls.push({ url: String(url), options });
      return upstreamResponse;
    },
  };
  vm.runInNewContext(js, sandbox, { filename: path });
  return testModule.exports;
}

const originModule = compile("src/lib/game/request-origin.ts");
const route = compile("src/app/supabase/[...path]/route.ts", {
  "@/lib/game/request-origin": originModule,
});
const signup = path => ({ params: Promise.resolve({ path: ["auth", "v1", path] }) });
const postSignup = (requestOrigin = lan, urlOrigin = lan, extraHeaders = {}, body = "{\"email\":\"qa@example.test\"}") => {
  const headers = new Headers({ apikey: "publishable-test-key", "content-type": "application/json", ...extraHeaders });
  if (requestOrigin !== null) headers.set("origin", requestOrigin);
  return new Request(`${urlOrigin}/supabase/auth/v1/signup`, { method: "POST", headers, body });
};

test("forwards an allowed LAN signup to private Supabase Auth without leaking cookies", async () => {
  upstreamCalls = [];
  upstreamResponse = Response.json({ id: "synthetic-user" }, {
    headers: { "set-cookie": "internal=must-not-leak", "x-request-id": "fixture-request" },
  });
  const response = await route.POST(postSignup(), signup("signup"));
  assert.equal(response.status, 200);
  assert.equal(upstreamCalls.length, 1);
  assert.equal(upstreamCalls[0].url, "http://supabase.internal:32548/auth/v1/signup");
  assert.equal(upstreamCalls[0].options.headers.get("origin"), lan);
  assert.equal(upstreamCalls[0].options.headers.get("cookie"), null);
  assert.equal(upstreamCalls[0].options.headers.get("apikey"), "publishable-test-key");
  assert.equal(response.headers.get("set-cookie"), null);
  assert.equal(response.headers.get("cache-control"), "private, no-store");

  const tokenRequest = new Request(`${lan}/supabase/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { origin: lan, apikey: "publishable-test-key", "content-type": "application/json" },
    body: "{\"email\":\"qa@example.test\",\"password\":\"synthetic-only\"}",
  });
  await route.POST(tokenRequest, signup("token"));
  assert.equal(upstreamCalls[1].url, "http://supabase.internal:32548/auth/v1/token?grant_type=password");
});

test("rejects foreign origins, missing write origins, and non-Auth routes", async () => {
  upstreamCalls = [];
  assert.equal((await route.POST(postSignup("https://attacker.example"), signup("signup"))).status, 403);
  assert.equal((await route.POST(postSignup(null), signup("signup"))).status, 403);
  assert.equal((await route.POST(postSignup(), signup("admin"))).status, 404);
  assert.equal(upstreamCalls.length, 0);
});

test("allows same-origin Auth reads by Referer and rejects unsupported methods", async () => {
  upstreamCalls = [];
  const request = new Request(`${lan}/supabase/auth/v1/user`, {
    headers: { referer: `${lan}/login`, "sec-fetch-site": "same-origin", apikey: "publishable-test-key" },
  });
  assert.equal((await route.GET(request, signup("user"))).status, 200);
  assert.equal(upstreamCalls[0].url, "http://supabase.internal:32548/auth/v1/user");
  assert.equal((await route.POST(postSignup(), signup("user"))).status, 405);
});

test("bounds Auth request bodies and does not forward redirect responses", async () => {
  upstreamCalls = [];
  const tooLarge = postSignup(lan, lan, {}, "x".repeat(256 * 1024 + 1));
  assert.equal((await route.POST(tooLarge, signup("signup"))).status, 413);
  assert.equal(upstreamCalls.length, 0);

  upstreamResponse = new Response(null, { status: 302, headers: { location: "http://supabase.internal/" } });
  const response = await route.POST(postSignup(), signup("signup"));
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("location"), null);
});
