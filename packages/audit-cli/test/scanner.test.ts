import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { scanRepository, ScanError } from "../src/scanner.js";
import { createFixture, type Fixture } from "./helpers.js";

describe("scanner", () => {
  const fixtures: Fixture[] = [];
  after(() => {
    for (const fixture of fixtures) fixture.cleanup();
  });

  it("skips dependencies, build output, reports, the CLI package, lock files and binaries", () => {
    const fixture = createFixture({
      "package.json": "{}\n",
      "src/app/page.tsx": "export default function Page() { return null; }\n",
      "src/app/binary.bin": Buffer.from([0, 1, 2, 3, 0, 255]),
      "node_modules/pkg/index.js": "module.exports = 1;\n",
      ".next/server/page.js": "console.log('built');\n",
      "dist/out.js": "console.log('built');\n",
      "out/out.js": "console.log('built');\n",
      "coverage/lcov.info": "TN:\n",
      "reports/audit-report.json": "{}\n",
      "dist-tiers/free-lite/src/app/page.tsx": "export default function Page() { return null; }\n",
      "qa-screenshots/qa-metrics.json": "{}\n",
      "packages/audit-cli/src/cli.ts": "export {};\n",
      "package-lock.json": "{}\n",
      "yarn.lock": "# yarn\n",
      "tsconfig.tsbuildinfo": "{}\n",
      "src/app/page.js.map": "{}\n",
    });
    fixtures.push(fixture);

    const context = scanRepository(fixture.root);
    const paths = context.files.map((file) => file.path);
    assert.deepEqual(paths, ["package.json", "src/app/page.tsx"]);
  });

  it("returns files in deterministic sorted order", () => {
    const fixture = createFixture({
      "src/zeta.ts": "export const z = 1;\n",
      "src/alpha.ts": "export const a = 1;\n",
      "src/nested/beta.ts": "export const b = 1;\n",
      "README.md": "# Demo\n",
    });
    fixtures.push(fixture);

    const first = scanRepository(fixture.root).files.map((file) => file.path);
    const second = scanRepository(fixture.root).files.map((file) => file.path);
    assert.deepEqual(first, ["README.md", "src/alpha.ts", "src/nested/beta.ts", "src/zeta.ts"]);
    assert.deepEqual(second, first);
  });

  it("throws ScanError for missing roots and files", () => {
    const fixture = createFixture({ "README.md": "hello\n" });
    fixtures.push(fixture);
    assert.throws(() => scanRepository(path.join(fixture.root, "missing")), ScanError);
    assert.throws(() => scanRepository(path.join(fixture.root, "README.md")), ScanError);
  });

  it("normalizes relative paths to forward slashes and lowercases extensions", () => {
    const fixture = createFixture({ "SRC/App.TSX": "export {};\n" });
    fixtures.push(fixture);
    const [file] = scanRepository(fixture.root).files;
    assert.ok(file);
    assert.equal(file.path, "SRC/App.TSX");
    assert.equal(file.ext, ".tsx");
    assert.equal(file.base, "App.TSX");
  });

  it("reads buffered env files but never crashes on binary files", () => {
    const fixture = createFixture({
      ".env": "API_KEY=abc\n",
      "assets/pixel.png": Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0]),
    });
    fixtures.push(fixture);
    const files = scanRepository(fixture.root).files;
    assert.equal(files.length, 1);
    assert.equal(files[0]?.path, ".env");
    assert.equal(fs.existsSync(path.join(fixture.root, "assets", "pixel.png")), true);
  });
});
