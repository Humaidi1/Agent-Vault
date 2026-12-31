# OPENCODE.md — AgentVault entry point for OpenCode

Read `AGENTS.md` in full first. It is the operating manual; `SPEC.md` is the locked product contract and must never be edited.

## What this repo is

AgentVault is an open-source (MIT) Neo-Brutalist UI system, AI Agent Pack and static audit CLI for AI-agency client portals. The demo app is a Next.js 16 App Router + React 19 + TypeScript strict + Tailwind CSS v4 workspace for "Northbeam AI Studio" with fixed seed data (Jul–Dec 2026). There is no backend, no network access and no API keys — all behavior is deterministic client-side simulation and must be labeled as such.

## Commands

```text
npm install                 install dependencies
npm run dev                 Next.js dev server on http://localhost:3000
npm run lint                ESLint
npm run typecheck           tsc --noEmit (strict)
npm run test                compile + run audit CLI node:test suites
npm run audit               compile + audit this repo -> reports/audit-report.json + .html
npm run build               production build
node packages/audit-cli/dist/cli.js --root . --no-html
node packages/audit-cli/dist/cli.js --target ./src --tokens ./src/styles/tokens.css --format html --out reports/sample-audit-report.html --readonly
```

On Windows PowerShell, call `npm.cmd` / `npx.cmd` if `npm.ps1` is blocked. Every script is cross-platform Node/npm; never add bashisms.

## Route and state map

| Route | Screen | Mutable state |
| --- | --- | --- |
| `/` | Overview — KPIs, spend vs revenue chart, milestone strip, pending approvals, quick actions | deep links only |
| `/projects` | Kanban/table, filters (incl. `?client=<id>` from `ClientOrgSwitcher`), deliverable drawer, new project | `projects` |
| `/usage` | Usage KPIs, model/cache charts, run ledger, CSV export | filter state only |
| `/invoices` | Summary cards, ledger, new invoice modal, details drawer, print sheet | `invoices` |
| `/approvals` | Queue, detail, approve/request changes, comment threads/replies | `approvals` |
| `/team` | Members, invites, API keys (raw key shown once in component memory only) | `members`, `apiKeys` |
| `/vault` | Prompt/asset library with copy and preview | read-only |
| `/audit-log` | Activity ledger, payload inspector, webhook deliveries | read-only |
| `/integrations` | Integration toggles and simulated test payloads | `integrations`, `webhookDeliveries` |
| `/settings` | Branding, theme, accent, plan, danger-zone reset (`RESET WORKSPACE`) | `brandName`, appearance |
| `/design-system` | 11 sections × 5 sub-tabs (Anatomy, Variants, Sizes, States, Matrix), runtime token panel, copyable TSX | local specimen state |
| `/login`, `/signup` | Split-screen simulated auth + magic-link sent state | local form state |
| 404 (`src/app/not-found.tsx`) | Styled not-found page with link home | — |

Workspace pages render inside `AppShell`: collapsible `Sidebar` (collapsed state local, not persisted), `Topbar`, `MobileNav`, `ClientOrgSwitcher`, and the `CommandPalette` opened with Ctrl+K / Cmd+K. `ClientOrgSwitcher` navigates to `/projects?client=<clientId>` for `cli_kestrel`, `cli_harbor`, `cli_solis`.

## Implementation rules

1. **Tokens:** `src/styles/tokens.css` is the only place colors are declared. App code uses token utilities (`bg-bg`, `bg-surface`, `bg-muted`, `bg-inverse`, `text-fg`, `text-sub`, `text-soft`, `text-disabled`, `border-ink`, `border-ink-subtle`, `bg-accent`, `text-accent-ink`, `bg-cyan`, `bg-coral`, `bg-emerald`, `bg-amber`, `bg-scrim`, `bg-white-0`, `shadow-brutal-*`, `font-display`, `font-body`, `font-mono`). Never use hex/rgb/hsl literals, inline style colors, default Tailwind palette utilities, gradients, rounded corners, blur or translucent overlays.
2. **State:** `AppStateProvider` exposes `hydrated, state, theme, accent, setTheme, saveBranding, createProject, updateProjectStatus, updateDeliverable, approveArtifact, requestChanges, addComment, replyToComment, createInvoice, sendInvoice, markInvoicePaid, deleteDraftInvoice, inviteMember, revokeInvite, createApiKey, revokeApiKey, setIntegrationConnected, sendIntegrationTest, resetWorkspace, toast`. Add a typed action for every new mutation, append an `AuditEvent` via the provider's `makeAuditEvent()` / `withAudit()` helpers from the catalog in `AGENTS.md` §6 (add new action names to that catalog and the docs; `AuditEvent.action` is a plain string, there is no `AuditAction` union), and persist through the existing storage slice.
3. **Storage:** `src/lib/safe-storage.ts` only. Keys `agentvault:v1:appearance` and `agentvault:v1:workspace`. Hydration runs in one post-mount effect; never read `window`/`localStorage` during render or at module scope; never overwrite stored state before hydration completes.
4. **Access:** native `<button>` elements need text or `aria-label`. Prefer `Button`, `IconButton` (requires `label`), `LinkButton`, `Modal`, `Drawer`, `Tabs`. Dialogs use `useFocusTrap` via `Modal`/`Drawer`; only one overlay at a time.
5. **Determinism:** "current month" is December 2026, not the runtime clock. Format currency with `formatUsd`, dates from ISO strings with `formatDate`, IDs with `createId()` / `crypto.randomUUID()` helpers. No `Date.now()` in seed data, no `Math.random()` for secrets.
6. **CSV:** use `src/lib/csv.ts` — RFC-4180 quoting plus formula-prefix neutralization for text fields. Downloads go through `src/lib/download.ts` (Blob + temporary anchor).
7. **Simulated behavior:** magic links, invites, payment, webhook tests and usage telemetry are simulations. Label them in UI copy and annotate code with a comment such as `// Mock adapter: no network request is made.`
8. **Finish:** typecheck, lint, tests, `npm run audit` (zero critical findings) and production build. Verify the `SPEC.md` SHA-256 is unchanged.

## Agent Pack

Claude Code reads `CLAUDE.md`, `.claude/settings.json`, `.claude/commands/*`, `.claude/rules/*`, `.claude/skills/*`, `.claude/agents/security-auditor.md`. Cursor reads `.cursor/rules/agentvault.mdc`. OpenCode reads this file and `AGENTS.md`. Keep all of them consistent with `AGENTS.md` and `SPEC.md`.
