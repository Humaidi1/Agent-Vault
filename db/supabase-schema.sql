-- ============================================================================
-- AgentVault — multi-tenant Supabase schema (reference DDL)
-- ============================================================================
--
-- WHAT THIS IS
--   Production-ready PostgreSQL DDL for the AgentVault data model, written for
--   Supabase (Postgres 15+): uuid keys, auth.users linkage, Row Level Security
--   on every table, tenant-consistent composite foreign keys and a
--   security-definer workspace bootstrap function.
--
-- WHAT THIS IS NOT
--   The AgentVault demo app does NOT connect to this schema. The Next.js app is
--   100% client-side with seeded data and localStorage; it never imports a
--   Supabase client, never reads SUPABASE_URL / SUPABASE_ANON_KEY and never
--   sends SQL or HTTP requests. This file is the reference path for
--   teams that want to move the portal onto a real backend.
--
-- TENANCY MODEL
--   * Every tenant-owned row carries workspace_id uuid NOT NULL referencing
--     public.workspaces(id) ON DELETE CASCADE.
--   * Child tables reference parents with composite foreign keys that include
--     workspace_id, so a row can never point at another workspace's data even
--     if application code has a bug.
--   * A user's access comes exclusively from public.workspace_members linked to
--     auth.uid(). Roles: owner, admin, strategist, designer (agency seats) and
--     client_viewer (client seat, scoped to one client org inside the workspace).
--
-- ROLE SUMMARY (enforced by RLS)
--   owner / admin        Full workspace administration: branding, members,
--                        API keys, integrations, webhook deliveries, clients,
--                        and every content table.
--   strategist           Projects, deliverables, usage, invoices, approvals,
--                        prompts and audit visibility. No member/key/integration
--                        administration.
--   designer             Projects, deliverables, approvals, prompts and audit
--                        visibility. No invoices, usage writes, members, keys or
--                        integrations administration.
--   client_viewer        Read-only access to rows that belong to their own
--                        client org (clients, projects, deliverables, usage,
--                        invoices, invoice items, approvals) and the ability to
--                        post and edit their own comments on their own approvals.
--
-- NOTES
--   * Domain values are text + CHECK constraints (not enums) so they mirror the
--     TypeScript literal unions in src/types/index.ts and can evolve without
--     ALTER TYPE migrations.
--   * Raw API keys are never stored: api_keys keeps SHA-256 hash only and a
--     masked display derived from prefix + last4. key_hash is hidden from the
--     authenticated role through column-level privileges.
--   * audit_events is append-only for tenants: SELECT + INSERT policies exist,
--     UPDATE/DELETE have no policy and therefore are denied under RLS.
--   * Naming follows SPEC.md, which is the locked contract for this repo:
--     requested logical tables map as organizations -> workspaces,
--     members -> workspace_members, usage_logs -> usage_events and
--     audit_logs -> audit_events. projects, deliverables, invoices, approvals
--     keep their exact names. No compatibility views exist because the demo
--     never connects to this schema.
--   * updated_at is maintained by the public.set_updated_at() trigger.
--   * Run this file in the Supabase SQL editor or as a migration. It is
--     idempotent for enums (none) but not for tables; use a fresh schema or
--     wrap changes in your migration tooling.
-- ============================================================================

begin;

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. Shared trigger helpers
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'BEFORE UPDATE trigger helper: stamps updated_at with the statement timestamp.';

-- ============================================================================
-- 2. Tables
-- ============================================================================

-- ----------------------------------------------------------------------------
-- workspaces
-- ----------------------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  plan_name text not null default 'Pro Agency',
  plan_price_usd numeric(10, 2) not null default 199.00,
  monthly_token_quota bigint not null default 2500000,
  renews_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_name_check check (char_length(btrim(name)) between 2 and 40),
  constraint workspaces_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint workspaces_slug_key unique (slug),
  constraint workspaces_plan_price_check check (plan_price_usd >= 0),
  constraint workspaces_quota_check check (monthly_token_quota > 0)
);

comment on table public.workspaces is
  'Tenant root. One row per agency workspace. Created through public.create_workspace() which also inserts the owner membership row.';

-- ----------------------------------------------------------------------------
-- clients
-- ----------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  initials text not null,
  industry text not null,
  contact_name text not null,
  contact_email text not null,
  accent text not null default 'cyan',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_name_check check (char_length(btrim(name)) between 1 and 80),
  constraint clients_initials_check check (initials ~ '^[A-Z0-9]{1,3}$'),
  constraint clients_contact_email_check check (position('@' in contact_email) > 1 and char_length(btrim(contact_email)) <= 320),
  constraint clients_accent_check check (accent in ('cyan', 'amber', 'emerald')),
  constraint clients_workspace_name_key unique (workspace_id, name),
  constraint clients_id_workspace_key unique (id, workspace_id)
);

comment on table public.clients is
  'Client organisations billed by a workspace. Client seats (role = client_viewer) are scoped to one row through workspace_members.client_id.';

