# AgentVault — Product Specification

> **Status:** Locked. This document is the single source of truth for the build.
> **Change rule:** After this file is written it must not be edited for the remainder of the build. If implementation reality diverges, record the decision in `AGENTS.md` or code comments — never here.

## 1. Product Identity

| Field | Value |
| --- | --- |
| Name | **AgentVault** |
| Category | Vertical B2B Neo-Brutalist UI System + AI Agent Pack + CLI Code Auditor |
| Domain | AI Agency Client Portal |
| Seeded workspace | **Northbeam AI Studio** |
| Seeded client orgs | **Kestrel Health**, **Harbor Freight Systems**, **Solis Commerce** |
| Default plan shown in UI | Pro Agency (quota meter reflects that plan) |
| Target buyer | AI agencies and boutique studios that deliver client work through LLM agents |
| Demo mode | 100% client-side, seeded and persisted in `localStorage`; zero API keys required |

## 2. Commercial Packaging

Sold on Gumroad. The single repository is the full build; packaging is a distribution split of the same verified code.

| Tier | Price | Contents | License boundary |
| --- | --- | --- | --- |
| **Lite** (lead magnet) | Free | Design tokens (`tokens.css`, `design_tokens.json`, Tailwind theme), UI primitives, Overview, Projects, Usage, Vault screens, audit CLI (source + rules) | Personal evaluation and one internal demo. No client resale, no removal of license notices |
| **Solo** | $69 | Full 12-screen portal, all seeded data, CSV export, print invoice, audit CLI, CI workflow, Supabase schema | One developer, unlimited personal and client projects, non-exclusive; no SaaS redistribution |
| **Pro Agency + AI Pack** | $199 | Everything in Solo plus the complete AI Agent Pack (`CLAUDE.md`, `AGENTS.md`, `OPENCODE.md`, `.cursor/`, `.claude/` commands, rules, skills and security auditor agent) | Up to 10 seats in one agency; client hand-offs allowed; no SaaS redistribution |
| **Extended SaaS License** | $499 | Everything in Pro plus the multi-tenant `db/supabase-schema.sql` with RLS for production SaaS deployment | One commercially deployed SaaS product, unlimited internal seats; no resale of the source as a competing template |

Tier rules are commercial packaging, not runtime paywalls. The app contains no license checks, DRM or fake upgrade locks. The plan badge and quota meter in `/settings` describe the seeded workspace only.

## 3. Goals and Non-Goals

**Goals**

- `npm install && npm run dev` renders a realistic, data-rich portal immediately with no `.env` file and no external services.
- A strict, distinctive Neo-Brutalist visual language expressed exclusively through semantic design tokens.
- Twelve complete, responsive, interactive views that work from 390px to 1440px+.
- A genuinely runnable, tested, zero-API-key audit CLI with terminal, JSON and HTML output plus CI.
- A complete AI Agent Pack that encodes the same rules this build follows.
- Honest boundaries: every mocked backend adapter is labeled in code and docs.

**Non-Goals**

- No real authentication, payments, email delivery, webhook dispatch or AI calls in the demo.
- No server database requirement for the demo; Supabase is an optional buyer-side production path.
- No runtime licensing, billing or Gumroad integration.
- No file uploads, binary asset storage or PDF generation.

## 4. Tech Stack and Environment Constraints

- **Next.js (App Router)** + **React** + **TypeScript strict**.
- **Tailwind CSS v4** (`@tailwindcss/postcss`, CSS-first `@theme`); no Tailwind v3 config-file-era patterns.
- **Lucide React** icons, **Recharts** for charts.
- **Audit CLI:** standalone Node + TypeScript package at `packages/audit-cli`, tests via `node:test`.
- **Windows-first, cross-platform:** every npm script and CLI entry uses Node APIs (`node:fs`, `node:path`, `node:crypto`). No bash-only syntax (`rm -rf`, `export VAR=1`, `cp -r`, `/tmp/`), no shell globs relied on by scripts.
- **Version discipline:** install latest stable, then read `package.json` and installed typings before writing code. Never assume patch versions or APIs. Tailwind v4 is the only pinned major.
- **Zero external runtime fetches:** fonts use local/system stacks defined as tokens; no image CDN, no analytics, no remote calls. `next/font/google` is not used because it requires network access at build time.
- Seed dates are fixed ISO strings inside 2026 (Jul–Dec 2026). No `Date.now()` inside seed data.
- Package manager: npm, Node.js 20+.
- No extra animation library; motion is CSS-only or minimal React state.

## 5. Visual System (Strict)

**Aesthetic:** high-contrast Neo-Brutalism in the spirit of neubrutalism.com — raw ink outlines, flat saturated fills, hard offset shadows, visible grid paper, confident oversized type.

**Mandatory rules**

1. **Borders:** `2px` or `3px solid` ink on every card, control, input, badge, table wrapper, drawer, modal and menu. No borderless surfaces except plain text and chart plot areas.
2. **Hard shadows:** offset solid ink only — `3px 3px 0`, `5px 5px 0`, `8px 8px 0` (tokens `--shadow-brutal-sm/md/lg`). Zero blur, zero spread, zero rgba shadows.
3. **Press physics:** every interactive button compresses on `:active` — `translate(3px, 3px)` (or the matching shadow offset) and shadow becomes `0 0 0`. Hover may shift or invert but never scale softly or fade gradually.
4. **Forbidden:** gradients (other than crisp 1px grid lines), glassmorphism, `backdrop-filter` blur, soft drop shadows, glow, translucent blurred overlays. Modal and drawer scrims are solid ink at a token-defined opacity. Corners are square.
5. **Canvas:** light mode is warm paper with a subtle `24px` grid; dark mode is near-black blueprint with a crisp `24px` grid. Both live as utility classes in `tokens.css` using `linear-gradient` only for 1px lines.
6. **Typography:** bold neo-grotesk display headings (`--font-display`, weight 800/900, tight tracking), regular grotesk body, sharp monospace (`--font-mono`) for metrics, IDs, token tags, timestamps, table numerics and status pills. Uppercase micro-labels with wide tracking.
7. **Focus:** `:focus-visible` is a `3px` solid accent outline with `2px` offset in both themes. Never remove outlines without a replacement.
8. **Icons:** Lucide only, `strokeWidth={2.5}` where emphasis is needed. Icon-only buttons require `aria-label`; decorative icons use `aria-hidden="true"`.

## 6. Design Tokens Contract

All color lives in `src/styles/tokens.css` as CSS custom properties under `:root` (light) and `[data-theme="dark"]`. `@theme inline` maps them to Tailwind utilities (`bg-bg`, `bg-surface`, `text-fg`, `border-ink`, `bg-accent`, `shadow-brutal-md`, and so on). `tokens/design_tokens.json` mirrors every token in W3C Design Tokens format (`$value`, `$type`, `$description`) for Figma Variables import.

**Absolute rule:** no React file, chart config or data file may contain a hex, `rgb()`, `rgba()`, `hsl()` or named color literal. Recharts receives colors by resolving CSS variables at runtime (for example reading computed styles or passing `var(--color-accent)` strings); chart grid/axis strokes also use token variables.

**Role tiers**

