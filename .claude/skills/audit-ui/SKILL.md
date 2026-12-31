---
name: audit-ui
description: Run the AgentVault audit CLI (npm run audit, its flags, reports/audit-report.json and reports/audit-report.html), interpret the AV001–AV006 rules and exit codes, repair token, accessibility, secret or dead-link findings at the source, re-run until exit code 0, add a new audit rule with positive and negative fixtures, or verify a UI, token, chart or doc change before shipping. Use when asked to audit the UI, fix a failing audit report, interpret an AV code, check a token or accessibility regression, or confirm the repository is clean.
---

# Audit the UI and fix findings

The audit CLI (`packages/audit-cli`) is AgentVault's zero-API-key static auditor. It enforces the visual and accessibility contract that reviewers and CI rely on. Findings are always fixed at the source — never by weakening rules, skipping files or hiding patterns in strings.

## Run it

From the repository root (Windows PowerShell: use `npm.cmd` if `npm.ps1` is blocked):

```text
npm run audit
```

This compiles the CLI (`tsc -p packages/audit-cli/tsconfig.json`) and runs `node packages/audit-cli/dist/cli.js --root . --json reports/audit-report.json --html reports/audit-report.html`.

Useful variations:

```text
node packages/audit-cli/dist/cli.js --help
node packages/audit-cli/dist/cli.js --root . --no-html
node packages/audit-cli/dist/cli.js --root . --json reports/audit-report.json --html reports/audit-report.html --fail-on-warnings
node packages/audit-cli/dist/cli.js --root path/to/other-repo --no-html
node packages/audit-cli/dist/cli.js --target ./src --tokens ./src/styles/tokens.css --format html --out reports/sample-audit-report.html --readonly
node packages/audit-cli/dist/cli.js --target ./src --tokens ./src/styles/tokens.css --format json --strict
```

| Flag | Effect |
| --- | --- |
| `--target <path>` | Directory to scan. When it points at `./src` (or a folder inside it), logical paths stay `src/...` so path-scoped rules and token lookups keep working. Omit it and the CLI walks up from the current directory to the folder holding `package.json` + `SPEC.md`. |
| `--root <path>` | Backwards-compatible alias for `--target`. |
| `--tokens <path>` | Token source CSS file used by AV001/AV002 (default `src/styles/tokens.css`, resolved against cwd). |
| `--rules <codes>` | Run only the listed rules, comma separated (for example `AV004,AV005`). Unknown codes exit `2`. |
| `--format <terminal\|json\|html\|github>` | Emit a single format to stdout, or to `--out`: terminal summary, pure JSON, self-contained HTML or GitHub Actions annotations. |
| `--out <file>` | Write the selected `--format` report to a file. With no `--format`, `.json` infers JSON, `.html`/`.htm` infers HTML, otherwise terminal. Works with `--readonly` only outside the scan target. |
| `--json <path>` | Where to write the JSON report in legacy all-output mode (default `<target>/reports/audit-report.json`). |
| `--html <path>` | Where to write the self-contained HTML report in legacy all-output mode (default `<target>/reports/audit-report.html`). |
| `--no-html` | Skip the legacy HTML report. |
| `--strict` | Exit `1` when warnings exist, even with zero critical findings (alias: `--fail-on-warnings`). |
| `--fail-on-warnings` | Exit `1` when warnings exist, even with zero critical findings. |
| `--readonly` | Read-only mode: never write files inside `--target`; explicit `--out` targets outside the target are still allowed. |
| `--help`, `-h` | Print usage, rule list, ignore syntax and exit codes. |
| `--version`, `-v` | Print the CLI version. |

**Exit codes:** `0` = no critical findings (warnings allowed unless `--strict` / `--fail-on-warnings`); `1` = at least one critical finding, or warnings with `--strict` / `--fail-on-warnings`; `2` = usage or scan error (bad flag, missing value, missing target, unreadable file, invalid `agentvault.audit.json`). Color is emitted only when stdout is a TTY and `NO_COLOR` is unset. Open `reports/audit-report.html` in a browser for the full Neo-Brutalist report (score cards, rule breakdown with remediation, findings table).

