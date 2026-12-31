---
name: add-supabase-table
description: Add a tenant-scoped table to AgentVault's Supabase schema in db/supabase-schema.sql with workspace_id, composite tenant foreign keys, indexes, an updated_at trigger, explicit RLS policies via the membership helpers, TypeScript row types and a typed client hook pattern, plus an RLS test checklist. Use when adding or migrating a database table, writing RLS policies, adding a membership or can_access helper, creating a composite tenant foreign key, drafting Supabase row types or hooks for buyers, or verifying tenant isolation before release.
---

# Add a tenant-scoped Supabase table

Read `db/supabase-schema.sql` first. It is the single reference DDL for AgentVault's production data model and already establishes every convention this skill extends. Remember:

- The demo Next.js app **never** imports a Supabase client, never calls `fetch` and never needs `@supabase/supabase-js`. Database changes are DDL-only unless the user explicitly asks for a separate backend package. The TypeScript types and hook patterns below belong in your production integration layer, not under `src/` of the demo.
- Never edit `SPEC.md`. Keep `AGENTS.md` §11 consistent if a new convention is introduced.
- Every table gets: `id uuid primary key default gen_random_uuid()`, `workspace_id uuid not null references public.workspaces (id) on delete cascade`, foreign keys that include `workspace_id` where the parent is tenant-owned, `created_at`/`updated_at timestamptz not null default now()`, `ENABLE ROW LEVEL SECURITY`, explicit policies for each operation, and indexes on `workspace_id` and every FK column.
- Roles come from `workspace_members.role`: `owner`, `admin`, `strategist`, `designer` (agency seats) and `client_viewer` (client seat, scoped to `client_id`).

## Helper functions you must reuse

Defined in `db/supabase-schema.sql` section 6. All are `security definer`, `stable`, with `set search_path = ''`, and execute is granted to `authenticated` only.

| Helper | Returns true when… | Use for |
| --- | --- | --- |
| `public.is_workspace_member(target_workspace uuid)` | `auth.uid()` has an active membership in the workspace | Workspace-wide read tables (library, team) |
| `public.has_workspace_role(target_workspace uuid, allowed_roles text[])` | membership is active and `role = any(allowed_roles)` | Write policies and admin-only tables |
| `public.is_current_member(target_member uuid, target_workspace uuid)` | the member row is the caller's own active membership | Author-owned rows (comments, audit actors) |
| `public.current_client_id(target_workspace uuid)` | returns the caller's client org for a client seat, else `NULL` | Building client-scoped helpers |
| `public.can_access_client(target_workspace uuid, target_client uuid)` | member and (agency seat or client seat assigned to that client) | Tables with a `client_id` |
| `public.can_access_project(target_project uuid)` | caller can read the project row | Project children (deliverables) |
| `public.can_access_invoice(target_invoice uuid)` | caller can read the invoice row | Invoice children (items) |
| `public.can_access_approval(target_approval uuid)` | caller can read the approval row | Approval children (comments) |

Role bundles used in existing policies:

- **Agency content seats:** `array['owner', 'admin', 'strategist', 'designer']` — projects, deliverables, approvals, prompt_assets.
- **Billing seats:** `array['owner', 'admin', 'strategist']` — invoices, invoice_items, usage_events inserts.
- **Admins:** `array['owner', 'admin']` — clients, keys, integrations, webhook deliveries, destructive deletes, workspace settings.
- **Owner only:** workspace delete, removing non-owner members, changing owner rows.

When a new table is a child of a client-scoped parent (e.g. rows hang off a `report` that has `client_id`), add a dedicated `public.can_access_<parent>(target uuid)` helper in section 6 of the schema rather than nesting `EXISTS` subqueries that re-enter RLS. Keep helpers `security definer`, `stable`, `set search_path = ''`, fully qualified (`public.…`, `auth.uid()`), and give them a `comment on function`.

## Worked example: adding a tenant-scoped `client_reports` table

This single worked example walks through the complete change for one new table, `client_reports` (monthly reports scoped to a client and optionally to a project): migration SQL, indexes, trigger, RLS policies, TypeScript row types and a typed client hook. Adapt the names and constraints for your table.

