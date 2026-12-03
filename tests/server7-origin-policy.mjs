import test from "node:test";
import assert from "node:assert/strict";
import { validateTargets } from "../scripts/deploy/verify-mirrored-release.mjs";
const sha = "a".repeat(40);
// Synthetic RFC1918 address assembled from octets; never use the operational address in fixtures.
const approved = "http://" + [192,168,254,254].join(".") + ":3002";
const alternate = "http://" + [192,168,254,253].join(".") + ":3002";
const vercel = "https://example.invalid/game";
test("accepts matching HTTP origin and HTTPS Vercel", () => {
  const targets = validateTargets(sha, vercel, approved + "/game", approved);
  assert.equal(targets[1][1].origin, approved);
});
test("rejects missing or mismatched local origin", () => {
  for (const value of [undefined, alternate]) assert.throws(() => validateTargets(sha, vercel, approved, value));
});
test("rejects non-private, HTTPS, wrong port, path or credential-bearing approved origin", () => {
  for (const value of ["http://example.invalid:3002", approved.replace("http:", "https:"), approved.replace("3002", "3003"), approved + "/game", approved.replace("http://", "http://user:pass@")]) {
    assert.throws(() => validateTargets(sha, vercel, approved, value));
  }
});
test("rejects HTTP Vercel, invalid SHA and credentials in either target", () => {
  assert.throws(() => validateTargets(sha, vercel.replace("https:", "http:"), approved, approved));
  assert.throws(() => validateTargets("bad", vercel, approved, approved));
  assert.throws(() => validateTargets(sha, vercel.replace("https://", "https://user:pass@"), approved, approved));
  assert.throws(() => validateTargets(sha, vercel, approved.replace("http://", "http://user:pass@"), approved));
});
