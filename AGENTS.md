# AGENTS.md — Agent Operating Guide for AgentVault

You are working in **AgentVault**, an open-source (MIT) Neo-Brutalist UI system, AI Agent Pack and CLI auditor for AI-agency client portals. This file is the operating manual for every coding agent (Claude Code, OpenCode, Cursor, Codex, humans). Read it fully before changing anything.

## 1. Instruction Hierarchy

1. **`SPEC.md` is locked.** It is the product contract. Never edit, reformat, regenerate or "fix" it. If something in the codebase seems to conflict with `SPEC.md`, change the code. If reality forces a deviation, document it in this file or code comments and report it — do not touch `SPEC.md`.
2. **`AGENTS.md` (this file)** defines how to build and verify work. Keep it accurate if the build adds commands or conventions.
3. **`.claude/rules/*`, `.claude/skills/*`, `.claude/commands/*`, `.claude/agents/*`, `.cursor/rules/agentvault.mdc`** elaborate on this file. They must never contradict `SPEC.md` or this file.
4. **Seeded demo path:** workspace "Northbeam AI Studio"; clients Kestrel Health, Harbor Freight Systems, Solis Commerce; current user Maya Okafor (Owner). Everything is client-side mock data. No backend, no API keys, no network requests.
5. **Open-source packaging (deviation from `SPEC.md` §2):** the project ships as one MIT-licensed repository. The paid tiers, prices and per-tier licenses described in `SPEC.md` §2 are retired and kept only because `SPEC.md` is locked. The root `LICENSE` is the only license that applies. Never add tier gating, upgrade prompts or tier-specific folders.

## 2. Stack and Environment

- Next.js App Router, React, TypeScript `strict`, Tailwind CSS v4 (CSS-first `@theme` via `@tailwindcss/postcss`), Lucide React, Recharts, Node 20+.
- Audit CLI: `packages/audit-cli`, TypeScript compiled with the project toolchain, tests with `node:test` against real temp directories (`fs.mkdtempSync(path.join(os.tmpdir(), ...))`).
- **Install first, then inspect `package.json` and installed typings before coding.** Do not guess package APIs or patch versions.
- **Cross-platform scripts only:** Node APIs (`node:fs`, `node:path`, `node:crypto`), npm scripts without bashisms. Forbidden in scripts/docs/CI: `rm -rf`, `cp -r`, `export VAR=1`, `/tmp/`, sed/awk one-liners, shell globs. Use `node -e` or dedicated `.mjs` scripts and `path.join`.
- **Zero external runtime fetches:** no Google Fonts, CDN images, analytics or remote icons. Fonts are local/system stacks defined in tokens.
- **Honest mock boundary:** label every simulated behavior in UI and in code comments (`// Mock adapter: no network request is made.`). Never imply a real integration, payment, email or AI call.

## 3. Locked Token Reference

All color is declared once in `src/styles/tokens.css`. Raw variables are prefixed `--av-*`; `@theme inline` maps them to Tailwind utilities; `tokens/design_tokens.json` mirrors them in W3C Design Tokens format. No literal color may appear anywhere else in `src/` (including charts, seed data and inline styles).

### 3.1 Color tokens

