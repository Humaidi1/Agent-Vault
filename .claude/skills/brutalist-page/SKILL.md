---
name: brutalist-page
description: Scaffold and verify a new AgentVault route under src/app inside the workspace shell or auth layout, with token-only Neo-Brutalist styling, typed seed data, selector-driven aggregates, accessible components, responsive behavior and audit gates. Use when adding a route or page, creating a workspace screen or auth screen, restructuring a page, adding a sidebar nav entry, or scaffolding a feature under src/components/features/<route>/.
---

# Scaffold a Neo-Brutalist page

Use this skill whenever you add a route to AgentVault. Read `AGENTS.md` §3–§8 and the relevant `SPEC.md` section first. Never edit `SPEC.md`.

## Ground rules

- **Placement:** workspace pages live in `src/app/(workspace)/<route>/page.tsx` and inherit `AppShell` from `src/app/(workspace)/layout.tsx` (collapsible `Sidebar`, `Topbar` with Ctrl+K / Cmd+K `CommandPalette`, `ClientOrgSwitcher`, `MobileNav`, skip link, `main`). Auth pages live in `src/app/(auth)/<route>/page.tsx` and inherit `AuthShell` from `src/app/(auth)/layout.tsx`. Never wrap a page in the shell yourself.
- **Thin route:** `page.tsx` exports `metadata` and renders one screen component from `src/components/features/<route>/`. No hooks, state, calculations or big JSX in the route file.
- **Server/client split:** the route file stays a Server Component. Put `"use client"` at the top of the feature screen (or split interactive parts into client children) whenever it uses hooks, charts, overlays, `useAppState` or `useToast`.
- **Direct imports:** import primitives by file from `@/components/ui/<Name>` (for example `@/components/ui/Button`, `@/components/ui/Card`, `@/components/ui/DataTable`, `@/components/ui/Checkbox`). There is no barrel `index.ts` under `src/components/ui/`. Charts import from `@/components/charts/<Name>`.
- **Headings:** exactly one `<h1>` per page, rendered by `PageHeader` (`eyebrow: string`, `title: string`, `description: ReactNode`, optional `actions`). Sections use `<h2>`, cards use `<h3>` or `CardHeader` titles.
- **Contrast and tokens:** colors only through token utilities (`bg-bg`, `bg-surface`, `bg-muted`, `bg-inverse`, `text-fg`, `text-sub`, `text-soft`, `text-disabled`, `border-ink`, `border-ink-subtle`, `bg-accent`, `text-accent-ink`, `bg-cyan`, `bg-coral`, `bg-emerald`, `bg-amber`, `bg-white-0`, `bg-scrim`, `shadow-brutal-sm|md|lg`, `font-display|body|mono`). No hex/rgb/hsl, no default Tailwind palette utilities, no gradients as decoration, no `rounded-*` other than none, no blur or translucent overlays.
- **Interactive physics:** pressable controls use `shadow-brutal-sm` (or `shadow-brutal-md`) plus `active:translate-x-[3px] active:translate-y-[3px] active:shadow-none`. Use `Button`, `LinkButton`, `IconButton` (the `label` prop is required) before writing raw elements.
- **Shared primitives:** `Button`, `IconButton`, `LinkButton`, `Badge`, `Card`/`CardHeader`, `Input`, `Select`, `Textarea`, `Field` (`FieldShell`, `describedBy`, `inputClass`), `Checkbox`, `Toggle`/`Switch`, `Tabs`, `Modal`, `Drawer`, `Table` (`TableWrap`, `THead`, `TBody`, `TR`, `TH`, `SortableTH`, `TD`), `DataTable`, `CodeCopyBox`, `Skeleton`, `EmptyState`, `Progress`, `Slider`, `Toast` (via `useToast()` from `@/providers/ToastProvider`), `Avatar`. Charts: `SpendRevenueChart`, `ModelCostChart`, `CacheSplitChart`, `MiniBarChart`, `MiniSparkline`, `ChartFrame`, `ChartLegend`, `useChartTokens`.
- **Seed first:** initial render is always deterministic seed state. Modular collections in `src/data/` (`projects.ts`, `billing.ts`, `approvals.ts`, `library.ts`, `operations.ts`) are aggregated by `src/data/mock-data.ts`, re-exported by `src/data/seed.ts` and deep-cloned by `createSeedWorkspace()`. Coverage is Jul–Dec 2026 and December 2026 is always "this month". Never call `Date.now()` in seed data or `Math.random()` for secrets. Currency via `formatUsd` / `formatUsdPrecise`, dates via `formatDate` / `formatShortDate` / `formatDateTime` in `src/lib/format.ts`.
- **Aggregates belong in selectors:** add derived values to `src/data/selectors.ts` rather than computing sums in JSX. Screens only format and lay out values returned by selectors.
- **Empty states:** every filterable list has a meaningful bordered `EmptyState` (`title`, `description`, optional `icon`, optional `action`) with a clear-filters action and no dead controls.