-- ----------------------------------------------------------------------------
-- workspace_members
-- ----------------------------------------------------------------------------
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  full_name text not null,
  role text not null,
  member_type text not null,
  client_id uuid,
  status text not null default 'invited',
  invited_by uuid references auth.users (id) on delete set null,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspace_members_role_check check (role in ('owner', 'admin', 'strategist', 'designer', 'client_viewer')),
  constraint workspace_members_type_check check (member_type in ('agency', 'client')),
  constraint workspace_members_status_check check (status in ('active', 'invited', 'revoked')),
  constraint workspace_members_email_check check (
    email = lower(email)
    and position('@' in email) > 1
    and char_length(email) <= 320
  ),
  constraint workspace_members_name_check check (char_length(btrim(full_name)) >= 2),
  constraint workspace_members_role_type_check check ((role = 'client_viewer') = (member_type = 'client')),
  constraint workspace_members_client_scope_check check (
    (role = 'client_viewer' and client_id is not null)
    or (role <> 'client_viewer' and client_id is null)
  ),
  constraint workspace_members_active_user_check check (status <> 'active' or user_id is not null),
  constraint workspace_members_workspace_email_key unique (workspace_id, email),
  constraint workspace_members_id_workspace_key unique (id, workspace_id),
  constraint workspace_members_client_fk foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete no action
);

comment on table public.workspace_members is
  'Membership + role for auth users (and pending invites without a user_id yet). The only source of tenant access for RLS. client_id is required for client_viewer seats and null for agency seats.';

-- ----------------------------------------------------------------------------
-- projects
-- ----------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null,
  name text not null,
  summary text not null default '',
  status text not null default 'discovery',
  owner_id uuid references public.workspace_members (id) on delete set null,
  progress smallint not null default 0,
  due_date date not null,
  token_budget_usd numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_name_check check (char_length(btrim(name)) between 2 and 120),
  constraint projects_status_check check (status in ('discovery', 'in_progress', 'in_review', 'delivered')),
  constraint projects_progress_check check (progress between 0 and 100),
  constraint projects_budget_check check (token_budget_usd >= 0),
  constraint projects_id_workspace_key unique (id, workspace_id),
  constraint projects_id_client_workspace_key unique (id, client_id, workspace_id),
  constraint projects_client_fk foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete cascade
);

comment on table public.projects is
  'Client engagements owned by an agency seat. Composite foreign key keeps client_id inside the same workspace.';

-- ----------------------------------------------------------------------------
-- deliverables
-- ----------------------------------------------------------------------------
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null,
  title text not null,
  format text not null,
  status text not null default 'backlog',
  owner_id uuid references public.workspace_members (id) on delete set null,
  due_date date not null,
  token_spend_usd numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deliverables_title_check check (char_length(btrim(title)) between 2 and 140),
  constraint deliverables_format_check check (format in ('agent', 'workflow', 'document', 'dataset', 'app')),
  constraint deliverables_status_check check (status in ('backlog', 'in_progress', 'in_review', 'approved', 'delivered')),
  constraint deliverables_spend_check check (token_spend_usd >= 0),
  constraint deliverables_id_workspace_key unique (id, workspace_id),
  constraint deliverables_project_fk foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete cascade
);

comment on table public.deliverables is
  'Billable units of work inside a project (agents, workflows, documents, datasets, apps).';

-- ----------------------------------------------------------------------------
-- usage_events
-- ----------------------------------------------------------------------------
create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null,
  project_id uuid not null,
  model text not null,
  input_tokens integer not null,
  cached_input_tokens integer not null default 0,
  uncached_input_tokens integer generated always as (input_tokens - cached_input_tokens) stored,
  output_tokens integer not null default 0,
  cost_usd numeric(12, 6) not null,
  latency_ms integer not null,
  status text not null default 'success',
  occurred_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint usage_events_model_check check (char_length(btrim(model)) between 1 and 80),
  constraint usage_events_tokens_check check (
    input_tokens >= 0
    and cached_input_tokens >= 0
    and cached_input_tokens <= input_tokens
    and output_tokens >= 0
  ),
  constraint usage_events_cost_check check (cost_usd >= 0),
  constraint usage_events_latency_check check (latency_ms >= 0),
  constraint usage_events_status_check check (status in ('success', 'error', 'timeout')),
  constraint usage_events_project_client_fk foreign key (project_id, client_id, workspace_id)
    references public.projects (id, client_id, workspace_id) on delete cascade,
  constraint usage_events_client_fk foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete cascade
);

comment on table public.usage_events is
  'Append-only AI run ledger. uncached_input_tokens is derived (input_tokens - cached_input_tokens) and stored for reporting. Client seats can read only rows for their own client org.';

-- ----------------------------------------------------------------------------
-- invoices
-- ----------------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null,
  project_id uuid not null,
  number text not null,
  milestone_title text not null,
  issue_date date not null,
  due_date date not null,
  status text not null default 'draft',
  notes text not null default '',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_number_check check (number ~ '^INV-[0-9]{4}-[0-9]{3,}$'),
  constraint invoices_milestone_check check (char_length(btrim(milestone_title)) between 2 and 160),
  constraint invoices_status_check check (status in ('draft', 'sent', 'paid', 'overdue')),
  constraint invoices_dates_check check (due_date >= issue_date),
  constraint invoices_paid_check check ((status = 'paid') = (paid_at is not null)),
  constraint invoices_workspace_number_key unique (workspace_id, number),
  constraint invoices_id_workspace_key unique (id, workspace_id),
  constraint invoices_client_fk foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete no action,
  constraint invoices_project_fk foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete no action
);