## What the scanner looks at

The CLI walks the repository with `node:fs` in sorted order and skips `node_modules`, `.next`, `dist`, `out`, `.git`, `coverage`, `reports`, `.turbo`, `playwright-report`, lock files, `*.tsbuildinfo`, source maps, binary files and the `packages/audit-cli` package itself. Rule scopes:

- **AV001, AV002, AV003** read app source under `src/`, or under root-level `app/`, `pages/`, `components/`, `features/`, `lib/`, `ui/` and `styles/` (`.ts`, `.tsx`, `.js`, `.jsx`, `.css`, `.scss`); AV001 and AV002 treat the token source (`src/styles/tokens.css`, or the file passed via `--tokens`) specially.
- **AV004** reads JSX/TSX files in those same folders (`.tsx`, `.jsx`).
- **AV005** reads every scanned text file for secrets and committed env files, and scans markup/script/style files anywhere (`.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.css`, `.scss`) for unsafe sinks.
- **AV006** reads those same markup/script/style files anywhere except skipped folders.

## Rules, detection and remediation

| Code | Severity | What it catches | How to fix |
| --- | --- | --- | --- |
| **AV001** | critical | Hex (`#rgb`, `#rrggbb`, `#rrggbbaa`), `rgb()/rgba()`, `hsl()/hsla()` literals, quoted named CSS colors in inline `style` props, and default Tailwind palette utilities (`bg-white`, `text-black`, `bg-gray-100`, `text-red-500`, `border-slate-300`, …) in `src/**` outside `src/styles/tokens.css`. Arbitrary values containing a hex literal (such as `bg-[#fff]`) are caught by the hex check. | Replace the literal with a semantic token utility (`bg-bg`, `bg-surface`, `bg-muted`, `bg-inverse`, `text-fg`, `text-sub`, `text-soft`, `text-disabled`, `border-ink`, `bg-accent`, `text-accent-ink`, `bg-cyan`, `bg-coral`, `bg-emerald`, `bg-amber`, `bg-white-0`). For charts, read CSS variables at runtime via `useChartTokens()` or pass `var(--av-…)` strings. When a value truly belongs in the system, add a token across all four mirrors and consume it. |
| **AV002** | warning | `--av-*` tokens declared in `src/styles/tokens.css` (excluding lines marked `/* @internal */`) that are never referenced by the rest of the app, including tokens consumed only inside `tokens.css` itself. | Consume the token through its mapped utility (`bg-accent`, `font-mono`, `shadow-brutal-md`, …) or `var(--av-…)` in app code; otherwise delete the declaration, its `@theme inline` mapping, its `tokens/design_tokens.json` entry and its row in `AGENTS.md` §3. Never invent tokens "for later". |
| **AV003** | warning | Removed Tailwind v3 utilities: `flex-shrink-0`, `flex-grow`, `overflow-ellipsis`, `decoration-slice`, `decoration-clone`, `bg-opacity-*`, `text-opacity-*`, `border-opacity-*`, `placeholder-opacity-*`; standalone `transform`/`filter` class tokens; malformed arbitrary values (`p-[10px` without a closing bracket, `w-[]`); maintained typo denylist (`bg-acccent`, `text-fg-strong`, `bg-surfce`, `text-sofft`, `border-inkk`, `shadow-brutal-smx`). | Use v4 equivalents: `shrink-0`, `grow`, `text-ellipsis`, `box-decoration-slice`, slash modifiers (`bg-accent/20`), `transition-transform`, specific translate/scale/blur utilities. Correct the typo to the real token utility and balance brackets. |
| **AV004** | critical | JSX `<img>` or `<Image>` without an `alt` attribute; `<button>`, `<a>` or `<Link>` whose only children are icons/SVG/expressions and that lack `aria-label`, `aria-labelledby` or `title`. | Add meaningful `alt` text, or `alt=""` for purely decorative images. Give icon-only controls an accessible name (`aria-label="Close"` / `IconButton label="Close"`) and hide the icon with `aria-hidden="true"`. Prefer visible text with the icon when space allows. If the control already renders text through an expression such as `{entry.label}` or `{linkLabel}`, AV004 treats it as named. |
| **AV005** | critical | Provider-shaped secret literals (AWS key IDs, private key blocks, JWT-like tokens, `sk_live_…`, `ghp_…`, `xox[baprs]-…`, `AIza…`, raw `av_live_…` with 16+ secret characters); committed `.env` / `.env.*` files (except `*.example`); `dangerouslySetInnerHTML`, `eval(`, `new Function(` in markup/script files. Masked placeholders such as `av_live_••••••••••••4f2a` and template forms like `` `av_live_${randomChars(24)}` `` are allowed. | Delete leaked-looking values, rotate the credential if it was real, and keep only masked forms (`prefix`, `last4`, `masked`). Never commit env files; commit only `.env.example` templates. Replace HTML injection with React children and `eval`/`new Function` with explicit logic or `JSON.parse`. Secret-shaped findings show `[redacted…]` snippets — do not paste the real value into a report. |
| **AV006** | warning | Dead links and stubs in code files: `href="#"`, empty `href=""`, `javascript:` hrefs, bare `TODO`/`FIXME` markers, `<Placeholder`, `"Coming soon"`, `"Lorem ipsum"`. | Point links at real routes (or render a `Button` for an action); remove or finish unfinished markers; replace stub copy with real seeded content and working state. If a control has no destination yet, implement the flow or remove the control before shipping. |