| Role | Light | Dark | Notes |
| --- | --- | --- | --- |
| `bg` canvas | `#FFFDF5` | `#0F1014` | grid-paper / blueprint canvas |
| `bg-surface` | `#FFFFFF` | `#17191F` | cards, tables, modals |
| `bg-muted` | `#F4F1E6` | `#20232B` | table headers, wells, hover rows |
| `bg-inverse` | `#0B0B0F` | `#F7F5EA` | inverted chips, tooltips |
| `fg` `strong-950` | `#0B0B0F` | `#F7F5EA` | headings, ink borders, primary text |
| `text` `sub-700` | `#2B2B33` | `#D6D4CA` | body copy |
| `text` `soft-500` | `#57575F` | `#A3A199` | secondary copy, meta |
| `text` `disabled-400` | `#8C8C96` | `#6E6D67` | disabled controls only, never required info |
| `fg` `white-0` | `#FFFFFF` | `#F7F5EA` | text on ink fills |
| `border` ink | `#0B0B0F` | `#F7F5EA` | all borders and shadows |
| `border` subtle | `color-mix` of ink at 18% on light, 22% on dark | same formula | grid lines and dividers only |
| `accent` primary (acid lime) | `#D4F542` | `#D4F542` | fill with ink text; active nav, highlights |
| `accent` secondary (electric cyan) | `#35D6F2` | `#3BDFF5` | fill with ink text; info, links-as-buttons |
| `accent` danger (signal coral) | `#FF5A5F` | `#FF6B70` | destructive fills and badges |
| `accent` success (emerald) | `#22C55E` | `#3DDC84` | success badges and positive deltas |
| `accent` warning (amber) | `#FFB81C` | `#FFC24B` | warning badges and stale states |

**Contrast rules (WCAG AA, both themes):** body text uses `fg`/`text` on `bg`/`bg-surface`/`bg-muted`. Accent colors are fills and carry ink `#0B0B0F` text, never white. Coral, emerald, cyan and amber are never used as small text on the light canvas. Lime is never used as text on the light canvas. On dark surfaces, accent text is allowed only for large or bold labels. Disabled text is never used for meaningful content. The implementation must verify all text/background pairs (including badges, pills, chart labels and nav states) before shipping.

**Non-color tokens:** `--font-display`, `--font-body`, `--font-mono`, `--radius: 0px`, `--border-w: 2px`, `--border-w-bold: 3px`, `--shadow-brutal-sm: 3px 3px 0`, `--shadow-brutal-md: 5px 5px 0`, `--shadow-brutal-lg: 8px 8px 0`, spacing base `4px`, focus ring `3px`, grid tile `24px`, sidebar `256px`, content max width `1440px`, drawer `480px`, modal `560px`, and a scrim opacity token.

Every declared color token must be consumed somewhere in the app; the audit CLI reports unused tokens. Token names, CSS variables, `@theme` keys, `design_tokens.json` paths and this table stay in sync. Color tokens are declared once per theme plus shared accents; the JSON documents light/dark values per token.

## 7. Architecture and Directory Map

```
agentvault/
├─ AGENTS.md · CLAUDE.md · OPENCODE.md · SPEC.md · README.md
├─ package.json · tsconfig.json · next.config.ts · postcss.config.mjs · eslint config
├─ .gitignore · .github/workflows/agentvault-audit.yml
├─ .cursor/rules/agentvault.mdc
├─ .claude/{settings.json,commands/,rules/,skills/,agents/}
├─ db/supabase-schema.sql
├─ tokens/design_tokens.json
├─ packages/audit-cli/
│  ├─ package.json · tsconfig.json
│  ├─ src/ (cli entry, rule modules, scanner, reporters, token parser)
│  └─ test/ (node:test suites + fixtures)
├─ reports/ (generated audit output; only committed if the build chooses to keep a sample)
└─ src/
   ├─ app/ (layout, globals.css, page, 10 workspace routes, login, signup, not-found; print styles)
   ├─ components/
   │  ├─ layout/ (AppShell, Sidebar, Topbar, MobileNav, ThemeToggle, PageHeader)
   │  ├─ ui/ (Button, IconButton, Badge, Card, Input, Select, Textarea, Field, Tabs,
   │  │        Modal, Drawer, Table, Toast, Switch, Progress, Slider, EmptyState, Tooltip-free labels)
   │  ├─ charts/ (token-aware Recharts wrappers: Bar, CostBreakdown, CacheSplit, MiniChart)
   │  └─ features/ (screen-specific components grouped by route)
   ├─ data/ (seed.ts + derived selectors)
   ├─ lib/ (safe-storage, formatting, csv, download, clipboard, ids, audit helpers)
   ├─ providers/ (AppStateProvider, ToastProvider)
   ├─ styles/tokens.css
   └─ types/ (domain types)
```

Component strategy: build accessible primitives first (`ui/`), then screens. Server Components render static shells/layouts where possible; all interactivity, state, charts and localStorage live in `"use client"` components. No `fetch` calls anywhere in the demo app.

## 8. App Shell, Navigation and Shared Behavior

- **Workspace shell** wraps all routes except `/login` and `/signup`:
  - Left sidebar (`256px`, visible ≥1024px, fixed/sticky) with logo block "AV / AgentVault", workspace plate ("Northbeam AI Studio · Pro Agency"), grouped nav: **Workspace** (Overview `/`, Projects `/projects`, Approvals `/approvals`, Vault `/vault`), **Usage & Billing** (Usage `/usage`, Invoices `/invoices`), **Admin** (Team `/team`, Audit Log `/audit-log`, Integrations `/integrations`, Settings `/settings`), and a footer with Design System link `/design-system` plus current user card (Maya Okafor, Owner). Active route is a solid accent fill with ink text and ink border; icons are Lucide.
  - Topbar (sticky): mobile menu button (<1024px), page title/breadcrumb, demo-mode chip ("Demo workspace · local data"), theme toggle (Light/Dark) with accessible label, and link to `/settings`.
  - Mobile navigation: slide-over drawer from the left with the same nav, closes on route change/Esc/scrim click.
  - Content container: max-width `1440px`, padding `16px` mobile → `24px` tablet → `32px` desktop, generous vertical rhythm. Page header pattern: mono eyebrow (section id), bold display title, one-line description, right-aligned primary action(s).
- **Theme and accent:** `<html data-theme="light|dark" data-accent="lime|cyan|amber">`. Default light. Persisted in `agentvault:v1:appearance`; an inline head script applies stored values before paint to avoid flash, wrapped in try/catch. Theme toggle appears in topbar, settings, and auth pages; state is shared via provider.
- **Toasts:** global polite live region (`aria-live="polite"`), stacked bottom-right on desktop and bottom-center on mobile, `3px` ink border, hard shadow, icon + message + dismiss button, auto-dismiss ~3.5s, pause-free is fine (no hover pause requirement). Used for copy, save, export, approve, request changes, invites, key creation/revocation, integration tests, reset.
- **Overlays:** `Modal` (center, max `560px`, Esc/scrim close, focus moves in and returns to trigger, `role="dialog" aria-modal="true"`, labelled by title) and `Drawer` (right sheet, `480px`, full-width on mobile, same focus/Esc behavior). Only one overlay region open at a time. Body scroll locked while open.
- **Responsive contract:** verified at `390px`, `768px`, `1024px` and `1440px+`. Nothing causes horizontal page scroll; wide tables scroll inside their own bordered wrapper; touch targets ≥ `40px`; charts resize via ResponsiveContainer and remain readable at 390px; drawers and modals become edge-to-edge sheets on mobile; grids collapse to one column.
- **Accessibility:** semantic landmarks (`header`, `nav`, `main`), skip-to-content link, one `h1` per page, visible labels for all inputs (no placeholder-only labels), `aria-invalid` + error text linked by `aria-describedby`, `aria-current="page"` for nav, status updates announced, icon-only buttons labelled, decorative icons hidden, charts wrapped with a text summary or visually hidden data table equivalent, logical focus order, focus rings never suppressed.