| Raw variable | Light | Dark | `@theme` key / Tailwind utilities | Use |
| --- | --- | --- | --- | --- |
| `--av-bg` | `#FFFDF5` | `#0F1014` | `--color-bg` → `bg-bg`, `text-bg` | Canvas |
| `--av-surface` | `#FFFFFF` | `#17191F` | `--color-surface` → `bg-surface` | Cards, tables, modals |
| `--av-muted` | `#F4F1E6` | `#20232B` | `--color-muted` → `bg-muted` | Wells, table headers, muted cards |
| `--av-inverse` | `#0B0B0F` | `#F7F5EA` | `--color-inverse` → `bg-inverse` | Inverted panels; pair with `text-bg` |
| `--av-ink` | `#0B0B0F` | `#F7F5EA` | `--color-ink` → `border-ink`, `bg-ink`, `text-ink`; `--color-fg` → `text-fg` | Borders, shadows, headings, primary text (fg strong-950) |
| `--av-text` | `#2B2B33` | `#D6D4CA` | `--color-sub` → `text-sub` | Body copy (text sub-700) |
| `--av-soft` | `#57575F` | `#A3A199` | `--color-soft` → `text-soft` | Secondary text, meta (soft-500) |
| `--av-disabled` | `#8C8C96` | `#6E6D67` | `--color-disabled` → `text-disabled` | Disabled controls only |
| `--av-white` | `#FFFFFF` | `#F7F5EA` | `--color-white-0` → `bg-white-0` | White-0; print sheet (nested `data-theme="light"`) |
| `--av-ink-subtle` | `color-mix(in srgb, var(--av-ink) 18%, transparent)` | same at 22% | `--color-ink-subtle` → `border-ink-subtle`, grid lines | Dividers, grid |
| `--av-accent` | `#D4F542` | `#D4F542` | `--color-accent` → `bg-accent`, `border-accent`, `text-accent` | Primary highlight fill; active nav; default acid lime |
| `--av-accent-ink` | `#0B0B0F` | `#0B0B0F` | `--color-accent-ink` → `text-accent-ink` | Text/icon on accent fills (always) |
| `--av-cyan` | `#35D6F2` | `#3BDFF5` | `--color-cyan` → `bg-cyan`, `border-cyan`, `text-cyan` | Secondary accent, info |
| `--av-coral` | `#FF5A5F` | `#FF6B70` | `--color-coral` → `bg-coral`, `border-coral`, `text-coral` | Destructive, overdue, danger |
| `--av-emerald` | `#22C55E` | `#3DDC84` | `--color-emerald` → `bg-emerald`, `border-emerald`, `text-emerald` | Success, paid, approved |
| `--av-amber` | `#FFB81C` | `#FFC24B` | `--color-amber` → `bg-amber`, `border-amber`, `text-amber` | Warning, pending, stale |

**Theme selectors:** light tokens on `:root, [data-theme="light"]`; dark overrides on `[data-theme="dark"]`; accent overrides after both: `[data-accent="cyan"]` sets `--av-accent: var(--av-cyan)`, `[data-accent="amber"]` sets `--av-accent: var(--av-amber)`. Default accent is lime. Apply `data-theme` and `data-accent` on `<html>`. Current theme is persisted in `agentvault:v1:appearance`.

**Text-on-fill rules (WCAG AA):**

- Accent fills (lime, cyan, coral, emerald, amber) always use `text-accent-ink` or `text-ink` (ink `#0B0B0F`). Never white text on these fills.
- On `bg-inverse`, use `text-bg` (contrast flips correctly with the theme).
- Avoid accent-colored small text on the light canvas. On dark surfaces, bold/large accent text is allowed only when contrast passes.
- Body copy: `text-sub` on `bg` / `bg-surface` / `bg-muted`; headings `text-fg`; meta `text-soft`. Disabled text never carries required information.
- `--av-disabled` and subtle border tokens are exempt from normal-text contrast; they must not be used for content.

### 3.2 Non-color tokens

| Token | Value | Tailwind / usage |
| --- | --- | --- |
| `--av-border` | `2px` | `border-2 border-ink` |
| `--av-border-bold` | `3px` | `border-[3px] border-ink` or theme `border-bold` |
| `--av-shadow-sm` | `3px 3px 0 var(--av-ink)` | `shadow-brutal-sm` (mapped via `@theme inline`) |
| `--av-shadow-md` | `5px 5px 0 var(--av-ink)` | `shadow-brutal-md` |
| `--av-shadow-lg` | `8px 8px 0 var(--av-ink)` | `shadow-brutal-lg` |
| `--av-scrim` | solid ink at token-defined opacity (`--av-ink` mixed) | overlay scrim; no blur |
| `--av-grid` | `24px` tile | grid-paper / blueprint background utilities |
| `--av-radius` | `0px` | square corners everywhere |
| `--font-display` | `"Archivo Black", "Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif` | `font-display`, weight 900, tight tracking |
| `--font-body` | `"Space Grotesk", "Segoe UI", "Helvetica Neue", Arial, sans-serif` | `font-body` / default sans |
| `--font-mono` | `"JetBrains Mono", "Cascadia Code", "SFMono-Regular", Consolas, "Liberation Mono", monospace` | `font-mono` for metrics, IDs, tags, timestamps, pills |