AV004, AV005 and AV006 report source positions as `file:line:column` plus a one-line snippet. Findings are sorted deterministically by file, line, column and rule code.

## Repair workflow

1. **Run** `npm run audit` and read the terminal summary, or open `reports/audit-report.html`.
2. **Triage criticals first.** AV001, AV004 and AV005 must be zero. Fix each at the source in the file named by the finding.
   - Token literal in a screen → replace with the nearest role token; if it is a new systematic color, add the token to all four mirrors and consume it.
   - Chart color literal → use a CSS variable or `useChartTokens()`.
   - Missing label → add `aria-label` / `alt`, or use `IconButton`, `Button` or visible text.
   - Secret-shaped literal in a doc or fixture → replace with a masked shape or describe it without the full token; never put a real-looking key in the app or the Agent Pack.
   - Env file or XSS sink → delete/rewrite; do not work around.
3. **Run** `npm run audit:test` (or `npm run test`) when you change a rule or add a module: rules need positive and negative fixtures and the test suites run `node --test` against compiled JS in real temp directories.
4. **Clean warnings too.** AV002 (unused token), AV003 (legacy utility/typo) and AV006 (dead link/stub) should also reach zero. The finished repository reports `score 100/100` and `RESULT: PASS - zero findings.`.
5. **Re-run until exit code 0.**

```text
npm run typecheck
npm run lint
npm run test
npm run audit
npm run build
```

Check the exit codes — a passing report with exit code `1` still fails CI. On PowerShell, check `$LASTEXITCODE` right after the command.

## Worked example: repairing a failing screen

Suppose `npm run audit` reports findings in `src/components/features/projects/ProjectsScreen.tsx` (the CLI prints the exact `file:line:column` and a one-line snippet). Triage them in this order:

| Code | Finding shape | Repair at the source |
| --- | --- | --- |
| **AV001** critical | A hardcoded class such as `<div className="flex bg-lime-300 text-white">` or an inline `style={{ color: "#fff" }}` on a `Card` header | Replace with token utilities: `bg-accent text-accent-ink` (never white text on an accent fill), or render a `<Badge tone="emerald">…</Badge>` from `@/components/ui/Badge` for a status pill. For chart colors use CSS variables via `useChartTokens()` in `src/components/charts/useChartTokens.ts`, never a literal. |
| **AV004** critical | A `<button type="button" onClick={close}><X size={16} /></button>` whose only child is an icon | Use `IconButton` from `@/components/ui/IconButton` with its required `label="Close project drawer"` and `<X size={16} aria-hidden="true" />` as the child, or add `aria-label="Close project drawer"` to the raw `<button>` and mark the icon `aria-hidden="true"`. For an `<img>`/`<Image>`, add meaningful `alt` or `alt=""` when decorative. |
| **AV006** warning | `href="#"` on a "View invoices" link, a bare `TODO` comment, or `"Coming soon"` copy | Point real navigation at a Next `Link` or `LinkButton href="/invoices"`; replace the stub copy with real seeded data or an `EmptyState`; remove the unfinished marker. If nothing exists to link to, remove the control rather than ship a dead link. |
| **AV005** critical | A provider-shaped secret literal in source, a fixture or docs, a committed `.env` file, or a `dangerouslySetInnerHTML`/`eval(`/`new Function(` sink | Delete the value and rotate it if it was real; use only masked shapes such as `av_live_••••••••••••4f2a` or `generateDemoKey()` / `maskDemoKey()` / `lastFour()` from `src/lib/ids.ts`. Never paste the raw value into a report. Replace HTML injection with React children and `eval`/`new Function` with explicit logic or `JSON.parse`. |