Append the new table in section 2 (tables) of `db/supabase-schema.sql`, its indexes in section 3, its trigger in section 4 (or a dedicated section if it needs a custom function), and its RLS policies in section 8. The table and indexes:

```sql
-- ----------------------------------------------------------------------------
-- client_reports
-- ----------------------------------------------------------------------------
create table public.client_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null,
  project_id uuid,
  title text not null,
  month text not null,
  highlights text[] not null default '{}'::text[],
  shared_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_reports_title_check check (char_length(btrim(title)) between 2 and 140),
  constraint client_reports_month_check check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  constraint client_reports_highlights_check check (cardinality(highlights) <= 12),
  constraint client_reports_id_workspace_key unique (id, workspace_id),
  constraint client_reports_client_fk foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete cascade,
  constraint client_reports_project_fk foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete no action,
  constraint client_reports_created_by_fk foreign key (created_by, workspace_id)
    references public.workspace_members (id, workspace_id) on delete set null
);

comment on table public.client_reports is
  'Monthly client-facing reports. Client seats can read reports for their own client org only.';

create index client_reports_workspace_month_idx on public.client_reports (workspace_id, month desc);
create index client_reports_client_idx on public.client_reports (client_id, workspace_id);
create index client_reports_project_idx on public.client_reports (project_id, workspace_id) where project_id is not null;
create index client_reports_created_by_idx on public.client_reports (created_by) where created_by is not null;
```

Notes on the table definition:

- `project_id` and `created_by` are nullable here, so their composite FKs are only enforced when the optional column is set (MATCH SIMPLE). If a project or author is required, add `not null`. Every foreign key still includes `workspace_id` so a row can never reference another tenant's parent.
- `on delete cascade` for "owned by" children; `on delete no action` when deleting the parent should be blocked while independent records exist (invoices, approvals). Workspace deletion still cascades cleanly because every table also references `workspaces (id) on delete cascade`.
- Prefer text + CHECK over enums so values mirror the TypeScript literal unions and can evolve without `ALTER TYPE`.
- Add unique constraints that child tables will reference: `unique (id, workspace_id)` (and wider combinations such as `unique (id, client_id, workspace_id)` when grandchildren need them).

Trigger:

```sql
create trigger client_reports_set_updated_at before update on public.client_reports
  for each row execute function public.set_updated_at();
```

RLS:

```sql
alter table public.client_reports enable row level security;

create policy client_reports_select_scoped on public.client_reports
  for select to authenticated
  using (public.can_access_client(workspace_id, client_id));

create policy client_reports_insert_agency on public.client_reports
  for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer'])
    and (created_by is null or public.is_current_member(created_by, workspace_id))
  );

create policy client_reports_update_agency on public.client_reports
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy client_reports_delete_admins on public.client_reports
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));
```

Policy rules:

- One policy per operation (`select`, `insert`, `update`, `delete`). Never `using (true)`; never combine multiple commands in one policy with `for all` when scopes differ.
- `insert`/`update` use `with check` so the new row must also satisfy the tenant and role rules; `select`/`delete` use `using`.
- Append-only tables (like `audit_events`) intentionally omit `update`/`delete` policies and say so in a comment — RLS then denies those commands.
- Client seats get read access only to rows tied to their own `client_id`; they may insert comments on approvals they can read, writing as their own membership row via `public.is_current_member(author_member_id, workspace_id)`.
- Never rely on the UI to enforce roles. The policy is the boundary.
- If a table contains secrets or hashes, revoke the blanket grant and grant column-level privileges as done for `api_keys` in section 10.