## Step-by-step

1. **Read the contract.** Find the screen's requirements in `SPEC.md`, the tokens in `AGENTS.md` §3, and neighboring screens in `src/components/features/` to match conventions.
2. **Add types** in `src/types/index.ts` (or a focused file under `src/types/`) if the domain model grows. Use discriminated unions and literal types; no `any`.
3. **Add seed** to the relevant `src/data/*.ts` module (or a new module re-exported through `src/data/mock-data.ts`), keeping IDs as readable slugs such as `cli_kestrel` and `prj_kestrel_intake`, and dates as fixed ISO strings. If the collection is persisted, include it in `mockData` and `createSeedWorkspace()`.
4. **Add selectors** in `src/data/selectors.ts` for anything computed (filtering, totals, counts, grouped series). Keep them pure and typed; reuse `referenceData` from `src/data/seed.ts` for read-only joins.
5. **Add provider actions** only if the screen mutates state. In `src/providers/AppStateProvider.tsx`:
   - validate the inputs and return a typed result or report validation errors in the form;
   - update state immutably inside `setState((prev) => …)`;
   - append an `AuditEvent` with the existing module-private `makeAuditEvent({ action, category, target, summary, payload })` helper (actor defaults to `OWNER_ACTOR`, Maya Okafor, Owner) and `withAudit(state, event)`;
   - emit new action names from the catalog in `AGENTS.md` §6 (`AuditEvent.action` is a plain string, so add the name to that catalog and docs);
   - expose the action on `AppStateContextValue` and the provider `value` memo;
   - never store raw keys, passwords or magic-link emails in the workspace slice or audit payloads.
   If you add or extend a persisted slice, also update `WorkspaceState` in `src/types/index.ts`, `createSeedWorkspace()` in `src/data/seed.ts` and the `arrayKeys` list in `isWorkspaceState()` in `src/lib/safe-storage.ts`. The existing persistence effect writes `agentvault:v1:workspace` after hydration; no extra storage code is needed.
6. **Build the screen** under `src/components/features/<route>/<Name>Screen.tsx`:
   - `"use client"` when interactive;
   - read shared state with `useAppState()` (which exposes `state`, `hydrated`, actions and `toast`) or `useToast()` from `@/providers/ToastProvider`;
   - use `PageHeader` as the first element;
   - use `Card`/`CardHeader`, `Badge`, `Table` primitives (`TableWrap`, `THead`, `TBody`, `TR`, `TH`, `SortableTH`, `TD`) or `DataTable` with `DataTableColumn<T>` columns, `Input`/`Select`/`Textarea` with labels, `Checkbox` (`id`, `label`, `description?`, `error?`), `Toggle` or `Switch` (`checked`, `onCheckedChange`, `label`), `Slider`, `Progress`, `Tabs`, `Modal`, `Drawer`, `CodeCopyBox`, `Skeleton`, `EmptyState`, `Avatar`, and charts from `src/components/charts/` — not one-off re-implementations;
   - use `Modal` for centered tasks and `Drawer` for detail panes; only one overlay at a time; both already use `useFocusTrap`, close on Esc/scrim and restore focus;
   - for deep links (`?project=`, `?client=`, `?artifact=`, `?new=1`, `?invite=1`, `?tab=`, `?new=1` on `/invoices`), read `useSearchParams()` in a `useState` initializer (validate against seed ids) and wrap the screen in `<Suspense>` in `page.tsx`;
   - use `useToast()` / `AppStateProvider.toast` for feedback: `{ title, description?, tone?: "success" | "error" | "warning" | "info" }`; never `console.log` or silent failures;
   - label every icon-only control (`IconButton` with required `label`), hide decorative icons with `aria-hidden="true"`, and never use `href="#"`.
