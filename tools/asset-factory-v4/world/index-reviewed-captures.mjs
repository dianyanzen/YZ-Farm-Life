import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(process.argv[2] ?? "../YZ-V4-Runtime-Evidence-20261212");
const sets = [["baseline-verified", "baseline"], ["candidate-native", "candidate"]];
const files = ["desktop-gameplay.png", "desktop-full-map.png", "mobile-gameplay.png", "mobile-full-map.png"];
const captures = [];
for (const [folder, repoName] of sets) {
  const report = JSON.parse(fs.readFileSync(path.join(root, folder, "runtime-report.json"), "utf8"));
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, folder, file));
    captures.push({evidenceId: `${repoName}-${file.replace(".png", "")}`, repositoryPath: `docs/3d/evidence/v4/${repoName}/${file}`, sha256: createHash("sha256").update(source).digest("hex"), dimensions: [source.readUInt32BE(16), source.readUInt32BE(20)], bytes: source.length, capturedUtc: report.capturedUtc, build: report.viewports[0].initial.build, inspectedBy: "Codex world-audit visual inspection", reviewDate: "2026-12-12", ownerApproved: false});
  }
}
const result = {schemaVersion: 1, reviewedCaptures: captures, limits: ["These hashes identify actually viewed baseline-verified and candidate-native captures.", "Candidate-native precedes the responsive save-button fix and later motion review; it must not be relabeled as the final corrected build.", "Both builds reported sourceDirty=true; exact renderer/adapter/sprite hashes are retained in build metadata.", "Mobile results are browser viewport emulation, not physical-device performance."]};
fs.writeFileSync(new URL("./evidence/reviewed-captures.json", import.meta.url), JSON.stringify(result, null, 2) + "\n");
console.log(`Indexed ${captures.length} actually reviewed captures.`);