## 9. Screen Specifications (12 Views)

### 9.1 `/` — Overview Dashboard

- **Content:** KPI row (4 cards: Billed revenue this month, Token spend this month, Gross margin %, Pending approvals) each with mono value, mono delta chip, small icon square and one-line context. Values are computed from seed data (see §10) — no hardcoded duplicates.
- **Chart card:** grouped bar chart "Token spend vs billed revenue" for Jul–Dec 2026, reusing the same aggregate selectors as `/usage` and the revenue series. Recharts `BarChart`, ink borders, square bars, no gradients, token-driven colors resolved at runtime, custom tooltip in surface card, legend as square swatches, responsive height (`260–320px`).
- **Active milestone strip:** horizontally scrollable row of 4 current deliverables (client chip, title, progress bar, due date, owner, token budget usage) with links that open `/projects` on the relevant project (`/projects?project=<id>`); drawer auto-opens from the query param.
- **Pending client approvals:** bordered list of 3 pending approvals with client, artifact title, version, waiting time/day and "Review" link to `/approvals?artifact=<id>` (deep link selects the item).
- **Quick actions:** action tiles linking to real destinations — New invoice (`/invoices?new=1` opens create-invoice modal or draft focus), New project (`/projects?new=1`), Invite teammate (`/team?invite=1` opens invite modal), Export usage (`/usage#ledger`). Every quick action must land on a working flow.
- **Responsive:** KPIs 4-up desktop, 2-up tablet, 1-up (or 2-up compact) mobile; chart above lists; lists stack.

### 9.2 `/projects` — Client Projects and Deliverables

- **Header actions:** view toggle (Kanban | Table, persisted in component state, default Kanban), search input, client filter (All + 3 clients), status filter (All + Discovery, In Progress, In Review, Delivered), and clear-filters affordance when filters are active.
- **Kanban:** four columns by status with mono counts, project cards (name, client chip, summary, owner avatar initials, progress bar, due date, deliverable count). Cards are buttons/links opening the deliverable drawer. Status can be changed from the drawer (select) or a card menu; moving updates state, progress-derived chips, and appends audit event. No drag-and-drop requirement; keyboard path must exist.
- **Table:** same filtered data, sortable columns (Project, Client, Status, Progress, Due date) with three-state sort (asc/desc/default), `aria-sort`, mono numerics, status pills, row action "Open". Horizontally scrollable on mobile inside bordered wrapper.
- **Deliverable detail drawer:** opens from card/row or `?project=<id>`; shows project title, client, status select, owner, due date, summary, progress meter, token budget vs spent, milestone timeline, and deliverables list (title, format badge, owner, due date, deliverable status pill toggle/select). Changes persist immediately, update the board/table behind the drawer, append one audit event per change, and show a toast. Drawer closes via X, Esc, or scrim.
- **States:** zero projects never occurs with seed, but filtered-empty state shows a bordered empty panel with "Clear filters"; missing `?project=` id is ignored safely.
- **Seed:** 6 projects across 3 clients (2 each) spanning all statuses, 3–5 deliverables each, realistic AI-agency work (intake triage agent, RAG knowledge base, sales enablement copilot, invoice reconciliation workflow, support macro generator, product launch content engine).

### 9.3 `/usage` — AI Agent Usage and Token Ledger

- **KPIs (computed from run events, current month or selected range):** Total token spend, Total runs, Cache hit ratio, Avg cost per run. Each with mono values and context.
- **Charts row:** (a) "Model cost breakdown" — horizontal bar or donut-plus-legend showing cost by model with mono totals; (b) "Cached vs uncached input" — stacked bar / two-tone meter showing cached vs uncached input tokens and hit-ratio percentage, defined as cached input ÷ total input × 100. Charts use token colors, custom legends, and accessible text summaries; include a screen-reader table fallback.
- **Ledger filters:** search (run ID/project), client filter, model filter, status filter (success, error, timeout), and "last 30 days" preset? Keep: client, model, status + search; results count; "Export CSV" exports **the currently filtered rows** with visible confirmation of count.
- **Run log table:** columns Run ID (mono), Timestamp (mono, UTC-labeled or formatted deterministically), Client/Project, Model, Input tokens (cached / uncached), Output tokens, Cost USD, Latency ms, Status pill. Sticky header inside scroll wrapper, sortable by timestamp/cost optional, pagination not required (seed 40–50 runs; wrap with max-height or "Show all" if needed). Row click opens a small detail drawer? Not required; keep table self-sufficient.
- **CSV export:** pure client-side: build RFC-4180 CSV from filtered events with quote escaping, prepend header row, trigger download via Blob + temporary anchor, revoke object URL, filename `agentvault-usage-<YYYY-MM-DD>.csv`, toast with row count. Works offline.
- **Consistency:** chart, KPIs, quota meter and CSV derive from the same `usageEvents` seed. Seed runs span Jul–Dec 2026 with December consuming roughly three quarters of the 2,500,000 token monthly quota. Cache fields satisfy `uncachedInputTokens = inputTokens - cachedInputTokens`.

### 9.4 `/invoices` — Invoices and Milestones

- **Summary cards:** Outstanding (sent + overdue), Overdue, Paid (all time or this quarter), Draft count/amount — computed from invoices.
- **Toolbar:** status tabs/chips (All, Draft, Sent, Paid, Overdue), client filter, search by invoice number/client/project; "New invoice" opens a modal with client select, project/milestone, issue/due dates, one or more line items (add/remove rows), validation, creates a Draft invoice in state with sequential number and audit event. The modal is reachable via `/invoices?new=1` from Overview.
- **Table/list:** Invoice no (mono), Client, Milestone/Project, Issued, Due, Amount (mono, right-aligned), Status pill, chevron; sorted newest first; row click opens the invoice drawer.
- **Invoice drawer:** header with number and status pill; bill-from (Northbeam AI Studio) and bill-to (client org + contact) blocks; line items table; subtotal, tax (0% or flat note), total; milestone note and payment terms; activity timestamps; action buttons depending on status: Draft → "Send invoice" (sets sent, audit event, toast), Sent/Overdue → "Record payment" (sets paid, sets paidAt, audit event, toast), Paid → static paid confirmation; "Print / Save PDF" calls `window.print()`; "Delete draft" only for drafts with inline confirmation.
- **Printable invoice:** a dedicated print sheet rendered for the selected invoice (fallback: most recent invoice) containing brand header, invoice meta, bill-to, line items, totals, terms. `@media print` hides the app shell, sidebar, topbar, drawers, scrims and controls, and shows only the sheet on white with ink borders, no shadows, clean page margins. Printing from the drawer prints that invoice. Screen view stays Neo-Brutalist; print view is clean and legible.
- **Seed:** 8 invoices across clients and statuses (2 paid, 2 sent, 2 overdue, 2 draft) with realistic line items (strategy sprint, agent build milestone, monthly optimization retainer, prompt library license, enablement workshop).

### 9.5 `/approvals` — Approval Queue and Redline Feedback