7. **Add the route** `src/app/(workspace)/<route>/page.tsx`:

   ```tsx
   import type { Metadata } from "next";
   import { Suspense } from "react";
   import { ReportsScreen } from "@/components/features/reports/ReportsScreen";

   export const metadata: Metadata = {
     title: "Reports",
   };

   export default function ReportsPage() {
     return (
       <Suspense
         fallback={
           <div className="border-2 border-ink bg-surface p-6 font-mono text-sm text-soft shadow-brutal-sm">
             Loading reports…
           </div>
         }
       >
         <ReportsScreen />
       </Suspense>
     );
   }
   ```

   Omit `Suspense` only when the screen does not call `useSearchParams()`.
8. **Navigation:** add an item to `NAV_GROUPS` (with optional `countKey?: "projects" | "approvals" | "invoices"`) or, only for the design system, `DESIGN_SYSTEM_ITEM` in `src/components/layout/nav.ts` when it belongs in the sidebar. Update `navLabelForPath` when the page title differs from the route. Otherwise link to it from a contextual tile or quick action. Note `ClientOrgSwitcher` already navigates to `/projects?client=<clientId>` for `cli_kestrel`, `cli_harbor` and `cli_solis`.
9. **Design System:** only when you add or change a reusable primitive in `src/components/ui/`, update its live specimens, variants, sizes, states and copyable TSX snippet in `src/components/features/design-system/` (`designSystemSnippets.ts` index/snippets, `SectionsFoundation.tsx` for foundation controls and `SectionsRemaining.tsx` for tabs/modal/drawer/tables/toasts/sliders/charts).
10. **Tests and docs:** extend selector/CLI tests when logic is non-trivial and update the route table in `README.md` when navigation changes.

## Responsive and accessibility checklist

- Verify at **390px**, **768px**, **1024px** and **1440px**: no horizontal page scroll; tables scroll inside `TableWrap` (used by `DataTable`); filter bars wrap; drawers/modals become edge-to-edge sheets on small screens; touch targets stay at least 40px.
- Use semantic landmarks: `PageHeader` is the top of `<main>`; sections use `<section aria-labelledby>` with an id on the heading.
- Inputs always have a visible `<label>` (via `Input`/`Select`/`Textarea` or `FieldShell`), `aria-invalid` when failing and error text linked by `aria-describedby`; `Checkbox` links its `description`/`error` the same way. Errors are announced (`role="alert"` or a polite live region).
- `Toggle`/`Switch` render `role="switch"` with `aria-checked`; `Tabs` provide tablist semantics with roving focus; `DataTable`/`SortableTH` expose `aria-sort`; `Skeleton` is `aria-hidden="true"` and stops pulsing under `motion-reduce`.
- Buttons that open overlays or toggle state expose it (`aria-haspopup="dialog"`, `aria-expanded`, `aria-pressed`, `aria-controls`).
- Charts must sit inside `ChartFrame` (or use wrappers that include it) so the summary, legend and hidden data table are present.
- Keyboard-test every flow: tab order, Enter/Space activation, arrow keys for tabs, Esc closing overlays, and focus returning to the trigger.
- Simulated behavior is labeled in the UI and in a code comment (`// Mock adapter: no network request is made.`). No `fetch`, cookies, route handlers or external assets.

## Verification

```text
npm run typecheck
npm run lint
npm run test
npm run audit
npm run build
```

