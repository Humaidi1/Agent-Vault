import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { runAudit } from "../src/audit.js";
import {
  collectInlineIgnores,
  compileGlob,
  parseIgnoreConfig,
} from "../src/ignore.js";
import { ScanError } from "../src/scanner.js";
import { createFixture, type Fixture } from "./helpers.js";

describe("ignore config matching", () => {
  const fixtures: Fixture[] = [];
  after(() => {
    for (const fixture of fixtures) fixture.cleanup();
  });

  it("compiles dependency-free globs for files, folders and basenames", () => {
    assert.equal(compileGlob("src/legacy/**").regex.test("src/legacy/ui/Card.tsx"), true);
    assert.equal(compileGlob("src/legacy/**").regex.test("src/app/Card.tsx"), false);
    assert.equal(compileGlob("**/*.generated.tsx").regex.test("src/app/table.generated.tsx"), true);
    assert.equal(compileGlob("**/*.generated.tsx").regex.test("table.generated.tsx"), true);
    assert.equal(compileGlob("*.generated.tsx").matchBasename, true);
    assert.equal(compileGlob("*.generated.tsx").regex.test("table.generated.tsx"), true);
    assert.equal(compileGlob("src/app/?.tsx").regex.test("src/app/a.tsx"), true);
    assert.equal(compileGlob("src/app/?.tsx").regex.test("src/app/ab.tsx"), false);
  });

  it("ignores configured rules, files, globs and object entries", () => {
    const fixture = createFixture({
      "src/app/a.tsx": "// TODO: first\n",
      "src/app/b.tsx": "// TODO: second\n// FIXME: second\n",
      "src/generated/c.tsx": "// TODO: generated\n",
      "src/app/clean.ts": "export const answer = 42;\n",
      "agentvault.audit.json": JSON.stringify({
        ignore: [
          { rule: "AV006", file: "src/app/a.tsx" },
          "src/generated/**",
        ],
      }),
    });
    fixtures.push(fixture);

    const report = runAudit(fixture.root);
    assert.equal(report.summary.total, 2);
    assert.equal(report.summary.warning, 2);
    assert.deepEqual(
      report.findings.map((finding) => [finding.file, finding.line]),
      [
        ["src/app/b.tsx", 1],
        ["src/app/b.tsx", 2],
      ],
    );
    assert.equal(report.rules.find((rule) => rule.code === "AV006")?.count, 2);
  });

  it("supports allowlist/allow entries, disabled rules, code scoping and regex-free globs", () => {
    const fixture = createFixture({
      "src/app/bad.tsx": 'export const color = "#ff0000"; // TODO: fix\n',
      "src/app/other.tsx": "// FIXME: other\n",
      "agentvault.audit.json": JSON.stringify({
        allowlist: ["AV006"],
        ignore: [{ rule: "AV001", path: "src/app/*.tsx" }],
      }),
    });
    fixtures.push(fixture);
    const report = runAudit(fixture.root);
    assert.equal(report.summary.total, 0);
    assert.equal(report.summary.status, "passed");
    assert.equal(report.summary.score, 100);
  });

  it("accepts rules maps and shorthand ignore maps", () => {
    const fixture = createFixture({
      "src/app/a.tsx": "// TODO: one\n",
      "src/app/b.tsx": 'export const bad = "#ff0000";\n',
      "agentvault.audit.json": JSON.stringify({
        rules: { AV006: false },
        ignore: { AV001: ["src/app/b.tsx"] },
      }),
    });
    fixtures.push(fixture);
    const report = runAudit(fixture.root);
    assert.equal(report.summary.total, 0);
  });

  it("finds agentvault.audit.json above a nested src target and keeps logical src paths", () => {
    const fixture = createFixture({
      "src/app/a.tsx": "// TODO: nested\n",
      "src/app/keep.tsx": "// FIXME: keep\n",
      "agentvault.audit.json": JSON.stringify({
        ignore: [{ file: "src/app/a.tsx" }],
      }),
    });
    fixtures.push(fixture);

    const report = runAudit(path.join(fixture.root, "src"));
    assert.equal(report.summary.total, 1);
    assert.equal(report.findings[0]?.file, "src/app/keep.tsx");
    assert.equal(report.findings[0]?.line, 1);
  });

  it("supports lines and message substrings in config entries", () => {
    const fixture = createFixture({
      "src/app/a.tsx": "// TODO: one\n// FIXME: two\n",
      "agentvault.audit.json": JSON.stringify({
        ignore: [
          { rule: "AV006", line: 1 },
          { message: "FIXME" },
        ],
      }),
    });
    fixtures.push(fixture);
    assert.equal(runAudit(fixture.root).summary.total, 0);
  });

  it("throws ScanError for invalid config shape and invalid JSON", () => {
    assert.throws(() => parseIgnoreConfig([]), ScanError);
    assert.throws(() => parseIgnoreConfig("AV001"), ScanError);

    const fixture = createFixture({ "agentvault.audit.json": "{ not json" });
    fixtures.push(fixture);
    assert.throws(() => runAudit(fixture.root), ScanError);
  });
});

