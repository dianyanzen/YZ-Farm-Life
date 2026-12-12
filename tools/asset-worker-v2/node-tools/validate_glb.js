"use strict";

const fs = require("node:fs");
const path = require("node:path");
const validator = require("gltf-validator");

async function main() {
  const args = process.argv.slice(2);
  const value = (name) => {
    const index = args.indexOf(name);
    return index < 0 ? null : args[index + 1];
  };
  const glbPath = value("--glb");
  const reportPath = value("--report");
  if (!glbPath || !reportPath) throw new Error("Usage: node validate_glb.js --glb FILE.glb --report report.json");
  const bytes = fs.readFileSync(glbPath);
  const report = await validator.validateBytes(new Uint8Array(bytes), {
    uri: path.basename(glbPath),
    format: "binary",
    maxIssues: 5000,
  });
  const output = {
    status: report.issues.numErrors === 0 ? "PASS_TECHNICAL_GLTF_VALIDATION" : "FAIL_GLTF_ERRORS",
    glb: path.resolve(glbPath),
    fileBytes: bytes.byteLength,
    validatorVersion: require("gltf-validator/package.json").version,
    issues: report.issues,
    asset: report.info,
  };
  fs.mkdirSync(path.dirname(path.resolve(reportPath)), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(output, null, 2) + "\n");
  console.log(JSON.stringify(output, null, 2));
  if (report.issues.numErrors > 0) process.exitCode = 2;
}

main().catch((error) => {
  console.error(error.stack || String(error));
  process.exitCode = 1;
});