All five must pass, and `npm run audit` must report zero critical findings and zero warnings. Confirm `(Get-FileHash -LiteralPath .\SPEC.md -Algorithm SHA256).Hash` is still `FBE72089E43B7BD2EA801E03DB26801F6BB92430CC1D55195CC4EF54AA160CCC`.

## Worked example: adding `/reports`

Agency analysts want a "Reports" page listing monthly client reports with a "Mark as shared" action. Here is the whole slice from type to verified screen.

1. **Type** (`src/types/index.ts`):

   ```ts
   export interface ClientReport {
     id: string;
     clientId: string;
     projectId: string;
     title: string;
     month: string; // ISO month, e.g. "2026-12"
     highlights: string[];
     sharedAt: string | null;
   }
   ```

   Add `reports: ClientReport[]` to `WorkspaceState` in the same file.

2. **Seed** (`src/data/reports.ts`): export `seedReports: ClientReport[]` using the real client/project IDs (`cli_kestrel`, `cli_harbor`, `cli_solis`; `prj_kestrel_intake`, `prj_kestrel_kb`, `prj_harbor_quote`, `prj_harbor_carrier`), fixed ISO months in 2026 and `sharedAt: null` for drafts. Re-export `seedReports` from `src/data/mock-data.ts` and include `reports: seedReports` in `mockData` so `createSeedWorkspace()` clones it.

3. **Persistence shape** (`src/lib/safe-storage.ts`): add `"reports"` to the `arrayKeys` array inside `isWorkspaceState()` so stored workspaces validate the new slice and corrupt data falls back to seed.

4. **Selector** (`src/data/selectors.ts`): add `getReports(state: WorkspaceState, filters)` returning `{ rows, total, sharedCount, draftCount }`; it filters `state.reports` by client, month and search, and joins client names with `getClientName(row.clientId)`.

5. **Provider** (`src/providers/AppStateProvider.tsx`): add `shareReport: (reportId: string) => void` to `AppStateContextValue`, implement it beside the other `useCallback` actions, and include it in the `value` memo and its dependency array:

   ```tsx
   const shareReport = useCallback((reportId: string): void => {
     setState((prev) => {
       const report = prev.reports.find((entry) => entry.id === reportId);
       if (!report || report.sharedAt !== null) return prev;
       const event = makeAuditEvent({
         action: "report.shared",
         category: "project",
         target: report.id,
         summary: `Shared ${report.title}`,
         payload: { reportId: report.id, clientId: report.clientId, month: report.month },
       });
       const reports = prev.reports.map((entry) =>
         entry.id === reportId ? { ...entry, sharedAt: event.timestamp } : entry,
       );
       return withAudit({ ...prev, reports }, event);
     });
   }, []);
   ```

   `makeAuditEvent`, `withAudit`, `OWNER_ACTOR` and `useCallback` already exist in the provider; `AuditEvent.action` is a string, so document `report.shared` in `AGENTS.md` §6. The existing persistence effect saves `agentvault:v1:workspace` after hydration once `reports` is part of `WorkspaceState`.