- **Layout:** split master–detail. Left queue panel (~360px) with status filter chips (Pending, Changes requested, Approved, All), client filter and search; each queue item shows artifact title, client chip, version badge, submitted time, status pill/dot. Right preview pane fills remaining width; on mobile the queue becomes a horizontal scroll list or collapses above the preview.
- **Preview pane:** artifact header (type badge, title, version badge `v1.2`, client, project, submitted by/at, due date, current status pill), then a realistic artifact preview rendered from structured seed blocks (eyebrow, headline, paragraphs, bullet list, stat tiles, callout box, CTA mock), followed by the feedback thread. Deep link `?artifact=<id>` selects that item; default selects the first pending item.
- **Threaded comments:** each comment shows avatar initials, author, role/client or agency badge, timestamp, body; replies (one level of nesting via `parentId`) are indented with a connecting ink rule and show "Replying to <name>". Composer at bottom: textarea with label, "Post comment" button (validates non-empty), appends comment, appends audit event, persists, clears field, focuses new comment. "Reply" on a comment opens an inline reply composer under it. Empty thread shows a bordered "No feedback yet" note.
- **Working decisions:** footer action bar (sticky within pane on mobile) with **Request changes** (secondary/coral) and **Approve** (primary accent). Approve → status `approved`, disables both decision buttons, shows approved banner with decider/time, appends audit event, toast. Request changes → opens confirmation modal requiring a non-empty note (defaults to the composer text if present); on confirm sets status `changes_requested`, posts the note as an agency redline comment, appends audit event, toast. Approved/changes-requested items remain visible under filters and can still receive comments. Pending counter chips update live. Decisions persist across reloads.
- **Seed:** 5 approval items: 2 approved, 1 changes requested, 2 pending, each with 2–5 threaded comments from real-seeming agency and client people (no placeholder text).

### 9.6 `/team` — Team, Client Seats and Scoped Keys

- **Members section:** header with "Invite member" (opens modal; `/team?invite=1` auto-opens). Table of members: Name + email, Role pill, Type (Agency / Client + org chip), Status (Active/Invited), Last active, and for pending invites a "Revoke invite" action (sets them removed or revoked with confirmation + audit event). Search by name/email. Responsive: table scrolls inside wrapper; on mobile cards may replace the table if implemented consistently.
- **Invite modal:** fields Name, Work email, Role select (Admin, Strategist, Designer, Client Viewer), Client org select shown/required when role is Client Viewer (Kestrel Health, Harbor Freight Systems, Solis Commerce). Validation: name required (≥2 chars), valid email, email not already in members, role required, client required for Client Viewer. Errors inline with `aria-invalid`/`aria-describedby`; submit adds `status: 'invited'` member, appends audit event `member.invited`, shows toast, closes. Demo-only label: "Invite is simulated — no email is sent."
- **Role permissions matrix:** bordered table, rows = permissions (View dashboard, Manage projects, Approve artifacts, Manage invoices, View usage, Manage API keys, Manage integrations, Manage workspace), columns = Owner, Admin, Strategist, Designer, Client Viewer; cells use check/minus icons with visually hidden "Allowed"/"Not allowed" text; legend. Static reference data that matches seed behavior (only Owner/Admin can open invite or create keys? UI does not enforce auth roles since demo is owner; matrix is documentation).
- **Scoped API keys section:** list/table of keys: label, masked key (`av_live_••••••••••••4f2a`), scopes as mono chips, created, last used, status (Active/Revoked), actions (Revoke with inline confirm for active keys; Copy is not available after creation since only the mask is stored). "Create key" modal: label required (3–40 chars), scope checkboxes (at least one of `read:usage`, `read:projects`, `write:approvals`, `read:invoices`, `read:audit`), validation. On submit, generate a fake demo key client-side (`av_live_` + random alphanumeric, using `crypto.getRandomValues` with fallback) shown once in a success panel with Copy button and warning "This key is shown once. Store it safely." Closing stores only prefix/last4/masked form in state, appends audit event `key.created`, toast. No raw key persisted in localStorage or audit payload.
- **Seed:** 8 members (Maya Okafor Owner; Jonas Lindqvist Admin; Priya Raman Strategist; Theo Alvarez Designer; plus client seats Dr. Elena Voss — Kestrel Health, Marcus Bell — Harbor Freight Systems, Camila Reyes — Solis Commerce, and one pending invite); 3 API keys (2 active, 1 revoked) with realistic last-used timestamps.

### 9.7 `/vault` — Prompt and Asset Library

- **Header/stats:** mono counts of prompts, categories and last update; search input.
- **Filters:** category tabs (All, System Prompts, Client Onboarding, Research, Proposals, Email), tag chips (multi-select OR/any-match, toggleable, with Clear), result count. Filters combine with search across title/description/tags/content.
- **Card grid:** responsive 1/2/3 columns; each bordered card with category mono eyebrow, kind badge (Prompt / Asset), title, 2–3 line description, version badge (`v2.1`), tags as chips, updated date, token estimate (mono) and actions: primary **Copy** (copies full content via `navigator.clipboard.writeText` with a hidden-textarea/`execCommand` fallback; shows toast "Copied '<title>' to clipboard") and secondary **View** (opens preview drawer with full formatted content in a mono/scrollable block, Copy button and metadata). Copy must actually place the prompt text on the clipboard.
- **Empty state:** when filters match nothing, bordered empty panel with "Clear filters".
- **Seed:** 12 items across the 5 categories (9 prompts, 3 assets such as a client intake checklist, QA rubric and proposal outline) with substantive original content (multi-line prompts with instructions, constraints and output format; no metavariables that break markdown rendering). No persistence needed for read-only library.

### 9.8 `/audit-log` — Activity Log and Webhook Deliveries

- **Tabs:** Activity | Webhook Deliveries (real tab primitive, keyboard arrow support, `?tab=webhooks` optional). Header shows total counts.
- **Activity tab:** search across actor, action, target and summary; actor chips (All + Maya Okafor, Priya Raman, Jonas Lindqvist, client actors, System); category filter select (All, approvals, billing, security, project, integration, settings, team); timeline list newest first. Each row: timestamp (mono, fixed format), actor chip with type color, action badge (mono, color by category), summary, target id, chevron. Row click opens payload inspector drawer: formatted JSON payload in bordered code block (2-space indent), metadata grid (event id, actor, timestamp, category), Copy JSON button with toast. Empty search state with clear button.
- **Webhook Deliveries tab:** filter chips by result (All, Delivered 2xx, Failed 5xx/4xx) and integration select; list/table columns: Delivery ID, Event (mono), Endpoint label (mock URL shown as `.demo` host), Integration, Status code pill (success/danger/warning), Attempt, Duration ms, Timestamp. Row click opens the same payload inspector drawer with request headers (mock), body JSON and response summary. Failed deliveries show next-retry note (static mock).
- **Live data:** every mutating action elsewhere appends an event (approve/request changes/comment, invoice status changes/create, member invite, key create/revoke, integration toggle/test, settings save, reset). Integration "Send test" appends a webhook delivery. Events persist. Seed ≥ 24 varied events and 10 deliveries (mix 200/202/500/429) with payloads. `actor` for actions performed in the session is Maya Okafor (Owner) with a "You" suffix in chips.

### 9.9 `/integrations` — Integrations and Webhooks

