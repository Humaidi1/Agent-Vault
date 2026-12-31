import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { renderHtmlReport, escapeHtml } from "../src/reporters/html.js";
import { formatTerminalReport } from "../src/reporters/terminal.js";
import { runAudit } from "../src/audit.js";
import { runCli } from "../src/run.js";
import type { AuditReport } from "../src/types.js";
import { createFixture, type Fixture } from "./helpers.js";
import { CLI_VERSION } from "../src/version.js";

describe("reporters", () => {
  const fixtures: Fixture[] = [];
  after(() => {
    for (const fixture of fixtures) fixture.cleanup();
  });

  it("writes a JSON report with metadata, rules and sorted findings", () => {
    const fixture = createFixture({
      "src/app/b.tsx": "// TODO: second file\n",
      "src/app/a.tsx": "export const x = 1;\n// TODO: first file\n// FIXME: same file later line\n",
      "README.md": "# Fixture\n",
    });
    fixtures.push(fixture);

    const stdout: string[] = [];
    const stderr: string[] = [];
    const code = runCli(["--root", fixture.root], { cwd: fixture.root, stdout: (line) => stdout.push(line), stderr: (line) => stderr.push(line), color: false });
    assert.equal(code, 0);
    assert.deepEqual(stderr, []);

    const jsonPath = path.join(fixture.root, "reports", "audit-report.json");
    assert.equal(fs.existsSync(jsonPath), true);
    assert.equal(fs.existsSync(path.join(fixture.root, "reports", "audit-report.html")), true);

    const report = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as AuditReport;
    assert.equal(report.meta.tool, "AgentVault Audit CLI");
    assert.equal(report.meta.version, CLI_VERSION);
    assert.ok(!Number.isNaN(Date.parse(report.meta.generatedAt)));
    assert.equal(typeof report.meta.durationMs, "number");
    assert.equal(report.meta.root, path.resolve(fixture.root));
    assert.equal(typeof report.meta.filesScanned, "number");
    assert.ok(report.meta.filesScanned >= 2);
    assert.equal(typeof report.meta.node, "string");
    assert.deepEqual(report.rules.map((rule) => rule.code), ["AV001", "AV002", "AV003", "AV004", "AV005", "AV006"]);
    assert.equal(report.rules.length, 6);
    assert.equal(report.summary.total, 3);
    assert.equal(report.summary.critical, 0);
    assert.equal(report.summary.warning, 3);
    assert.equal(report.summary.rulesPassed, 5);
    assert.equal(report.summary.rulesTotal, 6);
    assert.equal(report.summary.status, "warnings");
    assert.equal(report.summary.score, 85);
    assert.deepEqual(
      report.findings.map((finding) => [finding.file, finding.line]),
      [
        ["src/app/a.tsx", 2],
        ["src/app/a.tsx", 3],
        ["src/app/b.tsx", 1],
      ],
    );
    const first = report.findings[0];
    assert.ok(first);
    assert.equal(first.code, "AV006");
    assert.equal(first.severity, "warning");
    assert.equal(first.rule, "Dead links and leftover stubs");
    assert.equal(typeof first.column, "number");
    assert.ok(first.message.includes("TODO"));
    assert.ok(first.snippet.includes("TODO"));
    assert.ok(stdout.join("\n").includes("PASS with warnings"));
  });

  it("escapes every dynamic HTML value, including raw script payloads from findings", () => {
    assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;");

    const fixture = createFixture({
      "src/app/bad.tsx": '// TODO: <script>alert("x")</script>\n',
    });
    fixtures.push(fixture);
    const report = runAudit(fixture.root);
    const html = renderHtmlReport(report);
    assert.equal(html.includes('<script>alert("x")</script>'), false);
    assert.equal(html.includes("<script>alert"), false);
    assert.ok(html.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"));
    assert.ok(html.startsWith("<!DOCTYPE html>"));
    assert.ok(html.includes('lang="en"'));
    assert.equal(/<script\b/i.test(html), false);
    assert.equal(/<link\b/i.test(html), false);
    assert.equal(/https?:\/\//.test(html), false);
    assert.ok(html.includes("FIX"));
  });

  it("renders a celebratory no-findings state", () => {
    const fixture = createFixture({ "src/app/clean.ts": "export const answer = 42;\n" });
    fixtures.push(fixture);
    const report = runAudit(fixture.root);
    assert.equal(report.summary.total, 0);
    assert.equal(report.summary.status, "passed");
    assert.equal(report.summary.score, 100);
    assert.equal(report.summary.rulesPassed, 6);
    const html = renderHtmlReport(report);
    assert.ok(html.includes("Clean sweep."));
    assert.ok(html.includes("ZERO FINDINGS"));
    assert.ok(html.includes("verdict-pass"));
    assert.ok(html.includes("100"));
    assert.ok(html.includes("AV006"));
  });

  it("prints color only when enabled and always includes the rule breakdown", () => {
    const fixture = createFixture({ "src/app/bad.ts": 'export const accent = "#ff0000";\n' });
    fixtures.push(fixture);
    const report = runAudit(fixture.root);
    const plain = formatTerminalReport(report, false);
    const colored = formatTerminalReport(report, true);
    assert.equal(plain.includes("\x1b["), false);
    assert.ok(colored.includes("\x1b["));
    assert.ok(plain.includes("AV001"));
    assert.ok(plain.includes("FAIL"));
    assert.ok(plain.includes("src/app/bad.ts:1:"));
    assert.ok(plain.includes("#ff0000"));
    assert.ok(plain.includes("Summary"));
  });
});