6. **Screen** (`src/components/features/reports/ReportsScreen.tsx`): `"use client"`; import `PageHeader` from `@/components/layout/PageHeader`, `Badge`/`Button`/`Card`/`CardHeader`/`EmptyState`/`Input`/`Select` from their `@/components/ui/<Name>` files, and `DataTable` + `type DataTableColumn` from `@/components/ui/DataTable`. Use `PageHeader` with `eyebrow="Workspace · Reports"`, `title="Client Reports"`, a `Card` toolbar with labelled search `Input` and client `Select`, and rows from `getReports(state, filters)`:

   ```tsx
   const columns: DataTableColumn<ClientReport>[] = [
     { key: "title", header: "Report", sortValue: (row) => row.title, render: (row) => row.title },
     { key: "client", header: "Client", sortValue: (row) => getClientName(row.clientId), render: (row) => getClientName(row.clientId) },
     { key: "month", header: "Month", sortValue: (row) => row.month, render: (row) => formatMonthKey(row.month, true) },
     {
       key: "status",
       header: "Status",
       render: (row) => <Badge tone={row.sharedAt ? "emerald" : "neutral"}>{row.sharedAt ? "Shared" : "Draft"}</Badge>,
     },
     {
       key: "action",
       header: "Action",
       render: (row) => (
         <Button size="sm" variant="secondary" disabled={row.sharedAt !== null} onClick={() => share(row)}>
           Mark as shared
         </Button>
       ),
     },
   ];

   <DataTable ariaLabel="Client reports" rows={rows} rowKey={(row) => row.id} columns={columns} emptyMessage="No reports match these filters." />
   ```

   Destructure `{ state, shareReport, toast }` from `useAppState()`. `share(row)` calls `shareReport(row.id)` then `toast({ title: "Report marked as shared", description: "Demo only — no client email is sent.", tone: "success" })`. When `rows.length === 0`, render `<EmptyState title="No reports match" description="Adjust the client, month or search filters." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />`.

7. **Route and nav** (`src/app/(workspace)/reports/page.tsx`): the `ReportsPage` pattern above with `metadata.title = "Reports"`; omit the `Suspense` wrapper unless `ReportsScreen` calls `useSearchParams()` (for example to prefilter from `?client=`). If reports belong in the sidebar, import `FileText` from `lucide-react` and add `{ href: "/reports", label: "Reports", icon: FileText }` to the `Workspace` group in `NAV_GROUPS` in `src/components/layout/nav.ts`.

8. **Verify:** run the five commands above; test 390px and 1440px in light and dark; share a report, reload and confirm the shared state persists and the `report.shared` entry appears in `/audit-log`; open Settings → Danger zone and confirm `RESET WORKSPACE` returns reports to draft and clears the added audit event.

## Anti-patterns

- **Do not wrap a page in `<AppShell>`** or rebuild sidebar/topbar markup — `(workspace)/layout.tsx` already renders the shell. Do not put `"use client"`, hooks or `useSearchParams()` directly in a Server Component route file.
- **Do not hardcode colors or visual hacks:** no hex/rgb/hsl, inline `style={{ color: … }}`, default Tailwind palette classes (`bg-white`, `text-gray-700`, `bg-lime-300`), gradients as decoration, `rounded-*`, blur or glass effects. Use token utilities and `text-accent-ink` on accent fills.
- **Do not compute KPIs, totals or filtered rows in JSX.** Put arithmetic in `src/data/selectors.ts`; screens format values from selectors.
- **Do not use `Math.random()` or `Date.now()` in seed data.** "This month" is always December 2026; use fixed ISO timestamps and readable seed IDs.
- **Do not invent a seed ID.** Reuse real IDs from `src/data/` (clients `cli_kestrel`, `cli_harbor`, `cli_solis`; projects `prj_kestrel_intake`, …); a broken reference violates the seed invariants.
- **Do not use raw icon-only buttons, `href="#"` or empty handlers.** Use `IconButton label="…"`, `Button`, `LinkButton` or Next `Link`; disable a control rather than giving it a no-op click.
- **Do not import from a non-existent `@/components/ui` barrel** or re-create `Modal`/`Drawer` focus traps; use the file imports and shared overlays, one at a time.
- **Do not add `fetch`, route handlers, server actions, cookies, external fonts/images or `next/font/google`.** Simulated behavior needs visible "Demo"/"simulated" copy and a `// Mock adapter: no network request is made.` comment.
- **Do not persist raw API keys, passwords or magic-link emails** — keep raw keys in component state only and store `prefix`, `last4` and `masked`; never put secrets in an audit payload.
- **Do not add a persisted slice without updating all three shape points** (`WorkspaceState`, `createSeedWorkspace()`, `isWorkspaceState()`) or bypass `src/lib/safe-storage.ts` with direct `localStorage` access during render or at module scope.
- **Do not write `any`, use non-null assertions to silence checks, add dependencies, or add a route with no empty state** for filters that can match nothing.
