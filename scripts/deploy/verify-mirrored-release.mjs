const [expectedSha, vercelUrl, serverUrl] = process.argv.slice(2);
if (!/^[a-f0-9]{40}$/.test(expectedSha ?? "") || !vercelUrl || !serverUrl) {
  console.error("Usage: node scripts/deploy/verify-mirrored-release.mjs <full-sha> <vercel-url> <server-7-url>");
  process.exit(1);
}

async function verify(target, baseUrl) {
  const base = new URL(baseUrl);
  if (base.username || base.password) throw new Error("URLs must not contain credentials");
  if (target === "Server 7") {
    if (base.origin !== "http://10.32.73.7:3002") throw new Error("Use the approved internal Server 7 HTTP origin");
  } else if (base.protocol !== "https:") {
    throw new Error("Vercel requires HTTPS");
  }
  const url = new URL("/api/game/roster-health", base);
  const response = await fetch(url, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Roster health returned HTTP ${response.status}`);
  const { ready, count, revision } = await response.json();
  if (ready !== true || count !== 248) throw new Error("Canonical roster is not ready");
  if (revision !== expectedSha) throw new Error("Release revision does not match the expected SHA");
  console.log(`PASS ${target}: ${expectedSha}, roster ready`);
}

const targets = [
  ["Vercel", vercelUrl],
  ["Server 7", serverUrl],
];
const results = await Promise.allSettled(targets.map(([target, url]) => verify(target, url)));
for (const [index, result] of results.entries()) {
  if (result.status === "rejected") {
    console.error(`FAIL ${targets[index][0]}: ${result.reason.message}`);
    process.exitCode = 1;
  }
}