**Press physics:** interactive buttons and button-like links use a hard shadow (`shadow-brutal-sm` or `md`) and on `:active` translate by the matching offset (`active:translate-x-[3px] active:translate-y-[3px]`) with `active:shadow-none`. No transition on shadow blur (nothing is blurred).

When adding a token: declare raw value in `tokens.css`, map in `@theme inline`, add to `tokens/design_tokens.json`, use it in the app, and update this table. The audit CLI (AV002) fails on declared tokens that are never consumed.

## 4. Banned Patterns

- Hardcoded colors in `src/**` outside `tokens.css`: hex, `rgb()/rgba()`, `hsl()/hsla()`, named CSS colors, inline `style={{ color: ... }}` literals. Use tokens only. Recharts colors come from CSS variables resolved at runtime or from a typed token-name map (never hex).
- Default Tailwind palette utilities (`bg-white`, `text-black`, `bg-gray-*`, `text-red-*`, `bg-lime-*`, `border-slate-*`, …) and arbitrary color values (`bg-[#...]`, `text-[rgb(...)]`).
- Gradients as decoration, glassmorphism, `backdrop-filter`, blur shadows, glows, translucent soft overlays, rounded corners (`rounded-*` other than none).
- Deprecated Tailwind v3 utilities (`flex-shrink-0`, `flex-grow`, `overflow-ellipsis`, `decoration-slice`, `bg-opacity-*`, standalone `transform`/`filter`, etc.).
- Placeholder markers or filler anywhere: bare `TODO`/`FIXME` comments, `Lorem ipsum`, "coming soon", empty handlers, truncated code, dead `href="#"` links.
- Icons-only buttons/links without `aria-label`; `<img>`/`<Image>` without `alt`.
- Unsafe sinks: `dangerouslySetInnerHTML`, `eval`, `new Function`, `javascript:` links; secrets or non-masked `av_live_` keys in source/state/storage/audit payloads; committing `.env` files (only `.env.example` patterns are allowed, though the demo needs none).
- Bash-only scripts; `Date.now()` in seed data; network requests of any kind in the demo app; adding dependencies without a clear need (no UI kits, animation libraries, state libraries, date libraries).
- `any` types, non-null assertions used to silence real checks, unused imports/variables, `console.log` noise, React hydration-unsafe browser access (`window`/`localStorage` at module scope or during render).

## 5. Directory Map

```
AGENTS.md · SPEC.md · CLAUDE.md · OPENCODE.md · README.md          docs + agent guides
FIGMA_IMPORT.md · CONTRIBUTING.md                                    Figma token import guide + contributor guide
.cursor/rules/agentvault.mdc                                         Cursor rules
.claude/                                                             settings, commands, rules, skills, agents
.github/workflows/agentvault-audit.yml                               CI audit
db/supabase-schema.sql                                               optional multi-tenant Postgres + RLS
tokens/design_tokens.json                                            W3C tokens mirror
packages/audit-cli/src/                                              CLI: cli, run, audit, scanner, ignore, rules/AV001–AV006, reporters
packages/audit-cli/test/                                             node:test suites + fixtures
src/app/                                                             14 static routes: workspace layout + 11 pages (incl. /design-system), auth layout + login/signup, not-found
src/components/layout/                                               AppShell, Sidebar, SidebarNav, Topbar, MobileNav, ClientOrgSwitcher, CommandPalette, ThemeToggle, PageHeader, nav
src/components/ui/                                                   Button/IconButton/LinkButton, Badge, Card, Input/Select/Textarea/Field, Checkbox, Toggle/Switch, Tabs, Modal, Drawer, Table/DataTable, CodeCopyBox, Skeleton, EmptyState, Toast, Progress, Slider, Avatar
src/components/charts/                                               token-aware Recharts wrappers, ChartFrame, ChartLegend, useChartTokens
src/components/features/<route>/                                     screen-specific components (incl. design-system specimens)
src/data/                                                            mock-data.ts (aggregates projects, billing, approvals, library, operations seeds), seed.ts, selectors.ts
src/lib/                                                             safe-storage, clipboard, csv, download, format, ids, button-styles, status, use-focus-trap, cn
src/providers/                                                       AppStateProvider, ToastProvider
src/styles/tokens.css                                                single source of color/theme tokens
src/types/                                                           domain types
reports/                                                             generated audit output (gitignored artifacts)
scripts/                                                             run-tests.mjs
action.yml                                                           reusable GitHub Action wrapping the audit CLI
docs/                                                                README images, demo GIF and social preview
```