comment on table public.invoices is
  'Client invoices for milestone billing. Deleting a client or project that still has invoices is blocked; invoices are removed only with their workspace.';

-- ----------------------------------------------------------------------------
-- invoice_items
-- ----------------------------------------------------------------------------
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  invoice_id uuid not null,
  description text not null,
  quantity numeric(12, 2) not null,
  unit_price_usd numeric(12, 2) not null,
  line_total_usd numeric(14, 2) generated always as (round(quantity * unit_price_usd, 2)) stored,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint invoice_items_description_check check (char_length(btrim(description)) between 1 and 240),
  constraint invoice_items_quantity_check check (quantity > 0),
  constraint invoice_items_unit_price_check check (unit_price_usd >= 0),
  constraint invoice_items_position_check check (position >= 0),
  constraint invoice_items_invoice_position_key unique (invoice_id, position),
  constraint invoice_items_invoice_fk foreign key (invoice_id, workspace_id)
    references public.invoices (id, workspace_id) on delete cascade
);

comment on table public.invoice_items is
  'Line items for an invoice. line_total_usd is a stored generated column; tax is applied by the billing layer when needed.';

-- ----------------------------------------------------------------------------
-- approvals
-- ----------------------------------------------------------------------------
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null,
  project_id uuid not null,
  artifact_title text not null,
  artifact_type text not null,
  version text not null,
  submitted_by uuid references public.workspace_members (id) on delete set null,
  submitted_at timestamptz not null default now(),
  due_date date not null,
  status text not null default 'pending',
  preview jsonb not null default '[]'::jsonb,
  decided_at timestamptz,
  decided_by uuid references public.workspace_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint approvals_title_check check (char_length(btrim(artifact_title)) between 2 and 160),
  constraint approvals_type_check check (artifact_type in ('landing-page', 'email-sequence', 'report', 'workflow', 'one-pager')),
  constraint approvals_version_check check (version ~ '^v[0-9]+([.][0-9]+)*$'),
  constraint approvals_status_check check (status in ('pending', 'approved', 'changes_requested')),
  constraint approvals_preview_check check (jsonb_typeof(preview) = 'array'),
  constraint approvals_decision_check check (
    (status = 'pending' and decided_at is null and decided_by is null)
    or (status <> 'pending' and decided_at is not null and decided_by is not null)
  ),
  constraint approvals_id_workspace_key unique (id, workspace_id),
  constraint approvals_client_fk foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete no action,
  constraint approvals_project_fk foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete no action
);

comment on table public.approvals is
  'Client review artifacts with structured preview blocks (jsonb array) and a decision state machine enforced by check constraint.';

-- ----------------------------------------------------------------------------
-- approval_comments
-- ----------------------------------------------------------------------------
create table public.approval_comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  approval_id uuid not null,
  parent_id uuid,
  author_member_id uuid references public.workspace_members (id) on delete set null,
  author_name text not null,
  author_role text not null,
  author_type text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint approval_comments_author_type_check check (author_type in ('agency', 'client')),
  constraint approval_comments_body_check check (char_length(btrim(body)) between 1 and 4000),
  constraint approval_comments_parent_not_self_check check (parent_id is null or parent_id <> id),
  constraint approval_comments_id_workspace_key unique (id, workspace_id),
  constraint approval_comments_approval_fk foreign key (approval_id, workspace_id)
    references public.approvals (id, workspace_id) on delete cascade,
  constraint approval_comments_parent_fk foreign key (parent_id, workspace_id)
    references public.approval_comments (id, workspace_id) on delete cascade
);

comment on table public.approval_comments is
  'Threaded feedback. One level of replies is enforced by the enforce_comment_thread_depth trigger; author_name/role/type are snapshots kept for display.';

-- ----------------------------------------------------------------------------
-- api_keys
-- ----------------------------------------------------------------------------
create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  label text not null,
  key_prefix text not null default 'av_live',
  last4 text not null,
  key_hash text not null,
  scopes text[] not null,
  created_by uuid references public.workspace_members (id) on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  status text not null default 'active',
  revoked_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint api_keys_label_check check (char_length(btrim(label)) between 3 and 40),
  constraint api_keys_prefix_check check (key_prefix = 'av_live'),
  constraint api_keys_last4_check check (last4 ~ '^[A-Za-z0-9]{4}$'),
  constraint api_keys_hash_check check (key_hash ~ '^[0-9a-f]{64}$'),
  constraint api_keys_scopes_check check (
    cardinality(scopes) between 1 and 5
    and scopes <@ array['read:usage', 'read:projects', 'write:approvals', 'read:invoices', 'read:audit']::text[]
  ),
  constraint api_keys_status_check check (status in ('active', 'revoked')),
  constraint api_keys_revoked_check check ((status = 'revoked') = (revoked_at is not null)),
  constraint api_keys_workspace_label_key unique (workspace_id, label),
  constraint api_keys_hash_key unique (key_hash)
);

