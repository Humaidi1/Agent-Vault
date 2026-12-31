# Testing rules

These rules elaborate `AGENTS.md` §2, §7, §8 and §10 and `SPEC.md` §13. Tests are plain Node (`node:test`) against compiled JavaScript with real temporary directories — no extra test framework, no shell globs, no bashisms.

## What to test

### Audit CLI (`packages/audit-cli`)

- **Scanner:** skips `node_modules`, `.next`, `dist`, `out`, `.git`, `coverage`, `reports`, lock files, source maps, `*.tsbuildinfo`, binary files (null-byte sniff) and the CLI package itself; returns files in deterministic sorted order; throws `ScanError` for missing roots and non-directories.
- **AV001:** positive hex (`#rgb`, `#rrggbb`, `#rrggbbaa`), `rgb()/rgba()`, `hsl()/hsla()`, inline style color literals and default Tailwind palette utilities; negative token-only utilities and `tokens.css` itself.
- **AV002:** parses `--av-*` declarations and `@theme inline` mappings, skips `/* @internal */` tokens, reports tokens referenced nowhere outside `tokens.css` (self-only usage counts as unused), and accepts color/shadow/font utility consumption.
- **AV003:** removed Tailwind v3 utilities (`flex-shrink-0`, `flex-grow`, `overflow-ellipsis`, `decoration-slice`, `decoration-clone`, `*-opacity-*`), standalone `transform`/`filter` class tokens, denylisted class typos and malformed arbitrary `[...` values; CSS declarations (`flex-grow: 1`) must not be flagged.
- **AV004:** `<img>` / `<Image>` without `alt`; icon-only `<button>`, `<a>` and `<Link>` without `aria-label` / `aria-labelledby` / `title`; negative cases with visible text, `{label}` expressions, alt text or decorative `alt=""`.
- **AV005:** secret-shaped patterns (AWS key id, private key block, JWT-like token, `sk_live_`, `ghp_`, `xox[baprs]-`, `AIza…`, raw `av_live_` with 16+ secret characters), committed `.env` / `.env.*` files, and unsafe sinks (`dangerouslySetInnerHTML`, `eval(`, `new Function(`). Secret bodies must never appear in findings or reports; masked placeholders such as `av_live_••••••••••••4f2a` and `.env.example` must stay clean.
- **AV006:** `href="#"`, empty `href`, `javascript:` hrefs, bare `TODO` / `FIXME`, `<Placeholder`, "Coming soon", "Lorem ipsum" in markup/script files only; real routes and `placeholder` attributes stay clean.
- **Reporters:** JSON shape (`meta`, `summary`, `rules`, deterministically sorted `findings`), terminal output with and without color, HTML is self-contained and escapes every dynamic value (a finding containing `<script>…</script>` must render as `&lt;script&gt;` and the report must contain no `<script>` tag or remote URL).
- **CLI:** exit `0` (clean or warnings by default), `1` (critical or warnings with `--strict` / `--fail-on-warnings`), `2` (bad flags, missing values, missing paths, file roots, invalid `agentvault.audit.json`); `--help`, `--version`, `--target`, `--root`, `--tokens`, `--rules`, `--format terminal|json|html|github`, `--out`, `--strict`, `--readonly`, `--json`, `--html`, `--no-html`; default `reports/audit-report.json` + `.html`; `--readonly` never writes inside the target; root auto-discovery from a nested directory; `agentvault.audit.json` and inline `// audit-ignore` remove findings before scoring/exit codes; smoke run against the real repository expecting zero critical findings.
- **Rule coverage:** one CLI exit-code test per AV001–AV006 (critical rules exit `1` by default; warning rules exit `0` by default and `1` with `--strict`), plus a clean fixture per rule.

### App logic (when adding tests)

- **Selectors** in `src/data/selectors.ts` are pure functions over seed data. Assert invariants such as `usageEvents` cache fields (`uncachedInputTokens === inputTokens - cachedInputTokens`), December 2026 quota percent within 70–78%, invoice totals, pending approval counts and model cost splits summing to monthly spend.
- **Persistence wrapper** `src/lib/safe-storage.ts`: guard against non-browser environments, corrupted JSON, wrong `version` and missing slice keys; it must return `null`/fallbacks rather than throwing. Any test touching `localStorage` needs a minimal in-memory stub installed on `globalThis` and cleaned up afterwards.
- **CSV export** `src/lib/csv.ts`: quotes, commas, newlines and formula-prefix neutralization (`=`, `+`, `-`, `@`) for text cells; numeric columns stay numeric.
- **Formatting** `src/lib/format.ts`: deterministic date and USD formatting using fixed ISO strings (no reliance on the machine timezone or `Date.now()`).