Rules: routes stay thin (compose feature components); primitives are reusable and prop-driven; screen-only components live under `features/<route>/`; no barrel-file sprawl; no business logic inside UI primitives.

## 6. Architecture and State Rules

- **Seed data** is fixed, typed and deterministic: focused collection modules under `src/data/` (`projects.ts`, `billing.ts`, `approvals.ts`, `library.ts`, `operations.ts`) are aggregated by `src/data/mock-data.ts`, re-exported by `src/data/seed.ts`, and deep-cloned per session by `createSeedWorkspace()`. Coverage is Jul–Dec 2026. "Current month" is always December 2026, never the runtime clock. Currency via `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`; dates formatted deterministically from ISO strings (no timezone drift).
- **Selectors** in `src/data/selectors.ts` compute every aggregate (monthly spend, revenue, margin, model cost split, cache hit ratio, quota percent, invoice totals, pending approvals, filtered rows). Screens must not duplicate arithmetic. Overview, Usage, quota meter and CSV export all read the same `usageEvents` through these selectors so numbers always agree.
- **App shell and imports:** `AppShell` composes the collapsible `Sidebar` (collapsed state is local, not persisted), `Topbar`, `MobileNav`, and the `CommandPalette` overlay opened with Ctrl+K / Cmd+K. `ClientOrgSwitcher` navigates to `/projects?client=<clientId>` using valid seed client ids (`cli_kestrel`, `cli_harbor`, `cli_solis`). Screens import primitives directly from `@/components/ui/<Name>` (for example `@/components/ui/Button`, `@/components/ui/DataTable`, `@/components/ui/Checkbox`); there is no barrel `index.ts`.
- **Provider:** `AppStateProvider` (`"use client"`) wraps the root layout; `ToastProvider` provides global toasts. Immutable updates run through named `AppStateProvider` actions using `makeAuditEvent()` (default actor `OWNER_ACTOR`, Maya Okafor, Owner) and `withAudit()`. Every mutation validates, updates state immutably, appends an `AuditEvent` and persists.
- **Persistence:** `agentvault:v1:appearance` (`{ theme, accent }`) and `agentvault:v1:workspace` (versioned mutable slice `WorkspaceState`: `brandName`, `projects`, `approvals`, `invoices`, `members`, `apiKeys`, `integrations`, `auditEvents`, `webhookDeliveries`). All access goes through `src/lib/safe-storage.ts` (SSR guard, try/catch, JSON validation via `isAppearance()`/`isWorkspaceState()`, version/shape check, fallback to seed). Initial render is always seed data; hydrate in `useEffect`; persist only after hydration completes. Never write seed over stored state before hydration finishes. Adding a persisted slice means updating `WorkspaceState`, `createSeedWorkspace()` and the `arrayKeys` list in `isWorkspaceState()`.
- **Theme/accent:** an inline script in the root layout reads the appearance key pre-paint (inside try/catch) to set `data-theme` and `data-accent` on `<html>`; the provider keeps them in sync afterward. Defaults: `light`, `lime`.
- **Reset:** Settings → Danger zone requires typing `RESET WORKSPACE`; it clears both keys, restores seed + default appearance, then reloads/states reset.
- **Transient data:** generated API keys and magic-link email values live only in component state; raw demo keys are never persisted or written to audit payloads (store `prefix`, `last4`, `masked`).
- **Client/server split:** pages may be Server Components rendering a client feature component. All interactive screens, charts, overlays and provider consumers are `"use client"`. No `fetch`, cookies, server actions or route handlers are needed.
- **Overlays and toasts:** use the shared `Modal`, `Drawer` and `ToastProvider` primitives. Toasts announce via polite live region; dialogs set `role="dialog" aria-modal="true"`, labelled title, Esc/scrim close, focus restore, and body scroll lock. One overlay at a time.
- **Audit event actions:** `approval.approved`, `approval.changes_requested`, `approval.comment_added`, `project.created`, `project.status_changed`, `deliverable.updated`, `invoice.created`, `invoice.sent`, `invoice.paid`, `invoice.draft_deleted`, `member.invited`, `member.invite_revoked`, `key.created`, `key.revoked`, `integration.enabled`, `integration.disabled`, `integration.test_sent`, `settings.branding_updated`, `settings.workspace_reset`. `AuditEvent.action` is a string; add new action names here and keep payloads plain JSON-safe objects, shown in the payload inspector.
- **IDs:** human-readable seed IDs; runtime IDs use `crypto.randomUUID()` when available with a counter-based fallback in `src/lib/ids.ts`. Never `Math.random()` for secrets; demo key generation uses `crypto.getRandomValues`.