comment on table public.api_keys is
  'Workspace API keys stored as SHA-256 hashes only (64 lowercase hex chars). The raw key is shown once at creation and never stored. Display mask = key_prefix + bullets + last4.';
comment on column public.api_keys.key_hash is
  'SHA-256 hex digest of the raw key. Hidden from the authenticated role via column privileges; only the service role may read it.';

-- ----------------------------------------------------------------------------
-- prompt_assets
-- ----------------------------------------------------------------------------
create table public.prompt_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null,
  kind text not null default 'prompt',
  version text not null,
  tags text[] not null default '{}'::text[],
  content text not null,
  estimated_tokens integer not null default 0,
  created_by uuid references public.workspace_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prompt_assets_title_check check (char_length(btrim(title)) between 2 and 140),
  constraint prompt_assets_category_check check (category in ('system', 'onboarding', 'research', 'proposal', 'email')),
  constraint prompt_assets_kind_check check (kind in ('prompt', 'asset')),
  constraint prompt_assets_version_check check (version ~ '^v[0-9]+([.][0-9]+)*$'),
  constraint prompt_assets_tags_check check (cardinality(tags) <= 12),
  constraint prompt_assets_content_check check (char_length(btrim(content)) >= 1),
  constraint prompt_assets_tokens_check check (estimated_tokens >= 0)
);

comment on table public.prompt_assets is
  'Reusable prompt and asset library shared with the workspace (and readable by client seats as part of the shared library).';

-- ----------------------------------------------------------------------------
-- audit_events
-- ----------------------------------------------------------------------------
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_member_id uuid references public.workspace_members (id) on delete set null,
  actor_name text not null,
  actor_role text not null,
  actor_type text not null,
  action text not null,
  category text not null,
  target text not null,
  summary text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_events_actor_type_check check (actor_type in ('agency', 'client', 'system')),
  constraint audit_events_action_check check (action ~ '^[a-z_]+[.][a-z_]+$'),
  constraint audit_events_category_check check (category in ('approval', 'billing', 'security', 'project', 'integration', 'settings', 'team')),
  constraint audit_events_target_check check (char_length(btrim(target)) >= 1),
  constraint audit_events_summary_check check (char_length(btrim(summary)) >= 1),
  constraint audit_events_payload_check check (jsonb_typeof(payload) = 'object')
);

comment on table public.audit_events is
  'Append-only activity ledger. Payloads must never contain raw API keys, passwords or magic-link emails. RLS allows SELECT/INSERT for agency seats only; UPDATE and DELETE are intentionally not permitted.';

-- ----------------------------------------------------------------------------
-- integrations
-- ----------------------------------------------------------------------------
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  provider text not null,
  name text not null,
  category text not null,
  description text not null default '',
  icon text not null default 'plug',
  connected boolean not null default false,
  config jsonb not null default '[]'::jsonb,
  test_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint integrations_provider_check check (provider in ('supabase', 'stripe', 'slack', 'github', 'resend')),
  constraint integrations_config_check check (jsonb_typeof(config) = 'array'),
  constraint integrations_test_payload_check check (jsonb_typeof(test_payload) = 'object'),
  constraint integrations_workspace_provider_key unique (workspace_id, provider),
  constraint integrations_id_workspace_key unique (id, workspace_id)
);

comment on table public.integrations is
  'Per-workspace integration switches and non-secret configuration summaries. Store credentials in Supabase Vault or an edge function secret store, never in config.';

-- ----------------------------------------------------------------------------
-- webhook_deliveries
-- ----------------------------------------------------------------------------
create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  integration_id uuid not null,
  event text not null,
  endpoint_label text not null,
  status_code smallint not null,
  attempt smallint not null default 1,
  duration_ms integer not null default 0,
  request_headers jsonb not null default '{}'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  response_note text not null default '',
  created_at timestamptz not null default now(),
  constraint webhook_deliveries_event_check check (char_length(btrim(event)) between 1 and 80),
  constraint webhook_deliveries_endpoint_check check (endpoint_label like '%.demo%'),
  constraint webhook_deliveries_status_check check (status_code between 100 and 599),
  constraint webhook_deliveries_attempt_check check (attempt >= 1),
  constraint webhook_deliveries_duration_check check (duration_ms >= 0),
  constraint webhook_deliveries_headers_check check (jsonb_typeof(request_headers) = 'object'),
  constraint webhook_deliveries_payload_check check (jsonb_typeof(payload) = 'object'),
  constraint webhook_deliveries_integration_fk foreign key (integration_id, workspace_id)
    references public.integrations (id, workspace_id) on delete cascade
);

comment on table public.webhook_deliveries is
  'Delivery log for integration events. Endpoint labels must use reserved .demo hosts for simulated deliveries; headers must never contain real authorization values.';

-- ============================================================================
-- 3. Indexes (workspace_id + foreign keys + common access paths)
-- ============================================================================

create index clients_workspace_idx on public.clients (workspace_id);

