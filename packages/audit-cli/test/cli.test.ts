import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { discoverRoot, parseArgs, UsageError } from "../src/run.js";
import { createFixture, type Fixture } from "./helpers.js";
import { CLI_VERSION } from "../src/version.js";

const cliPath = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../../../", import.meta.url));

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCliProcess(args: string[], cwd: string = repoRoot): CliResult {
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

describe("argument parsing and root discovery", () => {
  it("parses every supported flag in both space and equals forms", () => {
    assert.deepEqual(parseArgs(["--root", "repo", "--json=out.json", "--html", "out.html", "--no-html", "--fail-on-warnings"]), {
      root: "repo",
      json: "out.json",
      html: "out.html",
      noHtml: true,
      failOnWarnings: true,
      help: false,
      version: false,
    });
    assert.equal(parseArgs(["--help"]).help, true);
    assert.equal(parseArgs(["-h"]).help, true);
    assert.equal(parseArgs(["--version"]).version, true);
  });

  it("rejects unknown flags, missing values and positional arguments", () => {
    assert.throws(() => parseArgs(["--nope"]), UsageError);
    assert.throws(() => parseArgs(["--root"]), UsageError);
    assert.throws(() => parseArgs(["--json="]), UsageError);
    assert.throws(() => parseArgs(["extra"]), UsageError);
  });

  it("parses target, tokens, format, out, strict and readonly flags", () => {
    const options = parseArgs([
      "--target",
      "src",
      "--tokens=src/styles/tokens.css",
      "--format",
      "html",
      "--out",
      "reports/sample.html",
      "--strict",
      "--readonly",
    ]);
    assert.equal(options.root, "src");
    assert.equal(options.tokens, "src/styles/tokens.css");
    assert.equal(options.format, "html");
    assert.equal(options.out, "reports/sample.html");
    assert.equal(options.failOnWarnings, true);
    assert.equal(options.readonly, true);
    assert.equal(parseArgs(["--target=app"]).root, "app");
    assert.equal(parseArgs(["--format=json"]).format, "json");
    assert.throws(() => parseArgs(["--format", "xml"]), UsageError);
    assert.throws(() => parseArgs(["--format"]), UsageError);
    assert.throws(() => parseArgs(["--tokens"]), UsageError);
    assert.throws(() => parseArgs(["--out="]), UsageError);
  });

  it("walks up from a nested directory to the package.json + SPEC.md root", () => {
    const fixture = createFixture({ "package.json": "{}\n", "SPEC.md": "# Spec\n" });
    try {
      const nested = path.join(fixture.root, "src", "app", "deep");
      fs.mkdirSync(nested, { recursive: true });
      assert.equal(discoverRoot(nested), fixture.root);
      assert.equal(discoverRoot(repoRoot), path.resolve(repoRoot));
    } finally {
      fixture.cleanup();
    }
  });
});

describe("CLI process behavior", () => {
  const fixtures: Fixture[] = [];
  after(() => {
    for (const fixture of fixtures) fixture.cleanup();
  });

  it("prints help and version without scanning", () => {
    const help = runCliProcess(["--help"]);
    assert.equal(help.status, 0);
    for (const needle of [
      "Usage:",
      "--target <path>",
      "--root <path>",
      "--tokens <path>",
      "--format <terminal|json|html>",
      "--format github",
      "--rules <codes>",
      "--out <file>",
      "--json <path>",
      "--html <path>",
      "--no-html",
      "--strict",
      "--fail-on-warnings",
      "--readonly",
      "--version",
      "AV001",
      "AV006",
      "Exit codes:",
    ]) {
      assert.ok(help.stdout.includes(needle), `help should mention ${needle}`);
    }

    const version = runCliProcess(["--version"]);
    assert.equal(version.status, 0);
    assert.ok(version.stdout.includes(CLI_VERSION));
  });

  it("exits 2 on invalid roots, file roots and unknown flags", () => {
    const fixture = createFixture({ "README.md": "hello\n" });
    fixtures.push(fixture);

    const missing = runCliProcess(["--root", path.join(fixture.root, "missing")]);
    assert.equal(missing.status, 2);
    assert.ok(missing.stderr.includes("does not exist"));

    const fileRoot = runCliProcess(["--root", path.join(fixture.root, "README.md")]);
    assert.equal(fileRoot.status, 2);
    assert.ok(fileRoot.stderr.includes("not a directory"));

    const unknown = runCliProcess(["--definitely-not-a-flag"]);
    assert.equal(unknown.status, 2);
    assert.ok(unknown.stderr.includes("Unknown option"));

    const missingValue = runCliProcess(["--root"]);
    assert.equal(missingValue.status, 2);
    assert.ok(missingValue.stderr.includes("requires a path"));
  });

  it("writes default JSON and HTML reports into <root>/reports and exits 0 when clean", () => {
    const fixture = createFixture({ "src/app/clean.ts": "export const answer = 42;\n" });
    fixtures.push(fixture);

    const result = runCliProcess(["--root", fixture.root]);
    assert.equal(result.status, 0);
    assert.ok(result.stdout.includes("PASS"));
    assert.ok(result.stdout.includes("zero findings"));
    assert.ok(result.stdout.includes("AV001"));

    const jsonPath = path.join(fixture.root, "reports", "audit-report.json");
    const htmlPath = path.join(fixture.root, "reports", "audit-report.html");
    assert.equal(fs.existsSync(jsonPath), true);
    assert.equal(fs.existsSync(htmlPath), true);
    const report = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as {
      summary: { total: number; critical: number; warning: number; status: string };
      findings: unknown[];
    };
    assert.equal(report.summary.total, 0);
    assert.equal(report.summary.critical, 0);
    assert.equal(report.summary.warning, 0);
    assert.equal(report.summary.status, "passed");
    assert.deepEqual(report.findings, []);
    assert.ok(fs.readFileSync(htmlPath, "utf8").includes("Clean sweep."));
  });

  it("exits 1 on critical findings, respects custom output paths and --no-html", () => {
    const fixture = createFixture({ "src/app/bad.ts": 'export const accent = "#ff0000";\n' });
    fixtures.push(fixture);
    const jsonPath = path.join(fixture.root, "custom", "nested", "report.json");

    const result = runCliProcess(["--root", fixture.root, "--json", jsonPath, "--no-html"]);
    assert.equal(result.status, 1);
    assert.ok(result.stdout.includes("FAIL"));
    assert.ok(result.stdout.includes("AV001"));
    assert.ok(result.stdout.includes("HTML report: skipped"));
    assert.equal(fs.existsSync(jsonPath), true);
    assert.equal(fs.existsSync(path.join(fixture.root, "reports")), false);
    const report = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as {
      summary: { critical: number; status: string };
      findings: Array<{ code: string; message: string }>;
    };
    assert.equal(report.summary.critical, 1);
    assert.equal(report.summary.status, "critical");
    assert.equal(report.findings[0]?.code, "AV001");
  });

  it("exits 0 on warnings by default and 1 with --fail-on-warnings", () => {
    const fixture = createFixture({ "src/app/warn.ts": "// TODO: tidy this up\n" });
    fixtures.push(fixture);
    const jsonPath = path.join(fixture.root, "warn.json");
    const htmlPath = path.join(fixture.root, "warn.html");

    const normal = runCliProcess(["--root", fixture.root, "--json", jsonPath, "--html", htmlPath]);
    assert.equal(normal.status, 0);
    assert.ok(normal.stdout.includes("PASS with warnings"));

    const strict = runCliProcess(["--root", fixture.root, "--json", jsonPath, "--html", htmlPath, "--fail-on-warnings"]);
    assert.equal(strict.status, 1);
    assert.ok(strict.stdout.includes("PASS with warnings"));
  });

  it("auto-discovers the repository root when --root is omitted", () => {
    const fixture = createFixture({ "src/app/clean.ts": "export const answer = 42;\n" });
    fixtures.push(fixture);
    fs.writeFileSync(path.join(fixture.root, "package.json"), "{}\n", "utf8");
    fs.writeFileSync(path.join(fixture.root, "SPEC.md"), "# Fixture spec\n", "utf8");
    const nested = path.join(fixture.root, "src", "app");
    const result = runCliProcess(["--json", path.join(fixture.root, "nested.json"), "--no-html"], nested);
    assert.equal(result.status, 0);
    assert.ok(result.stdout.includes(`Root: ${path.resolve(fixture.root)}`));
  });

  it("supports --target, --tokens, --format json, --out and --strict", () => {
    const fixture = createFixture({
      "package.json": "{}\n",
      "SPEC.md": "# Fixture\n",
      "src/styles/tokens.css": ":root { --av-used: #111111; --av-unused: #222222; }\n@theme inline { --color-used: var(--av-used); }\n",
      "src/app/view.tsx": 'export const view = <div className="bg-used" />;\n// TODO: clean this\n',
    });
    fixtures.push(fixture);

    const targetJson = runCliProcess([
      "--target",
      path.join(fixture.root, "src"),
      "--tokens",
      path.join(fixture.root, "src", "styles", "tokens.css"),
      "--format",
      "json",
    ]);
    assert.equal(targetJson.status, 0);
    const report = JSON.parse(targetJson.stdout) as {
      meta: { root: string; filesScanned: number };
      summary: { total: number; critical: number; warning: number; status: string };
      findings: Array<{ code: string; file: string; line: number }>;
      rules: Array<{ code: string; remediation: string }>;
    };
    assert.equal(report.meta.root, path.resolve(fixture.root, "src"));
    assert.equal(report.summary.critical, 0);
    assert.equal(report.summary.warning, 2);
    assert.equal(report.summary.status, "warnings");
    assert.deepEqual(
      report.findings.map((finding) => [finding.code, finding.file, finding.line]),
      [
        ["AV006", "src/app/view.tsx", 2],
        ["AV002", "src/styles/tokens.css", 1],
      ],
    );
    assert.equal(fs.existsSync(path.join(fixture.root, "src", "reports")), false);

    const strict = runCliProcess([
      "--target",
      path.join(fixture.root, "src"),
      "--tokens",
      path.join(fixture.root, "src", "styles", "tokens.css"),
      "--format",
      "json",
      "--strict",
    ]);
    assert.equal(strict.status, 1);
    assert.equal(JSON.parse(strict.stdout).summary.warning, 2);

    const outPath = path.join(fixture.root, "reports", "out-report.json");
    const withOut = runCliProcess([
      "--target",
      path.join(fixture.root, "src"),
      "--tokens",
      path.join(fixture.root, "src", "styles", "tokens.css"),
      "--format",
      "json",
      "--out",
      outPath,
    ]);
    assert.equal(withOut.status, 0);
    assert.ok(withOut.stdout.includes(`JSON report: ${outPath}`));
    assert.equal(JSON.parse(fs.readFileSync(outPath, "utf8")).summary.total, 2);
  });

  it("renders offline self-contained HTML to stdout and --out", () => {
    const fixture = createFixture({ "src/app/bad.ts": 'export const accent = "#ff0000";\n' });
    fixtures.push(fixture);

    const stdoutHtml = runCliProcess(["--target", fixture.root, "--format", "html"]);
    assert.equal(stdoutHtml.status, 1);
    assert.ok(stdoutHtml.stdout.startsWith("<!DOCTYPE html>"));
    assert.ok(stdoutHtml.stdout.includes("AgentVault"));
    assert.equal(/https?:\/\//.test(stdoutHtml.stdout), false);
    assert.equal(/<script\b/i.test(stdoutHtml.stdout), false);

    const outPath = path.join(fixture.root, "artifacts", "report.html");
    const fileHtml = runCliProcess(["--target", fixture.root, "--format", "html", "--out", outPath]);
    assert.equal(fileHtml.status, 1);
    assert.equal(fs.existsSync(outPath), true);
    assert.ok(fs.readFileSync(outPath, "utf8").startsWith("<!DOCTYPE html>"));
    assert.ok(fileHtml.stdout.includes(`HTML report: ${outPath}`));
    assert.equal(fs.existsSync(path.join(fixture.root, "reports")), false);
  });

  it("never writes inside the target in --readonly mode", () => {
    const fixture = createFixture({ "src/app/warn.ts": "// TODO: readonly check\n" });
    fixtures.push(fixture);
    const before = fs.readdirSync(fixture.root).sort();

    const legacy = runCliProcess(["--target", fixture.root, "--readonly"]);
    assert.equal(legacy.status, 0);
    assert.ok(legacy.stdout.includes("PASS with warnings"));
    assert.ok(legacy.stdout.includes("skipped (--readonly"));
    assert.deepEqual(fs.readdirSync(fixture.root).sort(), before);
    assert.equal(fs.existsSync(path.join(fixture.root, "reports")), false);

    const json = runCliProcess(["--target", fixture.root, "--format", "json", "--readonly"]);
    assert.equal(json.status, 0);
    assert.equal(JSON.parse(json.stdout).summary.warning, 1);
    assert.deepEqual(fs.readdirSync(fixture.root).sort(), before);

    const blockedOut = path.join(fixture.root, "inside.html");
    const blocked = runCliProcess(["--target", fixture.root, "--format", "html", "--out", blockedOut, "--readonly"]);
    assert.equal(blocked.status, 0);
    assert.ok(blocked.stdout.includes("skipped (--readonly"));
    assert.equal(fs.existsSync(blockedOut), false);

    const outsideOut = path.join(fixture.root, "..", `av-readonly-${path.basename(fixture.root)}.html`);
    try {
      const allowed = runCliProcess(["--target", fixture.root, "--format", "html", "--out", outsideOut, "--readonly"]);
      assert.equal(allowed.status, 0);
      assert.equal(fs.existsSync(outsideOut), true);
    } finally {
      fs.rmSync(outsideOut, { force: true });
    }
  });

  it("honors agentvault.audit.json and inline audit-ignore in CLI runs", () => {
    const fixture = createFixture({
      "src/app/a.tsx": 'export const a = "#ff0000"; // audit-ignore AV001\n// TODO: keep reported\n',
      "src/app/b.tsx": 'export const b = "#00ff00";\n',
      "agentvault.audit.json": JSON.stringify({ ignore: [{ rule: "AV001", file: "src/app/b.tsx" }] }),
    });
    fixtures.push(fixture);

    const result = runCliProcess(["--target", fixture.root, "--format", "json"]);
    assert.equal(result.status, 0);
    const report = JSON.parse(result.stdout) as {
      summary: { critical: number; warning: number };
      findings: Array<{ code: string; file: string }>;
    };
    assert.equal(report.summary.critical, 0);
    assert.equal(report.summary.warning, 1);
    assert.deepEqual(report.findings.map((finding) => [finding.code, finding.file]), [["AV006", "src/app/a.tsx"]]);
  });

  it("exits 2 for missing tokens files and invalid ignore config", () => {
    const fixture = createFixture({ "src/app/clean.ts": "export const answer = 42;\n" });
    fixtures.push(fixture);

    const missingTokens = runCliProcess(["--target", fixture.root, "--tokens", path.join(fixture.root, "missing.css")]);
    assert.equal(missingTokens.status, 2);
    assert.ok(missingTokens.stderr.includes("Tokens file does not exist"));

    fixture.write("agentvault.audit.json", "{ invalid json");
    const invalidConfig = runCliProcess(["--target", fixture.root, "--format", "json"]);
    assert.equal(invalidConfig.status, 2);
    assert.ok(invalidConfig.stderr.includes("Invalid JSON"));
  });

  it("maps each rule to the expected exit code in default and --strict modes", () => {
    const cases: Array<{ code: string; files: Record<string, string>; critical: number; warning: number }> = [
      { code: "AV001", files: { "src/app/bad.tsx": 'export const accent = "#ff0000";\n' }, critical: 1, warning: 0 },
      { code: "AV002", files: { "src/styles/tokens.css": ":root { --av-unused: #111111; }\n" }, critical: 0, warning: 1 },
      { code: "AV003", files: { "src/app/bad.tsx": 'export const el = <div className="flex-shrink-0" />;\n' }, critical: 0, warning: 1 },
      { code: "AV004", files: { "src/app/bad.tsx": 'export const el = <img src="/x.png" />;\n' }, critical: 1, warning: 0 },
      { code: "AV005", files: { "src/app/bad.ts": 'export const key = "av_live_abcdefghijklmnopqrstuvwx";\n' }, critical: 1, warning: 0 },
      { code: "AV006", files: { "src/app/bad.ts": "// TODO: finish\n" }, critical: 0, warning: 1 },
    ];

    for (const testCase of cases) {
      const fixture = createFixture(testCase.files);
      fixtures.push(fixture);

      const normal = runCliProcess(["--target", fixture.root, "--format", "json"]);
      assert.equal(normal.status, testCase.critical > 0 ? 1 : 0, `${testCase.code} default exit code`);
      const report = JSON.parse(normal.stdout) as {
        summary: { critical: number; warning: number };
        findings: Array<{ code: string; severity: string }>;
      };
      assert.equal(report.summary.critical, testCase.critical, `${testCase.code} critical count`);
      assert.equal(report.summary.warning, testCase.warning, `${testCase.code} warning count`);
      assert.ok(report.findings.every((finding) => finding.code === testCase.code), `${testCase.code} owns its finding`);
      assert.equal(report.findings[0]?.severity, testCase.critical > 0 ? "critical" : "warning");

      const strict = runCliProcess(["--target", fixture.root, "--format", "json", "--strict"]);
      assert.equal(strict.status, 1, `${testCase.code} --strict exit code`);
    }
  });

  it("supports --format terminal and infers report format from --out extensions", () => {
    const fixture = createFixture({ "src/app/warn.ts": "// TODO: terminal check\n" });
    fixtures.push(fixture);

    const terminal = runCliProcess(["--target", fixture.root, "--format", "terminal"]);
    assert.equal(terminal.status, 0);
    assert.ok(terminal.stdout.includes("PASS with warnings"));
    assert.ok(terminal.stdout.includes("AV006"));
    assert.equal(fs.existsSync(path.join(fixture.root, "reports")), false);

    const terminalOut = path.join(fixture.root, "artifacts", "summary.txt");
    const written = runCliProcess(["--target", fixture.root, "--format", "terminal", "--out", terminalOut]);
    assert.equal(written.status, 0);
    assert.ok(written.stdout.includes(`Terminal report: ${terminalOut}`));
    assert.ok(fs.readFileSync(terminalOut, "utf8").includes("AV006"));

    const inferredJson = path.join(fixture.root, "artifacts", "inferred.json");
    const json = runCliProcess(["--target", fixture.root, "--out", inferredJson]);
    assert.equal(json.status, 0);
    assert.equal(JSON.parse(fs.readFileSync(inferredJson, "utf8")).summary.warning, 1);

    const inferredHtml = path.join(fixture.root, "artifacts", "inferred.html");
    const html = runCliProcess(["--target", fixture.root, "--out", inferredHtml]);
    assert.equal(html.status, 0);
    assert.ok(fs.readFileSync(inferredHtml, "utf8").startsWith("<!DOCTYPE html>"));
    assert.equal(fs.existsSync(path.join(fixture.root, "reports")), false);
  });

  it("passes the smoke run against the real repository with zero critical findings", () => {
    const outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "av-smoke-"));
    try {
      const jsonPath = path.join(outputDirectory, "smoke.json");
      const htmlPath = path.join(outputDirectory, "smoke.html");
      const result = runCliProcess(["--root", repoRoot, "--json", jsonPath, "--html", htmlPath]);
      assert.equal(result.status, 0, `expected exit 0, got ${result.status}: ${result.stdout}\n${result.stderr}`);
      const report = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as {
        summary: { critical: number; warning: number; rulesTotal: number; rulesPassed: number };
        rules: Array<{ code: string }>;
      };
      assert.equal(report.summary.critical, 0);
      assert.equal(report.summary.warning, 0);
      assert.equal(report.summary.rulesTotal, 6);
      assert.equal(report.summary.rulesPassed, 6);
      assert.deepEqual(report.rules.map((rule) => rule.code), ["AV001", "AV002", "AV003", "AV004", "AV005", "AV006"]);
      assert.equal(fs.existsSync(htmlPath), true);
    } finally {
      fs.rmSync(outputDirectory, { recursive: true, force: true });
    }
  });
});
