import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Cross-platform test runner for the compiled audit CLI tests.
 * Compiles nothing itself: `npm run test` / `npm run audit:test` run
 * `audit:build` first, then this script spawns `node --test` on every
 * `*.test.js` file emitted to packages/audit-cli/dist/test.
 */
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "..");
const testDirectory = path.join(repoRoot, "packages", "audit-cli", "dist-test", "test");

if (!existsSync(testDirectory)) {
  console.error("Compiled tests not found. Run `npm run audit:build` first.");
  process.exit(1);
}

const testFiles = readdirSync(testDirectory)
  .filter((entry) => entry.endsWith(".test.js"))
  .sort()
  .map((entry) => path.join(testDirectory, entry));

if (testFiles.length === 0) {
  console.error("No compiled *.test.js files found in packages/audit-cli/dist-test/test.");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...testFiles], {
  cwd: repoRoot,
  stdio: "inherit",
});

if (result.error) {
  console.error(`Failed to start node --test: ${result.error.message}`);
  process.exit(1);
}

process.exit(result.status ?? 1);