create index workspace_members_workspace_idx on public.workspace_members (workspace_id);
create index workspace_members_client_idx on public.workspace_members (client_id, workspace_id) where client_id is not null;
create index workspace_members_invited_by_idx on public.workspace_members (invited_by) where invited_by is not null;
create unique index workspace_members_workspace_user_idx on public.workspace_members (workspace_id, user_id) where user_id is not null;
create unique index workspace_members_single_owner_idx on public.workspace_members (workspace_id) where role = 'owner';

create index projects_workspace_idx on public.projects (workspace_id);
create index projects_client_idx on public.projects (client_id, workspace_id);
create index projects_owner_idx on public.projects (owner_id) where owner_id is not null;
create index projects_workspace_status_idx on public.projects (workspace_id, status);

create index deliverables_workspace_idx on public.deliverables (workspace_id);
create index deliverables_project_idx on public.deliverables (project_id, workspace_id);
create index deliverables_owner_idx on public.deliverables (owner_id) where owner_id is not null;

create index usage_events_workspace_time_idx on public.usage_events (workspace_id, occurred_at desc);
create index usage_events_project_idx on public.usage_events (project_id, client_id, workspace_id);
create index usage_events_client_idx on public.usage_events (client_id, workspace_id);

create index invoices_workspace_status_idx on public.invoices (workspace_id, status);
create index invoices_client_idx on public.invoices (client_id, workspace_id);
create index invoices_project_idx on public.invoices (project_id, workspace_id);

create index invoice_items_workspace_idx on public.invoice_items (workspace_id);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id, workspace_id);

create index approvals_workspace_status_idx on public.approvals (workspace_id, status);
create index approvals_client_idx on public.approvals (client_id, workspace_id);
create index approvals_project_idx on public.approvals (project_id, workspace_id);
create index approvals_submitted_by_idx on public.approvals (submitted_by) where submitted_by is not null;
create index approvals_decided_by_idx on public.approvals (decided_by) where decided_by is not null;

create index approval_comments_workspace_idx on public.approval_comments (workspace_id);
create index approval_comments_approval_idx on public.approval_comments (approval_id, created_at);
create index approval_comments_parent_idx on public.approval_comments (parent_id, workspace_id) where parent_id is not null;
create index approval_comments_author_idx on public.approval_comments (author_member_id) where author_member_id is not null;

create index api_keys_created_by_idx on public.api_keys (created_by) where created_by is not null;

create index prompt_assets_workspace_idx on public.prompt_assets (workspace_id);
create index prompt_assets_workspace_category_idx on public.prompt_assets (workspace_id, category);
create index prompt_assets_created_by_idx on public.prompt_assets (created_by) where created_by is not null;

create index audit_events_workspace_time_idx on public.audit_events (workspace_id, created_at desc);
create index audit_events_actor_idx on public.audit_events (actor_member_id) where actor_member_id is not null;
create index audit_events_workspace_category_idx on public.audit_events (workspace_id, category);

create index webhook_deliveries_workspace_time_idx on public.webhook_deliveries (workspace_id, created_at desc);
create index webhook_deliveries_integration_idx on public.webhook_deliveries (integration_id, workspace_id);

-- ============================================================================
-- 4. updated_at triggers
-- ============================================================================

create trigger workspaces_set_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger clients_set_updated_at before update on public.clients
  for each row execute function public.set_updated_at();
create trigger workspace_members_set_updated_at before update on public.workspace_members
  for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger deliverables_set_updated_at before update on public.deliverables
  for each row execute function public.set_updated_at();
create trigger invoices_set_updated_at before update on public.invoices
  for each row execute function public.set_updated_at();
create trigger approvals_set_updated_at before update on public.approvals
  for each row execute function public.set_updated_at();
create trigger approval_comments_set_updated_at before update on public.approval_comments
  for each row execute function public.set_updated_at();
create trigger api_keys_set_updated_at before update on public.api_keys
  for each row execute function public.set_updated_at();
create trigger prompt_assets_set_updated_at before update on public.prompt_assets
  for each row execute function public.set_updated_at();
create trigger integrations_set_updated_at before update on public.integrations
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. Thread-depth trigger for approval comments (one level of replies)
-- ============================================================================

create or replace function public.enforce_comment_thread_depth()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_comment public.approval_comments%rowtype;
begin
  if new.parent_id is null then
    return new;
  end if;
  if new.parent_id = new.id then
    raise exception 'A comment cannot reply to itself.' using errcode = 'check_violation';
  end if;
  select * into parent_comment
  from public.approval_comments c
  where c.id = new.parent_id
    and c.workspace_id = new.workspace_id;
  if not found then
    raise exception 'Parent comment % was not found in this workspace.', new.parent_id
      using errcode = 'foreign_key_violation';
  end if;
  if parent_comment.approval_id <> new.approval_id then
    raise exception 'Replies must belong to the same approval as their parent comment.'
      using errcode = 'check_violation';
  end if;
  if parent_comment.parent_id is not null then
    raise exception 'Feedback threads support one level of replies only.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger approval_comments_thread_depth
  before insert or update of parent_id, approval_id on public.approval_comments
  for each row execute function public.enforce_comment_thread_depth();

