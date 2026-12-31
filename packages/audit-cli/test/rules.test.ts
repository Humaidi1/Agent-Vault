import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTokens } from "../src/rules/AV002.js";
import { av001Rule } from "../src/rules/AV001.js";
import { av002Rule } from "../src/rules/AV002.js";
import { av003Rule } from "../src/rules/AV003.js";
import { av004Rule } from "../src/rules/AV004.js";
import { av005Rule } from "../src/rules/AV005.js";
import { av006Rule } from "../src/rules/AV006.js";
import { runRule } from "./helpers.js";

describe("AV001 hardcoded colors", () => {
  it("flags hex, rgb/rgba, hsl/hsla, inline style literals and default palette utilities", () => {
    const findings = runRule(av001Rule, {
      "src/styles/tokens.css": ":root { --av-bg: #fffdf5; }\n",
      "src/app/bad.tsx": [
        'const hex = "#ff00aa";',
        'const short = "#abc";',
        'const fn = "rgb(255, 0, 0)";',
        'const alpha = "rgba(1, 2, 3, 0.4)";',
        'const hsl = "hsla(120, 50%, 50%, 0.5)";',
        'const el = <div style={{ color: "red" }} className="bg-gray-100 text-white bg-accent text-fg border-ink" />;',
      ].join("\n"),
    });
    assert.equal(findings.length, 8);
    assert.ok(findings.every((finding) => finding.code === "AV001" && finding.severity === "critical"));
    assert.ok(findings.some((finding) => finding.message.includes("#ff00aa")));
    assert.ok(findings.some((finding) => finding.message.includes("#abc")));
    assert.ok(findings.some((finding) => finding.message.includes("rgb(")));
    assert.ok(findings.some((finding) => finding.message.includes("hsla(")));
    assert.ok(findings.some((finding) => finding.message.includes('"red"')));
    assert.ok(findings.some((finding) => finding.message.includes("bg-gray-100")));
    assert.ok(findings.some((finding) => finding.message.includes("text-white")));
  });

  it("allows the token source and token-only utilities", () => {
    const findings = runRule(av001Rule, {
      "src/styles/tokens.css": ":root { --av-bg: #fffdf5; --av-ink: #0b0b0f; }\n",
      "src/app/good.tsx": [
        'const el = (',
        '  <div className="bg-bg text-fg border-ink bg-white-0 text-accent-ink bg-accent text-sub" style={{ color: "var(--av-ink)" }}>',
        "    <a href=\"#main-content\">Skip to content</a>",
        "  </div>",
        ");",
      ].join("\n"),
    });
    assert.deepEqual(findings, []);
  });
});