## 7. Build Sequence

Follow this order so each layer is verified before dependents are written:

1. **Scaffold:** Next.js App Router + TypeScript strict + Tailwind v4 + Lucide + Recharts; verify dev server and build. Inspect installed APIs.
2. **Tokens and theme:** `src/styles/tokens.css`, `@theme inline` mapping, grid backgrounds, press utility, `tokens/design_tokens.json`, and inline pre-paint theme script.
3. **Types, seed, selectors, safe storage, providers, lib helpers.**
4. **UI primitives** and chart wrappers; each primitive must be accessible and token-clean.
5. **App shell:** sidebar, topbar, mobile drawer, theme toggle, page header, toasts, not-found.
6. **Screens:** Overview → Projects → Usage → Invoices → Approvals → Team → Vault → Audit Log → Integrations → Settings → Login/Signup → Design System. Wire persistence and audit events as each screen is built.
7. **Print invoice** (`@media print` + nested `data-theme="light"` sheet using `bg-white-0`).
8. **Agent Pack:** `CLAUDE.md`, `OPENCODE.md`, `.cursor/rules/agentvault.mdc`, `.claude/settings.json`, commands, rules, skills, security agent. Keep consistent with this file.
9. **Audit CLI + CI + Supabase schema + README.**
10. **Verification pass:** run everything in §8, audit CLI reports zero critical findings, browser pass at 390px / 1440px in light and dark, confirm `SPEC.md` is unchanged.

## 8. Verification Commands

Run from the repo root unless noted. All scripts must be cross-platform Node/npm commands.

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies (no `.env` needed) |
| `npm run dev` | Start Next.js dev server; verify zero console errors |
| `npm run build` | Production build must succeed |
| `npm run lint` | ESLint (flat config) with Next.js + TypeScript rules |
| `npm run typecheck` | `tsc --noEmit` in strict mode |
| `npm run test` | Run audit CLI tests (`node --test` on the built CLI tests) |
| `npm run audit` | Build CLI if needed, then run it against the repo root; writes `reports/audit-report.json` and `reports/audit-report.html`; exits 1 on critical findings |
| `node packages/audit-cli/dist/cli.js --help` | CLI usage and flags: `--target <path>` / `--root <path>`, `--tokens <path>`, `--rules <codes>`, `--format <terminal\|json\|html\|github>`, `--out <file>`, `--strict` / `--fail-on-warnings`, `--readonly` (never writes inside the target), legacy `--json`/`--html`/`--no-html`, `--version`; ignore via `agentvault.audit.json` or inline `// audit-ignore` |
| `npm run audit:test` | CLI package tests (alias also reachable via `npm --prefix packages/audit-cli test`) |

Manual browser checks every UI change: keyboard tab order and focus rings, 390px and 1440px layouts, light and dark themes, reload persistence, empty-filter states, Esc/scrim closing overlays, toast announcements, `CodeCopyBox` clipboard success/failure toasts, `Checkbox`/`Toggle` keyboard states, collapsed sidebar labels, Ctrl+K `CommandPalette` filtering and focus restore, `ClientOrgSwitcher` -> `/projects?client=<id>`, CSV download contents, and print preview for `/invoices`.

## 9. Workflows