-- ============================================================================
-- 6. Membership helpers (SECURITY DEFINER, fixed empty search_path)
-- ============================================================================

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

comment on function public.is_workspace_member(uuid) is
  'True when auth.uid() is an active member of the target workspace (any role).';

create or replace function public.has_workspace_role(target_workspace uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role = any(allowed_roles)
  );
$$;

comment on function public.has_workspace_role(uuid, text[]) is
  'True when auth.uid() is an active member of the target workspace with one of the allowed roles.';

create or replace function public.is_current_member(target_member uuid, target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.id = target_member
      and m.workspace_id = target_workspace
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

comment on function public.is_current_member(uuid, uuid) is
  'True when the given member row belongs to auth.uid() and is active in the workspace. Used to let authors edit their own rows.';

create or replace function public.current_client_id(target_workspace uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.client_id
  from public.workspace_members m
  where m.workspace_id = target_workspace
    and m.user_id = auth.uid()
    and m.status = 'active'
    and m.role = 'client_viewer'
  limit 1;
$$;

comment on function public.current_client_id(uuid) is
  'Returns the client org id for an active client_viewer in the workspace, or NULL for agency seats and non-members.';

create or replace function public.can_access_client(target_workspace uuid, target_client uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_workspace_member(target_workspace)
    and (
      public.current_client_id(target_workspace) is null
      or public.current_client_id(target_workspace) = target_client
    );
$$;

comment on function public.can_access_client(uuid, uuid) is
  'Row scope for client-owned data: agency seats see every client in their workspace; client seats see only their own client org.';

create or replace function public.can_access_project(target_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = target_project
      and public.can_access_client(p.workspace_id, p.client_id)
  );
$$;

comment on function public.can_access_project(uuid) is
  'True when the current user may read the project (and its deliverables).';

create or replace function public.can_access_invoice(target_invoice uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.invoices i
    where i.id = target_invoice
      and public.can_access_client(i.workspace_id, i.client_id)
  );
$$;

comment on function public.can_access_invoice(uuid) is
  'True when the current user may read the invoice (and its line items).';

create or replace function public.can_access_approval(target_approval uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.approvals a
    where a.id = target_approval
      and public.can_access_client(a.workspace_id, a.client_id)
  );
$$;

comment on function public.can_access_approval(uuid) is
  'True when the current user may read the approval (and its feedback thread).';

-- ============================================================================
-- 7. Workspace bootstrap RPC
-- ============================================================================

create or replace function public.create_workspace(p_name text, p_slug text, p_full_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_workspace uuid;
begin
  if v_user is null then
    raise exception 'Authentication is required to create a workspace.'
      using errcode = 'insufficient_privilege';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 40 then
    raise exception 'Workspace name must be between 2 and 40 characters.'
      using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Full name must be at least 2 characters.'
      using errcode = 'check_violation';
  end if;
  select u.email into v_email from auth.users u where u.id = v_user;
  if v_email is null or position('@' in v_email) < 2 then
    raise exception 'The signed-in account needs a verified email address.'
      using errcode = 'check_violation';
  end if;

  insert into public.workspaces (name, slug)
  values (btrim(p_name), lower(btrim(p_slug)))
  returning id into v_workspace;

  insert into public.workspace_members (workspace_id, user_id, email, full_name, role, member_type, status, last_active_at)
  values (v_workspace, v_user, lower(v_email), btrim(p_full_name), 'owner', 'agency', 'active', now());

  return v_workspace;
end;
$$;

comment on function public.create_workspace(text, text, text) is
  'Creates a workspace and its first owner membership for auth.uid(). The only supported way to insert into public.workspaces (no INSERT policy is exposed on the table).';

-- ============================================================================
-- 8. Row Level Security: enable on every table
-- ============================================================================

alter table public.workspaces enable row level security;
alter table public.clients enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.deliverables enable row level security;
alter table public.usage_events enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.approvals enable row level security;
alter table public.approval_comments enable row level security;
alter table public.api_keys enable row level security;
alter table public.prompt_assets enable row level security;
alter table public.audit_events enable row level security;
alter table public.integrations enable row level security;
alter table public.webhook_deliveries enable row level security;

-- ----------------------------------------------------------------------------
-- workspaces
-- SELECT: any member. UPDATE: owner/admin. DELETE: owner.
-- INSERT: intentionally no policy; rows are created by public.create_workspace().
-- ----------------------------------------------------------------------------
create policy workspaces_select_members on public.workspaces
  for select to authenticated
  using (public.is_workspace_member(id));

create policy workspaces_update_admins on public.workspaces
  for update to authenticated
  using (public.has_workspace_role(id, array['owner', 'admin']))
  with check (public.has_workspace_role(id, array['owner', 'admin']));

create policy workspaces_delete_owner on public.workspaces
  for delete to authenticated
  using (public.has_workspace_role(id, array['owner']));

-- ----------------------------------------------------------------------------
-- clients
-- SELECT: members scoped by client. INSERT/UPDATE: owner/admin. DELETE: owner/admin.
-- ----------------------------------------------------------------------------
create policy clients_select_scoped on public.clients
  for select to authenticated
  using (public.can_access_client(workspace_id, id));

create policy clients_insert_admins on public.clients
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy clients_update_admins on public.clients
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy clients_delete_admins on public.clients
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- workspace_members
-- SELECT: workspace members (teammates are visible to each other).
-- INSERT/UPDATE: owner/admin. DELETE: owner, and never an owner row.
-- ----------------------------------------------------------------------------
create policy workspace_members_select_members on public.workspace_members
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- Admins manage non-owner seats and can never create or promote an owner row.
-- Only an existing owner may insert or modify a row whose role is 'owner'.
create policy workspace_members_insert_admins on public.workspace_members
  for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin'])
    and (role <> 'owner' or public.has_workspace_role(workspace_id, array['owner']))
  );

create policy workspace_members_update_admins on public.workspace_members
  for update to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin'])
    and (role <> 'owner' or public.has_workspace_role(workspace_id, array['owner']))
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin'])
    and (role <> 'owner' or public.has_workspace_role(workspace_id, array['owner']))
  );

create policy workspace_members_delete_owner on public.workspace_members
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner']) and role <> 'owner');

-- ----------------------------------------------------------------------------
-- projects
-- SELECT: scoped by client. INSERT/UPDATE: agency content seats. DELETE: owner/admin.
-- ----------------------------------------------------------------------------
create policy projects_select_scoped on public.projects
  for select to authenticated
  using (public.can_access_client(workspace_id, client_id));

create policy projects_insert_agency on public.projects
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy projects_update_agency on public.projects
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy projects_delete_admins on public.projects
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- deliverables
-- SELECT: scoped through the parent project. INSERT/UPDATE: agency seats.
-- DELETE: owner/admin.
-- ----------------------------------------------------------------------------
create policy deliverables_select_scoped on public.deliverables
  for select to authenticated
  using (public.can_access_project(project_id));

create policy deliverables_insert_agency on public.deliverables
  for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer'])
    and public.can_access_project(project_id)
  );

create policy deliverables_update_agency on public.deliverables
  for update to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer'])
    and public.can_access_project(project_id)
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer'])
    and public.can_access_project(project_id)
  );