describe("AV002 unused tokens", () => {
  const tokensCss = [
    ":root {",
    "  --av-used: #111111;",
    "  --av-direct: #222222;",
    "  --av-unused: #333333;",
    "  --av-selfonly: #444444;",
    "  --av-internal: #555555; /* @internal */",
    "}",
    "body { color: var(--av-selfonly); }",
    "@theme inline {",
    "  --color-used: var(--av-used);",
    "  --shadow-used: var(--av-used);",
    "}",
    "",
  ].join("\n");

  it("parses declarations and @theme mappings, excluding @internal tokens", () => {
    const parsed = parseTokens(tokensCss);
    const names = parsed.declarations.map((declaration) => declaration.token);
    assert.deepEqual(names, ["--av-used", "--av-direct", "--av-unused", "--av-selfonly"]);
    assert.deepEqual(parsed.themeMap.get("--av-used"), ["color-used", "shadow-used"]);
  });

  it("reports tokens never referenced outside tokens.css and counts self-only usage as unused", () => {
    const findings = runRule(av002Rule, {
      "src/styles/tokens.css": tokensCss,
      "src/app/view.tsx": 'export const view = "bg-used [color:var(--av-direct)]";\n',
    });
    assert.equal(findings.length, 2);
    assert.ok(findings.every((finding) => finding.severity === "warning" && finding.file === "src/styles/tokens.css"));
    assert.ok(findings.some((finding) => finding.message.includes("--av-unused")));
    assert.ok(findings.some((finding) => finding.message.includes("--av-selfonly")));
    assert.ok(!findings.some((finding) => finding.message.includes("--av-used")));
    assert.ok(!findings.some((finding) => finding.message.includes("--av-internal")));
  });

  it("supports tailwind font, shadow and color utility consumption", () => {
    const css = [
      ":root {",
      "  --av-font-mono: monospace;",
      "  --av-shadow-sm: 3px 3px 0 black;",
      "  --av-cyan: #35d6f2;",
      "}",
      "@theme inline {",
      "  --font-mono: var(--av-font-mono);",
      "  --shadow-brutal-sm: var(--av-shadow-sm);",
      "  --color-cyan: var(--av-cyan);",
      "}",
      "",
    ].join("\n");
    const findings = runRule(av002Rule, {
      "src/styles/tokens.css": css,
      "src/app/view.tsx": 'export const cls = "font-mono shadow-brutal-sm bg-cyan";\n',
    });
    assert.deepEqual(findings, []);
  });

  it("returns no findings when tokens.css is absent or has no declarations", () => {
    assert.deepEqual(runRule(av002Rule, { "src/app/page.tsx": "export default function Page() { return null; }\n" }), []);
    assert.deepEqual(runRule(av002Rule, { "src/styles/tokens.css": "/* empty */\n" }), []);
  });
});

describe("AV003 deprecated utilities and class typos", () => {
  it("flags removed Tailwind v3 utilities, standalone transform/filter, typos and malformed arbitrary values", () => {
    const findings = runRule(av003Rule, {
      "src/app/bad.tsx": [
        'export const one = <div className="flex-shrink-0 flex-grow overflow-ellipsis decoration-slice decoration-clone bg-opacity-50 text-opacity-20 border-opacity-10 placeholder-opacity-90 bg-acccent text-fg-strong" />;',
        'export const two = <div className="transform filter p-[10px" />;',
        'export const three = <div className="hover:transform bg-[#fff" />;',
        'export const four = <div className={cn("flex-shrink-2", isOpen && "sm:filter")} />;',
      ].join("\n"),
    });
    const messages = findings.map((finding) => finding.message).join("\n");
    for (const needle of [
      "flex-shrink-0",
      "flex-grow",
      "overflow-ellipsis",
      "decoration-slice",
      "decoration-clone",
      "bg-opacity-50",
      "text-opacity-20",
      "border-opacity-10",
      "placeholder-opacity-90",
      "bg-acccent",
      "text-fg-strong",
      "p-[10px",
      '"transform"',
      '"filter"',
      "bg-[#fff",
      "flex-shrink-2",
      "sm:filter",
    ]) {
      assert.ok(messages.includes(needle), `expected a finding mentioning ${needle}`);
    }
    assert.ok(findings.every((finding) => finding.code === "AV003" && finding.severity === "warning"));
  });

  it("does not flag valid v4 utilities or CSS property declarations", () => {
    const findings = runRule(av003Rule, {
      "src/app/good.tsx": [
        'export const cls = "flex shrink-0 grow transition-transform bg-accent text-fg p-[10px] shadow-brutal-md bg-accent/20 hover:bg-surface";',
        'export const el = <div className={cn("grid", "border-2 border-ink")} />;',
      ].join("\n"),
      "src/app/styles.css": ".card { flex-grow: 1; flex-shrink: 0; overflow: hidden; }\n",
    });
    assert.deepEqual(findings, []);
  });
});

