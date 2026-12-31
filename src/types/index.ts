export type Theme = "light" | "dark";
export type Accent = "lime" | "cyan" | "amber";
export type ClientAccent = "cyan" | "amber" | "emerald";

export interface Client {
  id: string;
  name: string;
  initials: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  accent: ClientAccent;
}

export type ProjectStatus = "discovery" | "in_progress" | "in_review" | "delivered";
export type DeliverableStatus = "backlog" | "in_progress" | "in_review" | "approved" | "delivered";
export type DeliverableFormat = "agent" | "workflow" | "document" | "dataset" | "app";

export interface Deliverable {
  id: string;
  title: string;
  format: DeliverableFormat;
  status: DeliverableStatus;
  ownerId: string;
  dueDate: string;
  tokenSpendUsd: number;
}

export interface Project {
  id: string;
  clientId: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  ownerId: string;
  progress: number;
  dueDate: string;
  createdAt: string;
  tokenBudgetUsd: number;
  deliverables: Deliverable[];
}

export type UsageStatus = "success" | "error" | "timeout";

export interface UsageEvent {
  id: string;
  timestamp: string;
  clientId: string;
  projectId: string;
  model: string;
  inputTokens: number;
  cachedInputTokens: number;
  uncachedInputTokens: number;
  outputTokens: number;
  costUsd: number;
  latencyMs: number;
  status: UsageStatus;
}

export interface MonthlyRevenue {
  month: string;
  billedUsd: number;
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceUsd: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  projectId: string;
  milestoneTitle: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  notes: string;
  paidAt?: string;
}

export type ApprovalStatus = "pending" | "approved" | "changes_requested";
export type ArtifactType = "landing-page" | "email-sequence" | "report" | "workflow" | "one-pager";

export interface ArtifactStat {
  label: string;
  value: string;
}

export interface ArtifactPreview {
  eyebrow: string;
  headline: string;
  paragraphs: string[];
  bullets?: string[];
  stats?: ArtifactStat[];
  callout?: string;
  cta?: string;
}

export type CommentAuthorType = "agency" | "client";

export interface ApprovalComment {
  id: string;
  parentId: string | null;
  authorName: string;
  authorRole: string;
  authorType: CommentAuthorType;
  createdAt: string;
  body: string;
}

export interface Approval {
  id: string;
  artifactTitle: string;
  artifactType: ArtifactType;
  clientId: string;
  projectId: string;
  version: string;
  submittedBy: string;
  submittedAt: string;
  dueDate: string;
  status: ApprovalStatus;
  preview: ArtifactPreview;
  comments: ApprovalComment[];
  decidedAt?: string;
  decidedBy?: string;
}

export type MemberRole = "owner" | "admin" | "strategist" | "designer" | "client_viewer";
export type MemberStatus = "active" | "invited";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  type: "agency" | "client";
  clientId?: string;
  status: MemberStatus;
  lastActive: string | null;
}

export interface CurrentUser {
  id: string;
  name: string;
  role: string;
  email: string;
}

export type ApiScope = "read:usage" | "read:projects" | "write:approvals" | "read:invoices" | "read:audit";

export interface ApiKey {
  id: string;
  label: string;
  scopes: ApiScope[];
  prefix: string;
  last4: string;
  masked: string;
  createdAt: string;
  lastUsedAt: string | null;
  status: "active" | "revoked";
  revokedAt?: string;
}

export type PromptCategory = "system" | "onboarding" | "research" | "proposal" | "email";
export type PromptKind = "prompt" | "asset";

export interface PromptAsset {
  id: string;
  title: string;
  description: string;
  category: PromptCategory;
  kind: PromptKind;
  version: string;
  tags: string[];
  updatedAt: string;
  estimatedTokens: number;
  content: string;
}

export type AuditCategory = "approval" | "billing" | "security" | "project" | "integration" | "settings" | "team";
export type ActorType = "agency" | "client" | "system";

export interface AuditActor {
  name: string;
  role: string;
  type: ActorType;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: AuditActor;
  action: string;
  category: AuditCategory;
  target: string;
  summary: string;
  payload: Record<string, unknown>;
}

export type IntegrationId = "supabase" | "stripe" | "slack" | "github" | "resend";

export interface Integration {
  id: IntegrationId;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  config: { label: string; value: string }[];
  testPayload: Record<string, unknown>;
  eventName: string;
  endpointLabel: string;
}

export interface WebhookDelivery {
  id: string;
  timestamp: string;
  event: string;
  integrationId: IntegrationId;
  endpointLabel: string;
  statusCode: number;
  attempt: number;
  durationMs: number;
  payload: Record<string, unknown>;
  responseNote: string;
}

export interface PlanInfo {
  name: string;
  priceUsd: number;
  monthlyTokenQuota: number;
  renewsOn: string;
}

export interface Appearance {
  theme: Theme;
  accent: Accent;
}

export interface WorkspaceState {
  version: 1;
  brandName: string;
  projects: Project[];
  approvals: Approval[];
  invoices: Invoice[];
  members: Member[];
  apiKeys: ApiKey[];
  integrations: Integration[];
  auditEvents: AuditEvent[];
  webhookDeliveries: WebhookDelivery[];
}

export interface InvoiceLineInput {
  description: string;
  quantity: number;
  unitPriceUsd: number;
}

export interface CreateProjectInput {
  clientId: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  ownerId: string;
  dueDate: string;
  tokenBudgetUsd: number;
}

export interface CreateInvoiceInput {
  clientId: string;
  projectId: string;
  milestoneTitle: string;
  issueDate: string;
  dueDate: string;
  notes: string;
  lineItems: InvoiceLineInput[];
}

export interface InviteMemberInput {
  name: string;
  email: string;
  role: Exclude<MemberRole, "owner">;
  clientId?: string;
}

export interface PermissionRow {
  permission: string;
  roles: Record<MemberRole, boolean>;
}
