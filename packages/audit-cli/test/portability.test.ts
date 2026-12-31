import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { runAudit } from "../src/audit.js";
import { renderGithubReport } from "../src/reporters/github.js";
import { runCli, selectRules, UsageError } from "../src/run.js";
import { createFixture } from "./helpers.js";

const BAD_PAGE = 'export const view = <img src="/a.png" className="bg-gray-100" />;\n';

describe("projects without a src directory", () => {
  for (const file of ["src/app/page.tsx", "app/page.tsx", "components/Card.tsx", "pages/index.tsx"]) {
    it(`audits ${file}`, () => {
      const fixture = createFixture({ "package.json": "{}\n", [file]: BAD_PAGE });
      try {
        const report = runAudit(fixture.root);
        assert.deepEqual(
          report.findings.map((finding) => finding.code).sort(),
          ["AV001", "AV004"],
        );
      } finally {
        fixture.cleanup();
      }
    });
  }

  it("does not treat unrelated folders as app source", () => {
    const fixture = createFixture({ "package.json": "{}\n", "docs/example.tsx": BAD_PAGE });
    try {
      assert.equal(runAudit(fixture.root).summary.total, 0);
    } finally {
      fixture.cleanup();
    }
  });
});

describe("--rules", () => {
  it("selects rules case-insensitively in stable order", () => {
    assert.deepEqual(
      selectRules("av005, AV004").map((rule) => rule.code),
      ["AV004", "AV005"],
    );
    assert.equal(selectRules(undefined).length, 6);
  });

  it("rejects unknown and empty selections", () => {
    assert.throws(() => selectRules("AV999"), UsageError);
    assert.throws(() => selectRules(" , "), UsageError);
    assert.equal(runCli(["--rules", "AV999"], { stdout: () => {}, stderr: () => {} }), 2);
  });

  it("reports only the selected rules", () => {
    const fixture = createFixture({ "package.json": "{}\n", "app/page.tsx": BAD_PAGE });
    try {
      const report = runAudit(fixture.root, selectRules("AV004"));
      assert.deepEqual(report.findings.map((finding) => finding.code), ["AV004"]);
      assert.equal(report.summary.rulesTotal, 1);
    } finally {
      fixture.cleanup();
    }
  });
});

describe("GitHub reporter", () => {
  it("emits annotations with paths relative to the workspace", () => {
    const fixture = createFixture({ "web/package.json": "{}\n", "web/app/page.tsx": BAD_PAGE });
    try {
      const report = runAudit(path.join(fixture.root, "web"));
      const output = renderGithubReport(report, fixture.root);
      assert.match(output, /^::error file=web\/app\/page\.tsx,line=1,col=\d+,title=AV00[14] /m);
      assert.match(output, /2 critical, 0 warnings/);
    } finally {
      fixture.cleanup();
    }
  });

  it("escapes workflow command syntax", () => {
    const fixture = createFixture({ "package.json": "{}\n", "app/a,b.tsx": BAD_PAGE });
    try {
      const report = runAudit(fixture.root, selectRules("AV004"));
      const [finding] = report.findings;
      assert.ok(finding);
      finding.message = "100%\n::error::injected";
      const output = renderGithubReport(report, fixture.root);
      assert.ok(output.includes("file=app/a%2Cb.tsx"));
      assert.ok(output.includes("::100%25%0A::error::injected"));
      assert.equal(output.trimEnd().split("\n").length, 2);
    } finally {
      fixture.cleanup();
    }
  });
});