describe("AV004 image alt and icon-only controls", () => {
  it("flags img/Image without alt and icon-only buttons/links without accessible names", () => {
    const findings = runRule(av004Rule, {
      "src/app/bad.tsx": [
        "export function Bad({ hero }: { hero: string }) {",
        "  return (",
        "    <div>",
        '      <img src="/x.png" />',
        "      <Image src={hero} width={40} height={40} />",
        '      <button type="button"><Save size={16} /></button>',
        '      <a href="/home"><svg viewBox="0 0 10 10"><path d="M0 0" /></svg></a>',
        '      <Link href="/next"><ArrowRight size={14} /></Link>',
        '      <button type="button">{pending ? <Spinner /> : null}</button>',
        "    </div>",
        "  );",
        "}",
      ].join("\n"),
    });
    assert.equal(findings.length, 6);
    assert.ok(findings.every((finding) => finding.code === "AV004" && finding.severity === "critical"));
    assert.ok(findings.filter((finding) => finding.message.includes("alt")).length === 2);
    assert.ok(findings.some((finding) => finding.message.includes("<button>")));
    assert.ok(findings.some((finding) => finding.message.includes("<a>")));
    assert.ok(findings.some((finding) => finding.message.includes("<Link>")));
  });

  it("accepts alt text, empty decorative alt, labelled controls and text content", () => {
    const findings = runRule(av004Rule, {
      "src/app/good.tsx": [
        "export function Good({ hero, label }: { hero: string; label: string }) {",
        "  return (",
        "    <div>",
        '      <img src="/ok.png" alt="Team photo" />',
        '      <img src="/decor.png" alt="" />',
        "      <Image src={hero} alt=\"Hero illustration\" width={40} height={40} />",
        '      <button type="button" aria-label="Close"><X size={16} aria-hidden="true" /></button>',
        '      <button type="button" title="Help"><QuestionIcon /></button>',
        "      <button type=\"button\" aria-labelledby=\"save-label\"><Save size={16} /></button>",
        "      <button type=\"button\"><Save size={16} /> Save draft</button>",
        "      <button type=\"button\">{label}</button>",
        "      <a href=\"/home\" aria-label=\"Home\"><svg viewBox=\"0 0 10 10\"><path d=\"M0 0\" /></svg></a>",
        "      <a href=\"/docs\">Documentation</a>",
        "      <Link href=\"/next\" title=\"Next page\"><ArrowRight size={14} /></Link>",
        "      <Link href=\"/about\">About us</Link>",
        "    </div>",
        "  );",
        "}",
      ].join("\n"),
    });
    assert.deepEqual(findings, []);
  });

  it("ignores non-src files", () => {
    const findings = runRule(av004Rule, {
      "scripts/demo.tsx": 'export const el = <img src="/x.png" />;\n',
    });
    assert.deepEqual(findings, []);
  });
});