create policy deliverables_delete_admins on public.deliverables
  for delete to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin'])
    and public.can_access_project(project_id)
  );

-- ----------------------------------------------------------------------------
-- usage_events
-- SELECT: scoped by client. INSERT: owner/admin/strategist. UPDATE/DELETE: owner/admin.
-- ----------------------------------------------------------------------------
create policy usage_events_select_scoped on public.usage_events
  for select to authenticated
  using (public.can_access_client(workspace_id, client_id));

create policy usage_events_insert_agency on public.usage_events
  for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist'])
    and public.can_access_client(workspace_id, client_id)
  );

create policy usage_events_update_admins on public.usage_events
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy usage_events_delete_admins on public.usage_events
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- invoices
-- SELECT: scoped by client. INSERT/UPDATE: owner/admin/strategist.
-- DELETE: owner/admin/strategist and drafts only.
-- ----------------------------------------------------------------------------
create policy invoices_select_scoped on public.invoices
  for select to authenticated
  using (public.can_access_client(workspace_id, client_id));

create policy invoices_insert_billing on public.invoices
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist']));

create policy invoices_update_billing on public.invoices
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist']));

create policy invoices_delete_draft_billing on public.invoices
  for delete to authenticated
  using (status = 'draft' and public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist']));

-- ----------------------------------------------------------------------------
-- invoice_items
-- SELECT: scoped through the parent invoice. INSERT/UPDATE/DELETE: billing seats
-- with access to the parent invoice.
-- ----------------------------------------------------------------------------
create policy invoice_items_select_scoped on public.invoice_items
  for select to authenticated
  using (public.can_access_invoice(invoice_id));

create policy invoice_items_insert_billing on public.invoice_items
  for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist'])
    and public.can_access_invoice(invoice_id)
  );

create policy invoice_items_update_billing on public.invoice_items
  for update to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist'])
    and public.can_access_invoice(invoice_id)
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist'])
    and public.can_access_invoice(invoice_id)
  );

create policy invoice_items_delete_billing on public.invoice_items
  for delete to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist'])
    and public.can_access_invoice(invoice_id)
  );

-- ----------------------------------------------------------------------------
-- approvals
-- SELECT: scoped by client. INSERT/UPDATE: agency content seats. DELETE: owner/admin.
-- ----------------------------------------------------------------------------
create policy approvals_select_scoped on public.approvals
  for select to authenticated
  using (public.can_access_client(workspace_id, client_id));

create policy approvals_insert_agency on public.approvals
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy approvals_update_agency on public.approvals
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy approvals_delete_admins on public.approvals
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- approval_comments
-- SELECT: anyone who can read the approval. INSERT: members who can read the
-- approval, writing as their own membership row. UPDATE/DELETE: the author or
-- owner/admin.
-- ----------------------------------------------------------------------------
create policy approval_comments_select_scoped on public.approval_comments
  for select to authenticated
  using (public.can_access_approval(approval_id));