- **New route:** use `.claude/skills/brutalist-page/SKILL.md`. Add nav entry only if it belongs in the sidebar; update `/design-system` only for new primitives. Include heading structure, loading-free static seed, empty states, audit hooks and persistence if mutable.
- **New token:** update all four mirrors (`tokens.css`, `@theme inline`, `tokens/design_tokens.json`, this file's table) and consume the token somewhere real. Never add a token "for later".
- **New audit rule:** add a dedicated module under `packages/audit-cli/src/rules/`, register it, assign severity, add positive + negative fixtures/tests, document it in README and the CLI help, and ensure the finished repo still passes.
- **New interactive state:** add typed action to the provider, audit event if meaningful, persistence via existing storage slice, UI feedback (toast/announcement), and a reload check.
- **UI audit repairs:** use `.claude/skills/audit-ui/SKILL.md`; fix real findings at the source. `agentvault.audit.json` and inline `// audit-ignore` exist for confirmed false positives or generated files — never use them to hide critical findings or bypass `npm run audit`.
- **Database work:** only `db/supabase-schema.sql` (and future migrations) per `.claude/skills/add-supabase-table/SKILL.md`; every table gets `workspace_id`, RLS enabled, explicit policies and indexes. The demo app must not import the Supabase client.
- **Security review:** run `.claude/agents/security-auditor.md` checklist before shipping: secrets, `.env` files, XSS sinks, unsafe links, clipboard/CSV injection, raw key leakage, RLS coverage, dead links.

## 10. Definition of Done (per change)

- [ ] Typecheck, lint, tests, audit CLI and production build pass (or the failing step is unrelated and reported).
- [ ] No literal colors, banned utilities, placeholder markers or dead controls introduced.
- [ ] Works at 390px and 1440px in both themes; keyboard and screen-reader labels correct.
- [ ] Mutations persist across reload and append the right audit event; reset restores seed.
- [ ] Simulated behavior is visibly labeled as demo/mock.
- [ ] `SPEC.md` untouched (verify with a hash or `git diff -- SPEC.md` once git exists).

## 11. Security and Honesty Rules

- Never persist raw API keys, passwords or tokens. Seed credentials/keys are masked (`av_live_••••••••••••4f2a`) and clearly fake.
- Magic links, invites, payments, webhook tests and AI usage are simulations: label them. No hidden network calls, no fake "live" indicators, no invented compliance claims.
- Escape all rendered user input by default (React). No `dangerouslySetInnerHTML`, no HTML injection from comments or form fields.
- CSV export: escape quotes and neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`) at cell start for text fields; keep numeric columns numeric where safe.
- Clipboard calls handle rejection and show an error toast with fallback.
- External links, if any exist, use `rel="noopener noreferrer"`; prefer no external links at all. The one exception is the top-bar repository link from `src/lib/site.ts`, which renders only when `NEXT_PUBLIC_DEMO_REPO_URL` is set. Auth screens must contain zero dead links.
- `.claude/settings.json` denies reads of `.env*` and destructive shell commands (deny takes precedence over allow); keep it valid JSON and conservative.
- Supabase schema: RLS enabled on every table, `auth.uid()`-based membership helper with `security definer` and fixed `search_path`, no `using (true)` policies, separate policies per operation, client roles limited to their own workspace data.

## 12. Agent Pack Map

| Path | When to use |
| --- | --- |
| `.claude/commands/review.md` | Before finishing any task: full verification + spec-compliance review |
| `.claude/commands/new-module.md` | Scaffolding a new feature module end to end |
| `.claude/rules/code-style.md` | TypeScript, file layout, script portability, comment rules |
| `.claude/rules/design-tokens.md` | Any styling, chart or theme change |
| `.claude/rules/testing.md` | Writing or running tests, CI expectations |
| `.claude/skills/brutalist-page/SKILL.md` | Adding a route/page |
| `.claude/skills/audit-ui/SKILL.md` | Running the audit CLI and repairing findings |
| `.claude/skills/add-supabase-table/SKILL.md` | Adding tables, RLS policies and typed hooks |
| `.claude/agents/security-auditor.md` | Security audit before release |
| `OPENCODE.md` / `CLAUDE.md` / `.cursor/rules/agentvault.mdc` | Tool-specific entry points mirroring this guide |


