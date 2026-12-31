# CLAUDE.md — AgentVault entry point for Claude Code

`AGENTS.md` is the operating manual. Read it fully before changing anything; `SPEC.md` is the locked product contract and must never be edited, reformatted or regenerated.

## Fast orientation

- **Product:** AgentVault — an open-source (MIT) Neo-Brutalist client portal UI system, AI Agent Pack and zero-API-key CLI auditor for AI agencies.
- **Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS v4 (CSS-first `@theme inline`), Lucide React, Recharts.
- **Demo path:** workspace "Northbeam AI Studio", clients Kestrel Health / Harbor Freight Systems / Solis Commerce, current user Maya Okafor (Owner). December 2026 is always "this month".
- **Data boundary:** everything is deterministic client-side seed data. Focused collections in `src/data/` (`projects.ts`, `billing.ts`, `approvals.ts`, `library.ts`, `operations.ts`) are aggregated by `src/data/mock-data.ts`, exposed through `src/data/seed.ts` (`createSeedWorkspace()`) and summarized only by `src/data/selectors.ts`. No backend, no `fetch`, no API keys, no network requests. Every simulated behavior must be labeled as a demo in UI copy and code comments (`// Mock adapter: ...`).
- **Shell and imports:** workspace pages render inside `AppShell` (collapsible `Sidebar`, `Topbar`, `MobileNav`, `ClientOrgSwitcher`, Ctrl+K / Cmd+K `CommandPalette`). Import UI primitives directly by file from `@/components/ui/<Name>` (for example `@/components/ui/Button`, `@/components/ui/Checkbox`, `@/components/ui/DataTable`, `@/components/ui/Toggle`, `@/components/ui/CodeCopyBox`); there is no barrel `index.ts`.
- **Single color source:** `src/styles/tokens.css`. No literal colors anywhere in `src/**` outside that file (and no default Tailwind palette utilities). Mirrors: `@theme inline` in `tokens.css`, `tokens/design_tokens.json`, `AGENTS.md` §3.

## Commands (PowerShell-safe on Windows: use `npm.cmd` / `npx.cmd`)

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run lint` | ESLint flat config |
| `npm run typecheck` | `tsc --noEmit` strict |
| `npm run test` | Build + run audit CLI `node:test` suites via `scripts/run-tests.mjs` |
| `npm run audit` | Build + run the audit CLI on this repo (`reports/audit-report.json` + `.html`) |
| `npm run audit:test` | Build + run the CLI test suites (`scripts/run-tests.mjs`) |
| `npm run build` | Production build |
| `node packages/audit-cli/dist/cli.js --help` | CLI flags and exit codes |

## Claude Code pack map

| Path | When to use |
| --- | --- |
| `.claude/commands/review.md` | Before finishing any task: verification + spec compliance |
| `.claude/commands/new-module.md` | Scaffolding a feature module end to end |
| `.claude/rules/code-style.md` | TypeScript, layout, script portability, comment rules |
| `.claude/rules/design-tokens.md` | Any styling, chart or theme change |
| `.claude/rules/testing.md` | Writing/running tests and CI expectations |
| `.claude/skills/brutalist-page/SKILL.md` | Adding a route/page |
| `.claude/skills/audit-ui/SKILL.md` | Running the audit CLI and repairing findings |
| `.claude/skills/add-supabase-table/SKILL.md` | Adding a tenant-scoped table with RLS |
| `.claude/agents/security-auditor.md` | Security review before release |
| `.claude/settings.json` | Conservative deny list for `.env*` reads and destructive shell commands |

## Non-negotiables

1. `SPEC.md` is read-only. Verify with `(Get-FileHash -LiteralPath .\SPEC.md -Algorithm SHA256).Hash` on Windows or `sha256sum SPEC.md` elsewhere after any change; expected `FBE72089E43B7BD2EA801E03DB26801F6BB92430CC1D55195CC4EF54AA160CCC`.
2. Persistence keys are `agentvault:v1:appearance` and `agentvault:v1:workspace`, accessed only through `src/lib/safe-storage.ts`. Render seed first, hydrate in `useEffect`, persist only after hydration.
3. Every mutation goes through an `AppStateProvider` action that validates, updates state immutably, appends an `AuditEvent` (via the provider's `makeAuditEvent()` / `withAudit()` helpers) and persists. Never persist raw API keys, passwords or magic-link emails — only `prefix`, `last4`, `masked`. When adding a persisted slice, update `WorkspaceState` (`src/types/index.ts`), `createSeedWorkspace()` (`src/data/seed.ts`) and `isWorkspaceState()` (`src/lib/safe-storage.ts`).
4. No placeholder markers, empty handlers, dead links, `any`, unsafe sinks or unused code. No bash-only scripts.
5. Finish with `npm run typecheck`, `npm run lint`, `npm run test`, `npm run audit` (zero critical findings and zero warnings) and `npm run build`.

## Design system quick facts

- Square corners (`--av-radius: 0px`), ink borders (`2px`, bold `3px`), hard offset shadows (`3px / 5px / 8px`, zero blur), press physics (`active:translate-x-[3px] active:translate-y-[3px] active:shadow-none`).
- Local/system font stacks only: Archivo Black (display), Space Grotesk (body), JetBrains Mono (mono). No Google Fonts or external assets.
- Accent fills always pair with `text-accent-ink` (ink `#0B0B0F`), never white text.
- Shared primitives live in `src/components/ui/` (imported directly by file), charts in `src/components/charts/` (token-aware wrappers using `useChartTokens()` and `ChartFrame`), and screen-specific components in `src/components/features/<route>/`. Routes stay thin. `/design-system` documents the 11 core sections with live specimens and copyable TSX via `src/components/features/design-system/`.