New CLI rules need positive and negative fixtures, registration in `packages/audit-cli/src/rules/index.ts` (`allRules` in AV001…AV006 order), documentation in the rule's `description`, the `HELP_TEXT` in `packages/audit-cli/src/run.ts` and `README.md`.

## Layout and helpers

- Tests live in `packages/audit-cli/test/*.test.ts` and compile to `packages/audit-cli/dist-test/test/*.test.js` through `packages/audit-cli/tsconfig.test.json`.
- `test/helpers.ts` exposes `createFixture(files)` using `fs.mkdtempSync(path.join(os.tmpdir(), "av-audit-"))` and `runRule(rule, files)`. Always register fixtures created outside `runRule` in an `after()` hook and remove them with `fs.rmSync(root, { recursive: true, force: true })`.
- CLI process tests use `spawnSync(process.execPath, [cliPath, ...args], { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } })` so they work on Windows without a shell.
- Never use shell globs (`node --test test/*.test.js`) or paths like `/tmp`; `scripts/run-tests.mjs` enumerates compiled test files with `fs.readdirSync` and spawns `node --test` on the sorted list.

## How to run

```text
npm run test          # compiles CLI + tests, runs every node:test suite
npm run audit:test    # same alias at the root
npm --prefix packages/audit-cli test
```

On Windows PowerShell use `npm.cmd` if `npm.ps1` is blocked. `npm run test` runs `audit:build` and `audit:test:build` first, so stale output never hides a failure.

## CI expectations

`.github/workflows/agentvault-audit.yml` runs on every push and pull request with Node LTS and npm cache:

1. `npm ci`
2. `npm run audit:build`
3. `npm run lint`
4. `npm run typecheck`
5. `npm run test`
6. `npm run audit` — must exit `0`; any critical finding fails the job
7. `node packages/audit-cli/dist/cli.js --target ./src --tokens ./src/styles/tokens.css --format html --out reports/source-audit-report.html --readonly --strict` — read-only source audit with the new flags; fails on warnings
8. The local `action.yml`, run against this repository
9. `npm run build`
10. Upload `reports/` with `actions/upload-artifact` and `if: always()`

No repository secrets are needed. A change that makes a rule pass by weakening it, editing fixtures to hide a real problem or using `agentvault.audit.json` / `// audit-ignore` to silence real findings is not acceptable — fix the source. Ignore mechanisms are only for confirmed false positives or generated files.

## Manual verification checklist for UI changes

Automated rules cover only a subset of accessibility. Before shipping any UI change, verify in the browser at **390px** and **1440px**, in **light** and **dark** themes (and each accent where relevant):

- [ ] Keyboard tab order reaches every control; focus rings stay visible; skip link works; no focus traps outside open overlays.
- [ ] Overlays (`Modal`, `Drawer`, mobile nav) move focus in, trap it, close on Esc and scrim click, and return focus to the trigger; body scroll locks.
- [ ] Toasts announce via the polite live region and dismiss cleanly.
- [ ] Forms show visible labels, inline errors linked by `aria-describedby`, `aria-invalid`, and disabled/pending states.
- [ ] Tabs respond to arrow keys and Home/End; tables expose `aria-sort`; switches expose `role="switch"` + `aria-checked`.
- [ ] Charts keep their text alternative (summary, legend, hidden data table).
- [ ] No horizontal body scroll; wide tables scroll inside bordered wrappers; drawers/modals are edge-to-edge on mobile.
- [ ] Mutations persist across reload; Settings → Danger zone `RESET WORKSPACE` restores seed and default appearance; corrupting the storage keys falls back to seed.
- [ ] CSV downloads use the filtered rows; clipboard copy works and surfaces failures; print preview for `/invoices` shows only the white invoice sheet.
- [ ] No console errors or hydration warnings; no network requests in the Network panel.
- [ ] `(Get-FileHash -LiteralPath .\SPEC.md -Algorithm SHA256).Hash` is still `FBE72089E43B7BD2EA801E03DB26801F6BB92430CC1D55195CC4EF54AA160CCC`.