- **Header:** title, "Mock adapters" info note (honest boundary: toggles and tests never contact third parties).
- **Cards grid:** 5 cards — Supabase (database/auth, config: project ref `nbkvault-prod`, region `us-east-1`), Stripe (payments, config: account `acct_northbeam_demo`, livemode off), Slack (notifications, config: channel `#client-deliveries`), GitHub (delivery repo sync, config: repo `northbeam/agent-deliveries`), Resend (transactional email, config: sender `studio@northbeam.studio`). Each card: brand-neutral Lucide icon tile, name, category eyebrow, description, Connected/Disconnected status pill, accessible toggle switch (button `role="switch"` with `aria-checked`, label "Enable <name> integration"), config summary rows (mono values), and "Send test payload" button (disabled when disconnected, with helper text why).
- **Toggles:** flip `connected`, append audit event `integration.enabled`/`integration.disabled`, toast, persist. Disconnected cards are visually muted (muted background, not opacity-only for text).
- **Test payload modal:** title "Send test payload · <name>", honest note that delivery is simulated, pretty-printed JSON payload in scrollable bordered `<pre>` (integration-specific realistic payload: Supabase row change, Stripe invoice.paid, Slack block message, GitHub workflow_dispatch, Resend email.sent), buttons: Copy JSON (toast), Cancel, **Send test** (primary). Send test appends an audit event and a new webhook delivery (event `integration.test`, endpoint label, status 200, attempt 1), shows success toast, closes. Modal is keyboard accessible and focus returns to trigger.
- **Seed state:** Supabase, Stripe, Slack, Resend connected; GitHub disconnected; or another mix that shows both states clearly. Persist toggles and added deliveries.

### 9.10 `/settings` — Workspace Settings

- **Sections (stacked cards, 2-column grid on desktop where suitable):**
  1. **Branding & accent preview:** Brand name text input (default "Northbeam AI Studio", required 2–40 chars, validation), live preview panel (mock mini portal header with logo mark from initials, brand name, plan chip, sample accent button/badge styled with the selected accent). Accent picker offers three radio tiles: Acid Lime (default), Electric Cyan, Amber — each showing its color fill + ink text label and "AA" note. Changing preview is immediate; "Save branding" persists brandName/accent, applies `data-accent` globally, appends `settings.branding_updated` audit event, toast. "Discard changes" resets local form to saved values. Validation error shown if name invalid. Default workspace name must remain coherent in sidebar/topbar when changed: sidebar workspace plate and topbar workspace name read from settings state.
  2. **Appearance:** Light/Dark options as two bordered preview tiles (radio-like buttons with `aria-pressed`), synced with the topbar ThemeToggle and persisted in appearance storage; switching is immediate and applies everywhere. Include note "Theme is stored in this browser only."
  3. **Plan & quota:** plan card "Pro Agency · $199/mo (seeded demo plan)" with renewal date `2027-01-01`, seats used (members), client orgs (3), and a token quota meter for December 2026: used tokens ÷ 2,500,000, percentage, remaining, reset date `2027-01-01`; computed from usage events. Meter turns warning color above 80% and shows explanatory text. Honest label: "Plan and billing are mocked for this demo."
  4. **Danger zone:** bordered coral-accented card "Reset demo data". Explanation of exactly what is cleared (local overrides for projects, approvals, invoices, team, keys, integrations, audit events, webhook deliveries, branding, accent, theme). Input labelled `Type RESET WORKSPACE to confirm`; "Reset workspace" coral button disabled until the input matches exactly (trim not applied; case-sensitive). On confirm: clear both storage keys, reset provider state to seed, reset appearance to light/lime, toast, then `window.location.reload()` or state reset to reflect seed. No real data is at risk (demo only).
- **Persistence:** branding, accent and theme survive reload; reset restores defaults.

### 9.11 `/login` and `/signup` — Auth Screens

- **Layout:** shared split-screen auth layout without the workspace shell. Left brand panel (ink background with visible blueprint grid, acid accent blocks, oversized AgentVault wordmark, concise value proposition, 3 mono stat/feature rows, fictional testimonial line attributed to a seeded client) collapses to a compact top banner on mobile. Right panel (canvas background) holds a bordered card with the form, plus a small theme toggle in the top-right corner. No dead links anywhere.
- **`/login`:** heading "Welcome back", subcopy, fields Work email + Password with visible labels, inline validation on submit (email format, password ≥ 8 chars), show/hide password toggle (accessible label), submit button "Sign in to demo". Valid submit simulates a short pending state then navigates to `/` and shows toast "Signed in to the Northbeam AI Studio demo" (demo only, no real auth). Secondary button "Email me a magic link" validates email, then switches the card to the **magic link sent state**: mail icon in accent tile, "Check your inbox", text naming the entered email, "Resend link" (temporary disabled/cooldown text) and "Use a different email" returning to the form. Sent state also offers link "Continue to demo workspace" → `/`. Footer link "New to AgentVault? Create a workspace" → `/signup`. Honest note: "Demo mode: no email is sent and no credentials leave this browser."
- **`/signup`:** heading "Create your workspace", fields Full name, Work email, Company / workspace name, Password (≥ 8 chars with helper text), inline validation, submit "Create workspace". Valid submit shows the same **magic link sent state** (or success card) explaining that a (simulated) magic link was sent and offering "Continue to demo workspace" → `/` and "Back to sign in" → `/login`. Footer link "Already have an account? Sign in" → `/login`. Magic-link validation: email required and valid before switching state. No terms checkbox with dead links; use a plain note that this is a demo.
- **Behavior:** all form controls keyboard accessible, errors announced (`role="alert"` or `aria-live`), pending buttons disable with spinner label, zero network calls.

### 9.12 `/design-system` — Live Component Matrix

- **Layout:** inside the workspace shell. Page header with title "Design System", mono subtitle, token summary chips (font names, border width, shadow sizes, radius `0px`). Sticky horizontal scroll index (mobile) / left sticky index (desktop) listing the 11 components: Buttons, Badges, Cards, Inputs, Tabs, Modals, Drawers, Tables, Toasts, Sliders, Charts. Clicking scrolls to the section (and updates active index via scroll or click state, no external library required).
- **Each component section contains:**
  - Section header with component name, short description, and a working **Copy TSX** button that copies a genuine, compilable usage snippet for that component (snippet strings live in a typed `designSystemSnippets.ts` and use token classes, never hex) and shows a toast.
  - Sub-tabs (real Tabs primitive): **Anatomy**, **Variants**, **Sizes**, **States**, **Matrix**.
    - *Anatomy:* annotated live example with numbered callouts describing structure, accessibility attributes and token classes used.
    - *Variants:* every visual variant rendered live (e.g., Button primary/secondary/danger/ghost-as-outline/link; Badge accent/cyan/success/warning/danger/neutral/outline).
    - *Sizes:* sm/md/lg (and icon sizes) rendered live with dimensions noted.
    - *States:* default, hover (forced preview style class), active/pressed, focus-visible, disabled, loading where applicable; Matrix shows combinations in a bordered table (variant × state or size × usage) with notes.
  - Live interactive demos where relevant: Buttons press physically (shadow collapses) and can trigger a toast; Inputs are typable with error/disabled demos; Tabs switch real panels; Modals opens a demo modal; Drawers opens a demo drawer; Tables renders a small sortable sample (or static with sort affordance); Toasts fires success/warning/danger toasts; Sliders are real range inputs with live mono value; Charts renders a token-aware bar chart + mini sparkline/line sample at responsive heights. "Matrix" tables scroll horizontally on mobile.
- **Coverage requirement:** every section works at 390px; all 11 components × 5 sub-tabs exist with meaningful content, no empty panels.
- **Token documentation block (top of page or per section):** swatches for role/semantic tokens with mono names and resolved values read from CSS variables at runtime (so values are not hardcoded in TSX), plus non-color tokens (borders, shadows, fonts, spacing). Contrast note per swatch pairing.

## 10. Domain Model and Seed Data

