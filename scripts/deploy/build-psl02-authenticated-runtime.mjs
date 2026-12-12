// Keep the public Tester package build and authenticated-game candidate isolated in a fresh temp directory.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const scratch = mkdtempSync(join(tmpdir(), "yz-psl02-authenticated-"));
const output = join(scratch, "optimized-package");
const commonEnv = { ...process.env };
try {
  execFileSync(process.execPath, [resolve("scripts/deploy/build-psl02-optimized-tester.mjs")], {
    stdio: "inherit",
    timeout: 600000,
    env: { ...commonEnv, YZ_PSL02_OUTPUT: output },
  });
  execFileSync(process.execPath, [resolve("scripts/deploy/build-psl02-game-runtime.mjs")], {
    stdio: "inherit",
    timeout: 600000,
    env: { ...commonEnv, YZ_PSL02_GAME_RUNTIME_INPUT: join(output, "lab/psl02") },
  });
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