After editing, re-run from the repository root (PowerShell users: `npm.cmd run audit` if `npm.ps1` is blocked):

```text
npm run audit
```

Confirm the terminal prints `RESULT: PASS - zero findings.` with `score 100/100` and the command exits `0` (on PowerShell check `$LASTEXITCODE` right after the command). Then run `npm run typecheck`, `npm run lint`, `npm run test` and `npm run build` before reporting. If you changed a rule, also run `npm run audit:test` and add or update the positive/negative fixture in `packages/audit-cli/test/rules.test.ts`.

## Interpret the report JSON

`reports/audit-report.json` is UTF-8 with a trailing newline:

```json
{
  "meta": { "tool": "AgentVault Audit CLI", "version": "1.1.0", "generatedAt": "…", "durationMs": 0, "root": "…", "filesScanned": 0, "node": "v…" },
  "summary": { "total": 0, "critical": 0, "warning": 0, "rulesPassed": 6, "rulesTotal": 6, "score": 100, "status": "passed" },
  "rules": [{ "code": "AV001", "title": "…", "severity": "critical", "description": "…", "remediation": "…", "count": 0, "critical": 0, "warning": 0, "passed": true }],
  "findings": [{ "code": "AV001", "severity": "critical", "rule": "…", "file": "src/…", "line": 1, "column": 1, "message": "…", "snippet": "…" }]
}
```

`summary.status` is `passed`, `warnings` or `critical`. `summary.score = max(0, 100 − 25 × critical − 5 × warning)`.

## Adding a new rule

Use this pattern when the audit needs a new stable code (for example `AV007`):

1. Create `packages/audit-cli/src/rules/AV007.ts` exporting `av007Rule: Rule` (`code`, `title`, `severity`, `description`, `remediation`, `run(context)`). Use `createFinding({ code, severity, rule, file, content, index, message })` from `../text.js` and helpers such as `isAppSource`, `isJsxFile`, `isMarkupFile`, `isTextFile` and `forEachMatch` from `./shared.js`.
2. Register it in `packages/audit-cli/src/rules/index.ts` in code order.
3. Add the code, severity, and one-line summary to `HELP_TEXT` in `src/run.ts` and the rules table there; update the README rules table and the skill table above.
4. Add positive and negative tests to `packages/audit-cli/test/rules.test.ts` using `runRule(rule, { "src/…": "…" })` from `./helpers.js`. Include at least one case that must *not* be flagged.
5. Run `npm run test` and `npm run audit`; confirm the repository itself still reports zero findings, and that the HTML report renders the new rule's remediation.

## Common false positives and how to avoid them

- **Allowed color literals:** only `src/styles/tokens.css` in the app; the CLI's own HTML report template owns its palette (excluded package) — do not copy its styles into `src/`.
- **Masked keys and templates:** `av_live_••••••••••••4f2a`, `av_live_${randomChars(24)}` and `av_live_demo` are not findings. A 24-character alphanumeric literal after `av_live_` is.
- **Computed attribute values:** `title="Next page"` on an icon-only link is a valid accessible name; `{label}` expressions count as visible text, but `{pending ? <Spinner /> : null}` does not.
- **Real routes and attributes:** `href="/projects"` is fine; `placeholder="…"` / `<Placeholder` component names are not treated as stub copy (`<Placeholder` with a capital P is).
- **CSS declarations:** `flex-grow: 1;` in a stylesheet is valid CSS and not flagged; only class tokens are.