All seed data lives in `src/data/seed.ts` as typed constants with a header comment marking it as mock data. IDs are stable, human-readable slugs (`prj_kestrel_intake`, `inv_2026_014`, `run_...`). Dates are fixed ISO 8601 strings between July and December 2026 (latest around 2026-12-23/26); display helpers format dates deterministically without timezone drift. Emails use reserved/fictional domains (`northbeam.studio`, `kestrelhealth.example`, `harborfreight.example`, `soliscommerce.example`).

**Entities (TypeScript types in `src/types/`)**

- `Client`: `id`, `name`, `initials`, `industry`, `contactName`, `contactEmail`, `accent` (semantic accent key: `cyan`, `amber`, `emerald` — mapped to token classes, never hex).
- `Project`: `id`, `clientId`, `name`, `summary`, `status` (`discovery | in_progress | in_review | delivered`), `ownerId`, `progress` (0–100), `dueDate`, `createdAt`, `tokenBudgetUsd`, `deliverables: Deliverable[]`.
- `Deliverable`: `id`, `title`, `format` (`agent | workflow | document | dataset | app`), `status` (`backlog | in_progress | in_review | approved | delivered`), `ownerId`, `dueDate`, `tokenSpendUsd`.
- `UsageEvent`: `id`, `timestamp`, `clientId`, `projectId`, `model`, `inputTokens`, `cachedInputTokens`, `uncachedInputTokens` (must equal input − cached), `outputTokens`, `costUsd`, `latencyMs`, `status` (`success | error | timeout`).
- `MonthlyRevenue`: `month` (`2026-07` … `2026-12`), `billedUsd`. Seed values: 18400, 21200, 24800, 23600, 27900, 31400. Token-spend monthly totals are always derived from `UsageEvent` rows via selectors.
- `Invoice`: `id`, `number` (`INV-2026-014` style), `clientId`, `projectId`, `milestoneTitle`, `issueDate`, `dueDate`, `status` (`draft | sent | paid | overdue`), `lineItems` (`id`, `description`, `quantity`, `unitPriceUsd`), `notes`, `paidAt?`.
- `Approval`: `id`, `artifactTitle`, `artifactType` (`landing-page | email-sequence | report | workflow | one-pager`), `clientId`, `projectId`, `version` (`v1.2`), `submittedBy` (member id), `submittedAt`, `dueDate`, `status` (`pending | approved | changes_requested`), `preview` (typed block list: eyebrow, headline, paragraphs, bullets, stats, callout, cta), `comments: ApprovalComment[]`, `decidedAt?`, `decidedBy?`.
- `ApprovalComment`: `id`, `parentId: string | null`, `authorName`, `authorRole`, `authorType` (`agency | client`), `createdAt`, `body`.
- `Member`: `id`, `name`, `email`, `role` (`owner | admin | strategist | designer | client_viewer`), `type` (`agency | client`), `clientId?`, `status` (`active | invited`), `lastActive: string | null`.
- `ApiKey`: `id`, `label`, `scopes` (from the fixed scope list), `prefix` (`av_live`), `last4`, `masked`, `createdAt`, `lastUsedAt: string | null`, `status` (`active | revoked`), `revokedAt?`. Raw key material is never stored.
- `PromptAsset`: `id`, `title`, `description`, `category` (`system | onboarding | research | proposal | email`), `kind` (`prompt | asset`), `version`, `tags: string[]`, `updatedAt`, `estimatedTokens`, `content`.
- `AuditEvent`: `id`, `timestamp`, `actor` (`name`, `role`, `type: agency | client | system`), `action` (dot-namespaced, e.g. `approval.approved`, `key.created`), `category` (`approval | billing | security | project | integration | settings | team`), `target`, `summary`, `payload: Record<string, unknown>`.
- `WebhookDelivery`: `id`, `timestamp`, `event`, `integrationId`, `endpointLabel` (mock `.demo` URL), `statusCode`, `attempt`, `durationMs`, `payload`, `responseNote`.
- `Integration`: `id` (`supabase | stripe | slack | github | resend`), `name`, `category`, `description`, `icon` key, `connected`, `config: { label, value }[]`, `testPayload` (typed JSON object).
- `WorkspaceSettings`: `brandName`, `accent` (`lime | cyan | amber`), `plan: { name: 'Pro Agency', priceUsd: 199, monthlyTokenQuota: 2500000, renewsOn: '2027-01-01' }`.
- `Appearance`: `theme` (`light | dark`), `accent` as above (duplicated deliberately in appearance storage for pre-paint application).
- `CurrentUser`: Maya Okafor, Owner, `maya@northbeam.studio`.

**Mutable vs read-only seed slices**