create policy approval_comments_insert_scoped on public.approval_comments
  for insert to authenticated
  with check (
    public.can_access_approval(approval_id)
    and public.is_current_member(author_member_id, workspace_id)
  );

create policy approval_comments_update_author_or_admin on public.approval_comments
  for update to authenticated
  using (
    public.can_access_approval(approval_id)
    and (
      public.is_current_member(author_member_id, workspace_id)
      or public.has_workspace_role(workspace_id, array['owner', 'admin'])
    )
  )
  with check (
    public.can_access_approval(approval_id)
    and (
      public.is_current_member(author_member_id, workspace_id)
      or public.has_workspace_role(workspace_id, array['owner', 'admin'])
    )
  );

create policy approval_comments_delete_author_or_admin on public.approval_comments
  for delete to authenticated
  using (
    public.can_access_approval(approval_id)
    and (
      public.is_current_member(author_member_id, workspace_id)
      or public.has_workspace_role(workspace_id, array['owner', 'admin'])
    )
  );

-- ----------------------------------------------------------------------------
-- api_keys
-- All operations: owner/admin only. key_hash is additionally hidden from the
-- authenticated role through column privileges in section 10.
-- ----------------------------------------------------------------------------
create policy api_keys_select_admins on public.api_keys
  for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy api_keys_insert_admins on public.api_keys
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy api_keys_update_admins on public.api_keys
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy api_keys_delete_admins on public.api_keys
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- prompt_assets
-- SELECT: workspace members. INSERT/UPDATE: agency content seats. DELETE: owner/admin.
-- ----------------------------------------------------------------------------
create policy prompt_assets_select_members on public.prompt_assets
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy prompt_assets_insert_agency on public.prompt_assets
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy prompt_assets_update_agency on public.prompt_assets
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy prompt_assets_delete_admins on public.prompt_assets
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- audit_events
-- Append-only: SELECT and INSERT for agency seats only. No UPDATE or DELETE
-- policy exists, so RLS denies both for every authenticated user. System
-- actors (actor_member_id IS NULL) are inserted by trusted server code.
-- ----------------------------------------------------------------------------
create policy audit_events_select_agency on public.audit_events
  for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer']));

create policy audit_events_insert_agency on public.audit_events
  for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'strategist', 'designer'])
    and (actor_member_id is null or public.is_current_member(actor_member_id, workspace_id))
  );

-- ----------------------------------------------------------------------------
-- integrations
-- All operations: owner/admin only.
-- ----------------------------------------------------------------------------
create policy integrations_select_admins on public.integrations
  for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy integrations_insert_admins on public.integrations
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy integrations_update_admins on public.integrations
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy integrations_delete_admins on public.integrations
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- webhook_deliveries
-- All operations: owner/admin only.
-- ----------------------------------------------------------------------------
create policy webhook_deliveries_select_admins on public.webhook_deliveries
  for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy webhook_deliveries_insert_admins on public.webhook_deliveries
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy webhook_deliveries_update_admins on public.webhook_deliveries
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy webhook_deliveries_delete_admins on public.webhook_deliveries
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- ============================================================================
-- 9. Function privileges
-- ============================================================================

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_comment_thread_depth() from public, anon, authenticated;

revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.has_workspace_role(uuid, text[]) from public, anon;
revoke all on function public.is_current_member(uuid, uuid) from public, anon;
revoke all on function public.current_client_id(uuid) from public, anon;
revoke all on function public.can_access_client(uuid, uuid) from public, anon;
revoke all on function public.can_access_project(uuid) from public, anon;
revoke all on function public.can_access_invoice(uuid) from public, anon;
revoke all on function public.can_access_approval(uuid) from public, anon;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.has_workspace_role(uuid, text[]) to authenticated;
grant execute on function public.is_current_member(uuid, uuid) to authenticated;
grant execute on function public.current_client_id(uuid) to authenticated;
grant execute on function public.can_access_client(uuid, uuid) to authenticated;
grant execute on function public.can_access_project(uuid) to authenticated;
grant execute on function public.can_access_invoice(uuid) to authenticated;
grant execute on function public.can_access_approval(uuid) to authenticated;

revoke all on function public.create_workspace(text, text, text) from public, anon;
grant execute on function public.create_workspace(text, text, text) to authenticated;

-- ============================================================================
-- 10. Table privileges (RLS is the row boundary; grants are the API surface)
-- ============================================================================

-- Anonymous visitors get no table access at all; every query must be made by
-- an authenticated user whose memberships drive the RLS policies above.
revoke all on all tables in schema public from anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- api_keys: the hash is readable only by the service role. Authenticated users
-- may read the masked columns, insert a new hash, update lifecycle fields and
-- delete rows (RLS still restricts every operation to owner/admin).
revoke all on public.api_keys from authenticated;
grant select (id, workspace_id, label, key_prefix, last4, scopes, created_by, created_at, last_used_at, status, revoked_at, updated_at)
  on public.api_keys to authenticated;
grant insert (workspace_id, label, key_prefix, last4, key_hash, scopes, created_by, status)
  on public.api_keys to authenticated;
grant update (label, last_used_at, status, revoked_at)
  on public.api_keys to authenticated;
grant delete on public.api_keys to authenticated;

commit;