When a finding is a genuine false positive, fix the detection rule in the CLI and add a negative test for it. The CLI also supports scoped ignore files (`agentvault.audit.json`) and inline directives (`// audit-ignore [AV###]`, `// audit-ignore-next-line [AV###]`) for exceptional cases; use them only for confirmed false positives or generated files, never to silence real critical findings.

## Ignore support

- **`agentvault.audit.json`** at the scan target (or an ancestor) accepts `ignore`, `ignores`, `allow`, `allowlist`, `exclude`, `excludes`, `rules` (`{ "AV006": false }`), `ignoreRules`, `ignoreFiles` and `excludeFiles`. Entries can be rule codes (`"AV006"`), file globs (`"src/generated/**"`), or scoped objects such as `{ "rule": "AV001", "file": "src/legacy/**" }` or `{ "rules": ["AV001"], "path": "src/app/*.tsx" }`.
- **Inline directives** support same-line `// audit-ignore` after code, standalone `// audit-ignore` on its own line (ignores the next line), `// audit-ignore-next-line`, `// audit-ignore-line`, block comments such as `{/* audit-ignore AV001 */}`, and optional `AV###` codes (no codes = all rules on that line). `--format json` and `--readonly` work with ignores, so CI can emit a report without touching the target.
- Ignored findings are removed before summary counts, scoring and exit codes. Do not use either mechanism to avoid fixing a real AV001/AV004/AV005 finding.

## Anti-patterns

- **Do not silence the scanner instead of fixing the code:** no splitting a color or secret literal across strings, no moving code outside `src/` or renaming extensions to dodge AV001/AV004/AV005, and no hiding patterns in comments or docs. Only use `agentvault.audit.json` / `// audit-ignore` for confirmed false positives or generated files.
- **Do not weaken rules, skip files or edit the scanner ignore list** to make this repository pass. If a detection is wrong, fix the rule module in `packages/audit-cli/src/rules/` and add a negative fixture test.
- **Do not write a color literal anywhere in `src/**` outside `src/styles/tokens.css`** — no hex, `rgb()/rgba()`, `hsl()/hsla()`, inline `style={{ color: … }}` or default Tailwind palette utilities (`bg-white`, `text-gray-700`, `bg-lime-300`). Add a token only when the design system truly needs it, then update all four mirrors and consume it.
- **Do not "fix" AV002 by keeping an unused token** or by adding an entry only to `tokens/design_tokens.json`; either consume the token in app code or delete it from `tokens.css`, `@theme inline`, `tokens/design_tokens.json` and `AGENTS.md` §3.
- **Do not paper over AV004 with meaningless names** (`aria-label=""`, `aria-label="icon"`): use visible text, `IconButton label="…"`, or `aria-label`/`aria-labelledby`/`title` with the real action name, and keep decorative icons `aria-hidden="true"`. Do not rely on `placeholder` text as a form label.
- **Do not leave AV003 or AV006 warnings** or treat exit code `1` as acceptable because warnings are allowed by default. This repository ships with zero findings and zero warnings; replace legacy v3 utilities with v4 equivalents (`shrink-0`, `grow`, `text-ellipsis`, `transition-transform`) and remove dead links/stubs.
- **Do not paste secret-shaped values into findings, fixtures, screenshots or docs.** Mask them (for example `av_live_••••••••••••4f2a`) and rotate any real credential. Never commit `.env` or `.env.*` files other than `.env.example`.
- **Do not fix clipboard, CSV, link or integration issues with `fetch`, `dangerouslySetInnerHTML`, `eval`, `new Function` or a real network call.** Use React children, `src/lib/clipboard.ts`, `src/lib/csv.ts`, `src/lib/download.ts`, real Next routes and visibly labeled simulated behavior (`// Mock adapter: no network request is made.`).
- **Do not ignore the report artifacts or the JSON shape** when updating rules: `reports/audit-report.json` and `reports/audit-report.html` are generated outputs; rule titles, remediation text and HTML escaping belong in the CLI source and its tests.
