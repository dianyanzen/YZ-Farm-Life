import { pathToFileURL } from "node:url";

export function validateTargets(expectedSha, vercelUrl, serverUrl, configuredOrigin) {
  if (!/^[a-f0-9]{40}$/.test(expectedSha ?? "") || !vercelUrl || !serverUrl) {
    throw new Error("Usage: node scripts/deploy/verify-mirrored-release.mjs <full-sha> <vercel-url> <server-7-url>");
  }
  if (!configuredOrigin) throw new Error("Set YZ_SERVER7_ORIGIN in the local protected environment");
  const approved = new URL(configuredOrigin);
  const octets = approved.hostname.split(".").map(Number);
  const privateIPv4 = /^\d+\.\d+\.\d+\.\d+$/.test(approved.hostname) &&
    octets.length === 4 && octets.every(n => Number.isInteger(n) && n >= 0 && n <= 255) &&
    (octets[0] === 10 || (octets[0] === 192 && octets[1] === 168) ||
      (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31));
  if (approved.protocol !== "http:" || approved.port !== "3002" || !privateIPv4 ||
      approved.username || approved.password || approved.pathname !== "/" || approved.search || approved.hash) {
    throw new Error("YZ_SERVER7_ORIGIN must be the approved private IPv4 HTTP origin on port 3002");
  }
  const server = new URL(serverUrl);
  const vercel = new URL(vercelUrl);
  for (const url of [server, vercel]) {
    if (url.username || url.password) throw new Error("URLs must not contain credentials");
  }
  if (server.origin !== approved.origin) throw new Error("Use the approved internal Server 7 HTTP origin");
  if (vercel.protocol !== "https:") throw new Error("Vercel requires HTTPS");
  return [["Vercel", vercel], ["Server 7", server]];
}

async function verify(target, base, expectedSha) {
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

async function main() {
  const [expectedSha, vercelUrl, serverUrl] = process.argv.slice(2);
  let targets;
  try {
    targets = validateTargets(expectedSha, vercelUrl, serverUrl, process.env.YZ_SERVER7_ORIGIN);
  } catch {
    console.error("Invalid release targets or missing YZ_SERVER7_ORIGIN; verify local configuration and arguments.");
    process.exitCode = 1;
    return;
  }
  const results = await Promise.allSettled(targets.map(([target, url]) => verify(target, url, expectedSha)));
  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      console.error(`FAIL ${targets[index][0]}: ${result.reason.message}`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