- Read-only for the session (reset only): `clients`, `usageEvents`, `monthlyRevenue`, `prompts`, `currentUser`, plan metadata, permissions matrix.
- Mutable and persisted: `projects` (incl. deliverables/status), `approvals` (status/comments), `invoices`, `members`, `apiKeys`, `integrations`, `auditEvents`, `webhookDeliveries`, `brandName`, `accent`, `theme`.
- Seed collections: 3 clients; 6 projects (2 per client) covering all four statuses with 3–5 deliverables each; 40–50 usage events across 6 models (`Claude Sonnet 4.5`, `Claude Opus 4.1`, `GPT-5.1`, `GPT-5 mini`, `Gemini 2.5 Pro`, `Llama 3.3 70B`) and 6 months with a mix of success/error/timeout, cache ratios and costs; 8 invoices; 5 approvals; 8 members; 3 API keys; 12 prompt/asset items; ≥ 24 audit events; 10 webhook deliveries; 5 integrations (4 connected, 1 disconnected). December token usage lands near 70–78% of the 2,500,000 quota after aggregates are computed.
- **Invariants:** referential integrity across ids; no dead-end seeds; `Dec 2026` is the narrative "current month" and all "this month" KPIs use December 2026 explicitly (no wall-clock dependence, so screenshots/tests are deterministic); all money formatted with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`, compact numbers only where the full value is available via tooltip/title or adjacent text.

**Derived selectors (`src/data/selectors.ts`):** monthly spend by month, monthly billed revenue, gross margin, model cost breakdown, cache hit ratio, total runs, filtered ledger rows, quota used/percent/remaining, invoice summary totals, pending approvals, member counts, filtered prompts, filtered audit events/deliveries. Screens must use these selectors instead of duplicating arithmetic.

## 11. State Management and Persistence

- **Provider:** `AppStateProvider` (client) wraps the root layout; exposes typed state + action functions via context. `ToastProvider` wraps independently and is consumed by all screens. No global state library.
- **Storage keys:** `agentvault:v1:appearance` → `{ theme, accent }`; `agentvault:v1:workspace` → mutable workspace slice `{ version: 1, brandName, projects, approvals, invoices, members, apiKeys, integrations, auditEvents, webhookDeliveries }`. Read/write through `src/lib/safe-storage.ts` which guards `typeof window`, wraps `localStorage` access in try/catch (private mode, quota, SecurityError), validates JSON parse and version/shape, and silently falls back to seed on corruption.
- **Hydration safety:** initial render always uses the seed (SSR and first client render identical). After mount, the provider hydrates workspace state and appearance from storage in `useEffect`. Persist on every state/appearance change after hydration only (never overwrite stored state with seed before hydration completes). Theme/accent are applied to `document.documentElement` in an effect; a tiny inline script in the root layout reads the appearance key before paint purely to set `data-theme`/`data-accent` (try/catch, no other logic). No hydration mismatch warnings allowed.
- **Actions:** every mutation goes through provider actions that (1) validate input, (2) update state immutably, (3) append an audit event with actor Maya Okafor (Owner) and a structured payload, (4) persist. Demo key creation keeps raw key only in transient component state.
- **Reset:** clearing both keys, restoring seed, resetting appearance to light/lime and reloading (or resetting state) is the only way to return to baseline; Settings danger zone is the documented path.
- **Audit event catalog (minimum):** `approval.approved`, `approval.changes_requested`, `approval.comment_added`, `invoice.created`, `invoice.sent`, `invoice.paid`, `invoice.draft_deleted`, `project.status_changed`, `deliverable.updated`, `member.invited`, `member.invite_revoked`, `key.created`, `key.revoked`, `integration.enabled`, `integration.disabled`, `integration.test_sent`, `settings.branding_updated`, `settings.workspace_reset`.
- **No hidden side effects:** no network requests, no cookies, no session auth, no timers that mutate persisted data.

## 12. Bundled AI Agent Pack

All files are original, consistent with this spec, and free of placeholder sections. They must be genuinely useful to a buyer's coding agent, not marketing filler.

| File | Required content |
| --- | --- |
| `AGENTS.md` (root, also in this repo) | Repo-wide agent operating guide: locked token reference, banned patterns, directory map, verification commands, workflows, definition of done, honest-boundary rules, security rules. Source of truth for agents. |
| `CLAUDE.md` | Claude Code entry point: project overview, quick commands, hard rules summary, pointers to `.claude/rules/*`, `.claude/commands/*`, skills and agents; must not contradict `AGENTS.md`. |
| `OPENCODE.md` | OpenCode-specific guide: rules, commands, available skills/agents, workflow, path conventions; mirrors the locked constraints. |
| `.cursor/rules/agentvault.mdc` | Cursor rule with frontmatter (`description`, `globs`, `alwaysApply: true`) containing condensed token/design/security/quality rules and links to deeper docs. |
| `.claude/settings.json` | Valid JSON permissions: allow safe read/search/test/build commands (e.g., `npm run lint`, `npm run test`, `npm run audit`, typecheck, read-only git status/diff); deny destructive shell patterns (`rm -rf`, `del`, `Remove-Item -Recurse -Force`, `git reset --hard`, `git push --force`, `npm publish`, reads of `.env*`, `curl | sh`, `Invoke-Expression`), with deny taking precedence. No real secrets. |
| `.claude/commands/review.md` | Slash command that runs lint/typecheck/tests/audit, reviews the diff against token, a11y, responsive, security and honesty rules, and outputs findings by severity with file references. |
| `.claude/commands/new-module.md` | Slash command that scaffolds a new feature module (types → seed → selectors → primitives → screen → route → audit/tests) using the brutalist-page and add-supabase-table skills as needed. |
| `.claude/rules/code-style.md` | TypeScript strict rules, cross-platform Node scripts (no bashisms), naming, file layout, client/server boundaries, no dead code, no placeholder markers, comment style for mock boundaries. |
| `.claude/rules/design-tokens.md` | Token usage rules, allowed CSS variable sources, `@theme` mapping, accent/theme mechanics, AA contrast pairing table, banned visual patterns, Recharts token usage, how to add a token across all four mirrors. |
| `.claude/rules/testing.md` | What to test (CLI rules with `node:test`, selectors, persistence wrapper), how to run, test layout, fixtures, CI expectations, manual verification checklist for UI changes. |
| `.claude/skills/brutalist-page/SKILL.md` | Skill instructions to scaffold a new route under `src/app/<route>/page.tsx` inside the AppShell: page header pattern, token-only styling, seed types, state/audit wiring, responsive and a11y requirements, verification commands. Include an example walkthrough (no unfinished placeholders). |
| `.claude/skills/audit-ui/SKILL.md` | Skill to run `npm run audit` (and CLI flags), interpret AV rule codes from this spec, locate/fix violations (replace literals with token classes, add alt/aria labels, remove unsafe sinks/dead links), re-run until exit code 0, and optionally open the HTML report. Include a remediation table mapping each rule to the fix pattern. |
| `.claude/skills/add-supabase-table/SKILL.md` | Skill to add a tenant-scoped table: migration SQL (columns, PK, FKs, workspace_id, timestamps, indexes), `ENABLE ROW LEVEL SECURITY`, select/insert/update/delete policies via membership helper, updated_at trigger, TypeScript row types and a typed client hook pattern, plus RLS test checklist. |
| `.claude/agents/security-auditor.md` | Subagent definition (frontmatter name/description/tools) that audits secrets/env exposure, XSS sinks, auth bypass, RLS gaps, unsafe redirects, CSV injection and over-scoped keys, reporting severity + evidence + fix. |

## 13. Audit CLI (`packages/audit-cli`)

- **Purpose:** zero-API-key static auditor runnable locally (`npm run audit` from root, or `node packages/audit-cli/dist/cli.js` after build; root script builds if needed) and in CI. Written in TypeScript, compiled to `dist/` with the repo's toolchain (no extra runtime framework; only Node built-ins + compiled JS). Own package.json with `bin`, `build`, `test`, `audit` scripts using cross-platform Node commands.
- **Default target:** repository root automatic discovery (walk up from cwd or `--root <path>`) scanning app source, token files, config and docs as appropriate per rule; scanner skips `node_modules`, `.next`, `dist`, `out`, `.git`, coverage, binary/lock files. All file walking via `node:fs`/`node:path`, no shell commands. Deterministic ordering of findings (file, line, column, rule).
- **Rules (stable codes):**

| Code | Rule | Severity | Detection |
| --- | --- | --- | --- |
| `AV001` | Hardcoded colors outside token source | critical | Hex (`#rgb`, `#rrggbb`, `#rrggbbaa`), `rgb()/rgba()`, `hsl()/hsla()` literals in `src/**/*.{ts,tsx,js,jsx,css,scss}` except `src/styles/tokens.css`; also inline `style` color props with literals. Ignores comments only when clearly non-code? Keep simple: scan code; token file and `tokens/design_tokens.json` are the only allowed color literal files. |
| `AV002` | Unused semantic design tokens | warning | Parse token declarations in `src/styles/tokens.css` (plus mapped theme keys), build reference set from all other scanned source files; report tokens referenced nowhere; tokens used only inside tokens.css itself count as unused. Exclude private helper tokens explicitly marked `/* @internal */`. |
| `AV003` | Deprecated Tailwind v3 utilities / invalid class typos | warning | Detect removed v3 utilities and invalid variants/patterns (`flex-shrink-0`, `flex-grow`, `overflow-ellipsis`, `decoration-slice`, `decoration-clone`, `bg-opacity-*`, `text-opacity-*`, `border-opacity-*`, `placeholder-opacity-*`, `flex-grow-*`/`flex-shrink-*` numeric forms, `transform`/`filter` as standalone class, `shadow-sm`-era assumptions flagged only where configured list says so, malformed arbitrary values, and class typos from a maintained denylist such as `bg-acccent`, `text-fg-strong`, double spaces in `className` strings optional). Only flag high-confidence patterns; rule list documented in source. |
| `AV004` | Missing image `alt` / unlabeled icon-only buttons | critical | JSX `<img>` without `alt` attribute; `<Image>` without `alt`; buttons/links whose only content is an icon/SVG or icon-only component without `aria-label`/`aria-labelledby`/`title`; `<a>` with only icon content and no accessible name. |
| `AV005` | Leaked secrets, committed `.env`, unsafe sinks | critical | Secret patterns (AWS access key ids, private key blocks, JWT-like service tokens, `sk_live_`, `ghp_`, `xox[baprs]-`, `AIza…`, `av_live_` followed by 16+ secret chars in source — while allowing masked placeholder forms like `••••`), files named `.env`/`.env.*` not ending in `.example`; `dangerouslySetInnerHTML`, `eval(`, `new Function(`. |
| `AV006` | Dead links and leftover stubs | warning | `href="#"`, empty `href=""`, `javascript:` hrefs, JSX text or comments containing bare `TODO`, `FIXME`, `<Placeholder`, `Coming soon`, `Lorem ipsum`; broken internal links are out of scope. |

  Any detection that is critical in the final repo is fixed, not suppressed. No inline suppression mechanism is required; findings must be resolved.
- **Outputs:** (1) colorized terminal summary with counts by severity, per-rule breakdown and file:line:col snippets (no color when `NO_COLOR` is set or output is piped, keeping logs CI-safe); (2) JSON report `audit-report.json` (summary, rules, findings with code, severity, rule, file, line, column, message, snippet, plus metadata version/timestamp/duration); (3) styled Neo-Brutalist HTML report `audit-report.html` — self-contained inline CSS (hardcoded palette lives inside the CLI's own report template, allowed exception documented in code and excluded from AV001 scanning), editorial header, score cards, rule breakdown, findings table with severity badges, remediation hints and "no findings" celebratory state; uses only system fonts, no external assets. Default output directory `reports/` (gitignored except optional sample). CLI flags: `--root <path>`, `--json <path>`, `--html <path>`, `--no-html`, `--help`, `--version`. Defaults produce all three outputs.
- **Exit codes:** `0` = no critical findings (warnings allowed and clearly summarized); `1` = at least one critical finding; `2` = usage/scan error (invalid path, unreadable file). `--fail-on-warnings` optional flag may raise exit 1 on warnings.
- **Tests (`node:test`):** run against fixture directories and in-memory/temp directories created with `fs.mkdtempSync(path.join(os.tmpdir(), ...))`, removed in `after` hooks. Cover every rule with positive and negative cases, token usage parsing, JSON output shape, HTML escaping (no raw `<script>` injection from findings), exit codes, and a smoke run against the real repo's `src` expecting zero critical findings. `npm test` in the package (and root `npm run test`) runs them using the compiled JS or tsx-free setup (compile first if needed).
- **CI:** `.github/workflows/agentvault-audit.yml` runs on push and pull_request using Node LTS (`actions/checkout`, `actions/setup-node` with npm cache), `npm ci`, lint, typecheck, audit CLI tests, `npm run audit`, and uploads `reports/` via `actions/upload-artifact` with `if: always()`. No secrets required.
- **Final baseline:** the finished repository must pass lint, typecheck, CLI tests, audit CLI on itself with **zero critical findings**, and a production build.

## 14. Cross-Cutting Requirements

- **Accessibility:** target WCAG 2.1 AA for color contrast, keyboard operation, focus visibility, form labels/errors, button/link names, dialog semantics, tab semantics (arrow keys, `role="tablist"`), table headers (`scope="col"` + `aria-sort`), switch semantics (`role="switch"`, `aria-checked`), live-region toasts and chart alternatives. Automated audit rules cover a subset; manual keyboard review required.
- **Responsiveness:** test 390px, 768px, 1024px, 1440px. No horizontal body overflow; floating elements never cover actions; mobile nav drawer traps focus while open.
- **Print:** only invoices print; `@media print` rules live with invoice styles/tokens; verify by printing to PDF from `/invoices`.
- **Performance:** static seed and memoized selectors; charts responsive; avoid unnecessary client bundles on auth pages; no heavy animation loops.
- **Docs:** `README.md` is buyer-facing: what AgentVault is, screenshots/feature list optional, quick start (`npm install`, `npm run dev`), scripts, tier summary, directory map, token system overview, agent pack usage, audit CLI usage/flags/CI, Supabase setup outline, honest "what is mocked" section, customization guide, license note. `AGENTS.md`/`CLAUDE.md`/`OPENCODE.md` as specified.
- **Supabase schema (`db/supabase-schema.sql`):** PostgreSQL DDL for all tenant data: `workspaces`, `workspace_members`, `clients`, `projects`, `deliverables`, `usage_events`, `invoices`, `invoice_items`, `approvals`, `approval_comments`, `api_keys` (hash only), `prompt_assets`, `audit_events`, `webhook_deliveries`, `integrations`; enums or check constraints; PKs (`uuid`), FKs, unique constraints, indexes on `workspace_id` and FKs. Helper function `public.is_workspace_member(target_workspace uuid)` using `auth.uid()` and `security definer` with locked-down search_path; RLS enabled on every table with select/insert/update/delete policies scoped to workspace membership (client-role restrictions where sensible); `updated_at` trigger function; comments explaining that the demo app does not connect to this schema. Must be valid, coherent SQL with no placeholder bodies.

## 15. Quality Bars (Non-Negotiable)

- Zero `TODO`/`FIXME` markers, placeholder comments, "coming soon" panels, empty buttons, dead links, truncated code, `Lorem ipsum` or unused files in shipped code.
- Every state change listed in this spec works in a real browser: theme, accent, branding save, filters, search, sorts, view toggle, project/deliverable edits, Kanban pairing, approval decisions and comments/replies, invoice create/send/pay/delete/print, invite validation/submission, key create/copy/revoke, prompt copy/view, audit search/filters/payload drawer, integration toggles/test payload, CSV export, danger-zone typed confirmation, login/signup validation and magic-link state, design-system tabs/demos/copy buttons, mobile navigation.
- Persistence: reload preserves mutable state, theme, accent and branding; corruption falls back to seed; SSR-safe; no hydration warnings.
- Honest boundaries: every simulated behavior is labeled in UI (demo/invite/test payload/plan) and in code comments; README states clearly that there is no backend, AI call, payment, email or webhook dispatch in the demo.
- Visual QA: no stray hardcoded colors; borders and hard shadows consistent; all interactive elements compress on press; 390px layouts clean; dark and light both polished (not simple inversions where accents lose legibility).
- Code quality: TypeScript strict with no `any` escape hatches, no unused imports/variables, consistent formatting, small focused components, descriptive names, no dead code, no console noise.

## 16. Definition of Done / Acceptance Checklist

1. `npm install` then `npm run dev` serves all 12 view groups with rich seed data, no `.env`, no network calls, no console errors.
2. `npm run lint`, `npm run typecheck`, `npm run test`, `npm run audit` and `npm run build` succeed; audit reports zero critical findings.
3. All 12 routes render meaningfully; `/` through `/design-system` reachable; `/login` and `/signup` have no shell and zero dead links; unknown routes show a styled not-found page with a home link.
4. Manual browser pass at 390px and 1440px in light and dark themes covers the interaction list in §15; reload persistence verified; reset verified.
5. Invoice print preview produces a clean single-document layout without app chrome.
6. AI Agent Pack files exist with complete, consistent content; `.claude/settings.json` is valid JSON.
7. Audit CLI produces terminal report, `audit-report.json`, `audit-report.html`; tests pass; CI workflow is valid YAML; exit codes behave as specified (`1` on critical).
8. `db/supabase-schema.sql` is complete with RLS on every table; README documents setup and limitations.
9. `SPEC.md` remains unmodified from its original committed content after this point in the build.

## 17. Out of Scope

Real auth/sessions, real payments, real email, real webhook dispatch, real LLM calls, server-side persistence, multi-workspace switching, file uploads, PDF generation, i18n, runtime feature gating by license tier, analytics, and Gumroad delivery automation.