describe("AV005 secrets, env files and unsafe sinks", () => {
  it("flags secret-shaped values, committed env files and unsafe sinks", () => {
    const findings = runRule(av005Rule, {
      ".env": "API_KEY=hello\n",
      ".env.production": "TOKEN=world\n",
      "src/config.ts": [
        'export const aws = "AKIAIOSFODNN7EXAMPLE";',
        'export const key = "-----BEGIN RSA PRIVATE KEY-----";',
        'export const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";',
        'export const stripe = "sk_live_51Habcdefghijklmnop";',
        'export const github = "ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ";',
        'export const slack = "xoxb-1234567890-abcdefghij";',
        'export const google = "AIzaSyA1234567890abcdefghijklmnopq";',
        'export const vault = "av_live_abcdefghijklmnopqrstuvwx";',
      ].join("\n"),
      "src/app/bad.tsx": [
        "export function Bad({ html }: { html: string }) {",
        "  const value = eval('1 + 1');",
        '  const fn = new Function("return 1");',
        "  return <div dangerouslySetInnerHTML={{ __html: html }} data-value={value} data-fn={String(fn)} />;",
        "}",
      ].join("\n"),
    });
    const configFindings = findings.filter((finding) => finding.file === "src/config.ts");
    const envFindings = findings.filter((finding) => finding.file.startsWith(".env"));
    const sinkFindings = findings.filter((finding) => finding.file === "src/app/bad.tsx");
    assert.equal(configFindings.length, 8);
    assert.equal(envFindings.length, 2);
    assert.equal(sinkFindings.length, 3);
    assert.equal(findings.length, 13);
    assert.ok(findings.every((finding) => finding.code === "AV005" && finding.severity === "critical"));
    assert.ok(envFindings.some((finding) => finding.file === ".env"));
    assert.ok(envFindings.some((finding) => finding.file === ".env.production"));
    assert.ok(findings.every((finding) => !finding.snippet.includes("AV_SECRET_SHOULD_NOT_APPEAR")));
    const secretFindings = findings.filter((finding) => finding.message.includes("leaked secret"));
    for (const finding of secretFindings) {
      assert.equal(finding.snippet, "[redacted secret-shaped value]");
    }
    const serialized = JSON.stringify(findings);
    assert.ok(!serialized.includes("av_live_abcdefghijklmnopqrstuvwx"));
    assert.ok(!serialized.includes("sk_live_51Habcdefghijklmnop"));
  });

  it("allows masked placeholders, env examples and safe rendering", () => {
    const findings = runRule(av005Rule, {
      ".env.example": "API_KEY=replace-me\n",
      ".env.local.example": "TOKEN=replace-me\n",
      "src/app/good.tsx": [
        'export const masked = "av_live_••••••••••••4f2a";',
        "export const generated = `av_live_${randomChars(24)}`;",
        'export const shortDemo = "av_live_demo";',
        'export const stripeMasked = "sk_live_••••••••";',
        'export const label = "Use the vault to generate a key";',
        "export function Good({ text }: { text: string }) {",
        "  return <p>{text}</p>;",
        "}",
      ].join("\n"),
    });
    assert.deepEqual(findings, []);
  });
});

describe("AV006 dead links and leftover stubs", () => {
  it("flags dead hrefs and leftover stub markers", () => {
    const findings = runRule(av006Rule, {
      "src/app/bad.tsx": [
        "// TODO: finish this panel",
        "/* FIXME later */",
        "export function Bad() {",
        "  return (",
        "    <div>",
        '      <a href="#">Dead</a>',
        '      <a href="">Empty</a>',
        '      <a href="javascript:void(0)">Script</a>',
        "      <Placeholder />",
        "      <p>Coming soon</p>",
        "      <p>Lorem ipsum dolor sit amet</p>",
        "    </div>",
        "  );",
        "}",
      ].join("\n"),
    });
    assert.equal(findings.length, 8);
    assert.ok(findings.every((finding) => finding.code === "AV006" && finding.severity === "warning"));
    const messages = findings.map((finding) => finding.message).join("\n");
    assert.ok(messages.includes("TODO"));
    assert.ok(messages.includes("FIXME"));
    assert.ok(messages.includes('href="#"'));
    assert.ok(messages.includes('href=""'));
    assert.ok(messages.includes("javascript:"));
    assert.ok(messages.includes("<Placeholder>"));
    assert.ok(messages.includes("Coming soon"));
    assert.ok(messages.includes("Filler copy"));
  });

  it("does not flag real routes, real copy or lowercase placeholder attributes", () => {
    const findings = runRule(av006Rule, {
      "src/app/good.tsx": [
        "export function Good() {",
        "  return (",
        "    <div>",
        '      <a href="/projects">Projects</a>',
        '      <a href="/invoices?new=1">New invoice</a>',
        '      <input placeholder="maya@northbeam.studio" aria-label="Work email" />',
        "      <p>Everything is complete and ready for review.</p>",
        "    </div>",
        "  );",
        "}",
      ].join("\n"),
    });
    assert.deepEqual(findings, []);
  });
});