If the table belongs to the demo domain too, also update the seed/type/selector layers so the mock portal stays coherent (`src/types/index.ts`, `src/data/*.ts`, `src/data/selectors.ts`, and `README.md`'s data-model table).

## Row types for `client_reports` (production layer)

Mirror the SQL exactly; keep snake_case for database rows and map to camelCase view models at the edge. `Database` is the generated Supabase type (`supabase gen types typescript --project-id <ref> > database.types.ts`).

```ts
// production/lib/supabase/reports.ts — backend code, not part of the demo app.
import type { SupabaseClient } from "@supabase/supabase-js";

export interface ClientReportRow {
  id: string;
  workspace_id: string;
  client_id: string;
  project_id: string | null;
  title: string;
  month: string;
  highlights: string[];
  shared_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientReportInsert {
  workspace_id: string;
  client_id: string;
  project_id?: string | null;
  title: string;
  month: string;
  highlights?: string[];
}

export interface ClientReportUpdate {
  title?: string;
  highlights?: string[];
  shared_at?: string | null;
}
```

## Typed client hook for `client_reports` (production layer)

Use it in your production app on top of a `createBrowserClient()` / server client. The demo app has no such module and must not add one.

```tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClientReportInsert, ClientReportRow, ClientReportUpdate } from "./reports";

type LoadState =
  | { status: "loading"; rows: ClientReportRow[]; error: null }
  | { status: "ready"; rows: ClientReportRow[]; error: null }
  | { status: "error"; rows: ClientReportRow[]; error: string };

export function useClientReports(
  supabase: SupabaseClient,
  workspaceId: string,
  clientId: string | null,
): LoadState & {
  refresh: () => Promise<void>;
  createReport: (input: Omit<ClientReportInsert, "workspace_id">) => Promise<ClientReportRow>;
  updateReport: (id: string, patch: ClientReportUpdate) => Promise<ClientReportRow>;
} {
  const [state, setState] = useState<LoadState>({ status: "loading", rows: [], error: null });

  const refresh = useCallback(async () => {
    let query = supabase
      .from("client_reports")
      .select("id, workspace_id, client_id, project_id, title, month, highlights, shared_at, created_by, created_at, updated_at")
      .eq("workspace_id", workspaceId)
      .order("month", { ascending: false });
    if (clientId !== null) query = query.eq("client_id", clientId);
    const { data, error } = await query;
    if (error) {
      setState({ status: "error", rows: [], error: error.message });
      return;
    }
    setState({ status: "ready", rows: data ?? [], error: null });
  }, [supabase, workspaceId, clientId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createReport = useCallback(
    async (input: Omit<ClientReportInsert, "workspace_id">) => {
      const { data, error } = await supabase
        .from("client_reports")
        .insert({ ...input, workspace_id: workspaceId })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      await refresh();
      return data as ClientReportRow;
    },
    [supabase, workspaceId, refresh],
  );

  const updateReport = useCallback(
    async (id: string, patch: ClientReportUpdate) => {
      const { data, error } = await supabase
        .from("client_reports")
        .update(patch)
        .eq("id", id)
        .eq("workspace_id", workspaceId)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      await refresh();
      return data as ClientReportRow;
    },
    [supabase, workspaceId, refresh],
  );

  return { ...state, refresh, createReport, updateReport };
}
```

Hook rules:

- Always filter by `workspace_id` in queries as defense in depth, even though RLS enforces it.
- Select explicit columns rather than `*` for tables with protected columns (`api_keys` never exposes `key_hash` to `authenticated`).
- Never put the service-role key in browser code. Only server-side jobs (ingest, webhook dispatch, key hashing) may use it.
- Map Supabase errors into the UI's own inline/toast states; never render raw error text through HTML injection.
- After writes, refresh or patch state from the returned row so the UI reflects server-side trigger changes (`updated_at`).

## RLS test checklist

Run these checks in a scratch Supabase branch or local stack (`supabase start && supabase db reset`) before shipping a migration. Seed two workspaces (A and B), users `owner_a`, `client_a` (client_viewer for client 1 of workspace A), `owner_b`, and sample rows in both workspaces. In each SQL block, impersonate a user with:

```sql
begin;
select set_config('request.jwt.claims', json_build_object('sub', '<auth-user-uuid>', 'role', 'authenticated')::text, true);
set local role authenticated;
-- run the assertions below, then ROLLBACK;
```

- [ ] **RLS enabled everywhere:** `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;` returns no rows.
- [ ] **Policy coverage:** every new table has separate `select`, `insert`, `update`, `delete` policies (or a documented intentional gap such as append-only audit logs). `select * from pg_policies where schemaname = 'public' and tablename = '<table>';`
- [ ] **Cross-tenant isolation (read):** `owner_a` sees only workspace A rows; `select count(*) from public.<table> where workspace_id = '<workspace_b>';` returns `0` and `select * from public.<table>` returns no B rows.
- [ ] **Cross-tenant isolation (write):** `owner_a` inserting a row with `workspace_id` B fails with an RLS violation; `update`/`delete` against B rows affects `0` rows.
- [ ] **Client scoping:** `client_a` sees only rows whose `client_id` is their own client org; rows for other clients in workspace A return `0` rows. Attempts to insert/update/delete content rows fail.
- [ ] **Role boundaries:** a `designer` or `strategist` cannot insert/update/delete `api_keys`, `integrations`, `workspace_members`, `clients`, `webhook_deliveries`; a `client_viewer` cannot write approvals/projects; admins cannot promote anyone to `owner` or edit an owner row.
- [ ] **Bootstrap path:** calling `select public.create_workspace('Northbeam AI Studio', 'northbeam-ai-studio', 'Maya Okafor');` as a fresh authenticated user creates exactly one workspace and one `owner` row; calling it anonymously fails.
- [ ] **Tenant-consistent FKs:** inserting a row with `workspace_id` A and a `client_id`/`project_id` that belongs to workspace B fails with a foreign-key violation, even as the service role.
- [ ] **Constraints:** invalid enum-like values, negative money/quantity, mismatched decision fields (`approvals_decision_check`), and self-referencing/multi-level comment replies are rejected.
- [ ] **Append-only audit:** `update public.audit_events set summary = 'x'` and `delete from public.audit_events` as `owner_a` affect `0` rows; insert by an agency seat succeeds; select by `client_viewer` returns `0` rows.
- [ ] **Protected columns:** `select key_hash from public.api_keys` as `authenticated` fails with a permission error even for `owner_a`.
- [ ] **Anonymous denial:** with `set local role anon;` every table query returns a permission error.
- [ ] **Cascade sanity:** deleting workspace A cascades all tenant rows; deleting a client with invoices is blocked (`on delete no action`); deleting a draft invoice removes its items.
- [ ] **Demo app untouched:** searching for `@supabase/supabase-js` under `src/` returns nothing; `npm run test`, `npm run audit` and `npm run build` still pass.

## Anti-patterns

- **No tenant table without the tenancy columns:** every table needs `id uuid primary key default gen_random_uuid()`, `workspace_id uuid not null references public.workspaces (id) on delete cascade`, `created_at`/`updated_at timestamptz not null default now()`, and indexes on `workspace_id` plus every foreign-key column.
- **No `using (true)` or `with check (true)` policies** and no broad `for all` policy with different read and write scopes. Write one policy per operation (`select`, `insert`, `update`, `delete`) with the matching role bundle and tenant helper; never rely on hidden UI buttons for authorization.
- **No single-column foreign keys to tenant-owned parents** where a row could cross workspaces. Reference `(parent_id, workspace_id)` against the parent's `unique (id, workspace_id)` (add that constraint to the parent if a grandchild needs it), and never omit the `on delete` behavior.
- **No unsafe helper functions:** every helper is `security definer`, `stable`, `set search_path = ''`, fully qualifies `public.` and `auth.uid()`, has a `comment on function`, and is revoked from `public`/`anon` before being granted to `authenticated` only (follow the section 9 block).
- **No UPDATE/DELETE policies on append-only tables** such as `audit_events`; document the intentional gap so RLS denies those commands.
- **No secrets in rows, `config`, `payload` or `request_headers`.** `api_keys` stores only a SHA-256 `key_hash` plus masked display fields (`key_prefix`, `last4`) and keeps `key_hash` hidden from `authenticated` via column privileges (section 10). Never put the service-role key in browser code, and never send raw keys or magic-link emails into an audit payload.
- **Do not import `@supabase/supabase-js` into the demo `src/`**, add a Supabase client, add `fetch`, or create route handlers/cookies. The row types and hook live in your production integration layer.
- **Avoid Postgres enums for UI status lists:** prefer `text` + named `CHECK` constraints that mirror the TypeScript literal unions, and keep generated `Database` types in sync with every column and constraint.
- **Do not skip RLS verification** or claim it ran when Docker/Supabase CLI is unavailable. Run the checklist on two workspaces, a client seat and `anon`; if runtime checks cannot run, say so explicitly and list the SQL you would run.
- **Never edit `SPEC.md`.** If the schema and the spec conflict, change the schema and report the conflict.