describe("inline audit-ignore directives", () => {
  const fixtures: Fixture[] = [];
  after(() => {
    for (const fixture of fixtures) fixture.cleanup();
  });

  it("ignores findings on the same line and supports scoped rule codes", () => {
    const fixture = createFixture({
      "src/app/inline.tsx": [
        'export const color = "#ff0000"; // audit-ignore AV001',
        "// TODO: ignored line // audit-ignore",
        "// FIXME: stays",
      ].join("\n"),
      "src/app/scoped.tsx": 'export const color = "#00ff00"; // audit-ignore AV006',
    });
    fixtures.push(fixture);

    const report = runAudit(fixture.root);
    assert.equal(report.summary.total, 2);
    const files = report.findings.map((finding) => `${finding.file}:${finding.line}:${finding.code}`);
    assert.deepEqual(files, ["src/app/inline.tsx:3:AV006", "src/app/scoped.tsx:1:AV001"]);
  });

  it("treats standalone audit-ignore comments as next-line directives", () => {
    const fixture = createFixture({
      "src/app/next.tsx": [
        "// audit-ignore AV006",
        "// TODO: suppressed",
        "// FIXME: still reported",
        "// audit-ignore",
        'export const bad = "#123456";',
        'export const alsoBad = "#abcdef";',
      ].join("\n"),
    });
    fixtures.push(fixture);

    const report = runAudit(fixture.root);
    const locations = report.findings.map((finding) => `${finding.file}:${finding.line}:${finding.code}`);
    assert.deepEqual(locations, ["src/app/next.tsx:3:AV006", "src/app/next.tsx:6:AV001"]);
  });

  it("supports audit-ignore-next-line, multi-rule lists and block comments", () => {
    const fixture = createFixture({
      "src/app/directives.tsx": [
        "// audit-ignore-next-line AV003, AV006",
        '// TODO: suppressed and <div className="flex-shrink-0" />',
        "// TODO: suppressed same comment // audit-ignore AV006",
        "{/* audit-ignore AV001 */}",
        'export const hex = "#ff00ff";',
        'export const free = "#00ffff";',
      ].join("\n"),
    });
    fixtures.push(fixture);

    const report = runAudit(fixture.root);
    const locations = report.findings.map((finding) => `${finding.file}:${finding.line}:${finding.code}`);
    assert.deepEqual(locations, ["src/app/directives.tsx:6:AV001"]);
  });

  it("collects directives per file without leaking across lines", () => {
    const fixture = createFixture({
      "src/app/map.tsx": [
        'export const a = "#111111"; // audit-ignore AV001',
        'export const b = "#222222";',
      ].join("\n"),
    });
    fixtures.push(fixture);
    const file = {
      path: "src/app/map.tsx",
      ext: ".tsx",
      base: "map.tsx",
      content: fs.readFileSync(path.join(fixture.root, "src/app/map.tsx"), "utf8"),
    };
    const inline = collectInlineIgnores([file]);
    assert.equal(inline.get("src/app/map.tsx")?.get(1)?.codes.has("AV001"), true);
    assert.equal(inline.get("src/app/map.tsx")?.get(2), undefined);
  });
});
