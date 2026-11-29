import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, readFileSync, realpathSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { assetHash } from "./asset-hash.mjs";
import { buildA01Review } from "./a01-review-data.mjs";
import { classifyDuplicates, summarizeGroups, fidelityState } from "./asset-preservation.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const json = name => JSON.parse(readFileSync(join(root, "game-assets/catalog", name)));
const inventory = json("asset-database.json");
const registry = json("atomic-assets.json");
const registered = [...registry.assets, ...registry.imports.flatMap(name => json(name).assets)];
const slots = json("motion-frame-plan.json").slots;
const reviews = new Map(json("visual-reviews.json").reviews.map(review => [review.path, review]));
const manifestByPath = new Map(registered.flatMap(asset =>
  [asset.sourceFile, asset.runtimeFile].map(path => [path, asset])));
const runAudit = name => JSON.parse(execFileSync(process.execPath, ["scripts/game-assets/" + name], {
  cwd: root, encoding: "utf8"
}));
const audit = runAudit("audit-atomic-assets.mjs");
const motion = runAudit("audit-motion-frames.mjs");
const validated = new Map(motion.valid.map(frame => [frame.assetId, frame]));
const duplicates = new Map(motion.pixelDuplicates.map(frame => [frame.assetId, frame.duplicateOf]));
const duplicateGroups = classifyDuplicates(inventory, registered);
const duplicateByPath = new Map(duplicateGroups.flatMap(group => group.members.map(member => [member.path, group.status])));
const graph = inventory.rows.map(row => {
  const record = Object.fromEntries(inventory.columns.map((column, i) => [column, row[i]]));
  const asset = manifestByPath.get(record.path);
  const usage = asset
    ? record.path === asset.sourceFile ? "master"
      : asset.status === "candidate-runtime-inactive" ? "inactive runtime candidate"
      : record.path.startsWith("public/game/atlas/") ? "reference gallery" : "gameplay"
    : "dependency unverified";
  const review = reviews.get(record.path);
  const actualHash = review ? assetHash(root, record.path) : null;
  const current = review && actualHash === review.sha256;
  return { ...record, ...asset, usage,
    visual: review ? current ? review.visual : "review outdated" : "review evidence not linked",
    review, fidelity: fidelityState(record.path === asset?.sourceFile ? asset : undefined, review, actualHash, assetHash(root, review?.fidelity?.originalPath)),
    duplicateOwnership: duplicateByPath.get(record.path) ?? "NO_EXACT_DUPLICATE_GROUP",
    atomic: asset ? "registered candidate" : "unverified", retention: current ? review.retention : "pending",
    references: [{ type: "generated catalog", path: "game-assets/catalog/asset-database.json" },
      ...(asset?.consumers ?? []).map(name => ({ type: "declared consumer", name }))] };
});
const files = new Map();
function register(path) {
  if (!path?.endsWith(".png") || !existsSync(join(root, path))) return null;
  const actual = realpathSync(join(root, path));
  const within = relative(realpathSync(root), actual);
  if (within.startsWith("..") || isAbsolute(within)) return null;
  if (!files.has(path)) files.set(path, { actual, url: "/png/" + files.size });
  return files.get(path).url;
}
for (const asset of graph) {
  asset.preview = register(asset.path);
  asset.masterPreview = register(asset.sourceFile);
  asset.runtimePreview = register(asset.runtimeFile);
  asset.beforePreview = register(asset.candidateFor);
}
for (const slot of slots) {
  slot.preview = register(slot.runtimeFile);
  slot.validation = validated.get(slot.assetId) ?? null;
  slot.duplicateOf = duplicates.get(slot.assetId) ?? null;
}
const a01 = buildA01Review({
  plan: json("yanzen-identity-v2-plan.json"),
  intake: json("yanzen-a01-production-intake.json"),
  consumables: json("yanzen-a01-consumables-plan.json"),
  batches: [json("yanzen-identity-v2-batch-001.json"),json("yanzen-identity-v2-batch-003.json")],
  hash: path => assetHash(root,path), preview: register,
});
// Bind served A01 bytes to the same snapshot that produced the review hashes.
const reviewImages = new Map(a01.rows.flatMap(row =>
  [row.candidate, ...row.references, row.legacy].filter(item => item?.preview && item.sha256)
    .map(item => [item.preview, item.sha256])));
const payload = { graph, slots, legacy: audit.findings, stats: inventory.stats, duplicateSummary: summarizeGroups(duplicateGroups) };
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(payload, null, 2));
} else {
  const images = new Map([...files.values()].map(({ actual, url }) => [url, actual]));
  const html = readFileSync(new URL("./asset-studio.html", import.meta.url));
  const a01Html = readFileSync(new URL("./a01-review.html", import.meta.url));
  const server = createServer((request, response) => {
    const reply = (type, body) => { response.setHeader("Content-Type", type); response.end(body); };
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (request.method === "GET" && request.headers.host === "127.0.0.1:" + server.address().port) {
      if (request.url === "/") return reply("text/html; charset=utf-8", html);
      if (request.url === "/data") return reply("application/json", JSON.stringify(payload));
      if (request.url === "/a01-review") return reply("text/html; charset=utf-8", a01Html);
      if (request.url === "/a01-data") return reply("application/json", JSON.stringify(a01));
      const file = images.get(request.url);
      if (file) {
        if (reviewImages.has(request.url)) {
          try {
            const bytes = readFileSync(file);
            if (createHash("sha256").update(bytes).digest("hex") !== reviewImages.get(request.url)) {
              response.writeHead(409).end("Asset changed; restart Studio");
              return;
            }
            response.setHeader("Cache-Control","no-store");
            return reply("image/png", bytes);
          } catch { response.writeHead(404).end(); return; }
        }
        response.setHeader("Content-Type", "image/png");
        createReadStream(file).on("error", () => response.destroy()).pipe(response);
        return;
      }
    }
    response.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1", () => console.log("http://127.0.0.1:" + server.address().port));
}
