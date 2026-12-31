import type {
  ApprovalStatus,
  ArtifactType,
  AuditCategory,
  ClientAccent,
  DeliverableFormat,
  DeliverableStatus,
  InvoiceStatus,
  MemberRole,
  ProjectStatus,
  PromptCategory,
  PromptKind,
  UsageStatus,
} from "@/types";
import type { BadgeTone } from "@/components/ui/Badge";
import type { ProgressTone } from "@/components/ui/Progress";

export const CLIENT_TONE: Record<ClientAccent, BadgeTone> = {
  cyan: "cyan",
  amber: "amber",
  emerald: "emerald",
};

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  discovery: "Discovery",
  in_progress: "In Progress",
  in_review: "In Review",
  delivered: "Delivered",
};

export const PROJECT_STATUS_TONE: Record<ProjectStatus, BadgeTone> = {
  discovery: "neutral",
  in_progress: "cyan",
  in_review: "amber",
  delivered: "emerald",
};

export const PROJECT_STATUS_ORDER: ProjectStatus[] = ["discovery", "in_progress", "in_review", "delivered"];

export const DELIVERABLE_STATUS_LABEL: Record<DeliverableStatus, string> = {
  backlog: "Backlog",
  in_progress: "In progress",
  in_review: "In review",
  approved: "Approved",
  delivered: "Delivered",
};

export const DELIVERABLE_STATUS_TONE: Record<DeliverableStatus, BadgeTone> = {
  backlog: "neutral",
  in_progress: "cyan",
  in_review: "amber",
  approved: "accent",
  delivered: "emerald",
};

export const DELIVERABLE_STATUS_PROGRESS: Record<DeliverableStatus, number> = {
  backlog: 10,
  in_progress: 45,
  in_review: 80,
  approved: 92,
  delivered: 100,
};

export const DELIVERABLE_FORMAT_LABEL: Record<DeliverableFormat, string> = {
  agent: "Agent",
  workflow: "Workflow",
  document: "Document",
  dataset: "Dataset",
  app: "App",
};

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  paid: "Paid",
  overdue: "Overdue",
};

export const INVOICE_STATUS_TONE: Record<InvoiceStatus, BadgeTone> = {
  draft: "neutral",
  sent: "cyan",
  paid: "emerald",
  overdue: "coral",
};

export const APPROVAL_STATUS_LABEL: Record<ApprovalStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  changes_requested: "Changes requested",
};

export const APPROVAL_STATUS_TONE: Record<ApprovalStatus, BadgeTone> = {
  pending: "amber",
  approved: "emerald",
  changes_requested: "coral",
};

export const ARTIFACT_TYPE_LABEL: Record<ArtifactType, string> = {
  "landing-page": "Landing page",
  "email-sequence": "Email sequence",
  report: "Report",
  workflow: "Workflow",
  "one-pager": "One-pager",
};

export const USAGE_STATUS_LABEL: Record<UsageStatus, string> = {
  success: "Success",
  error: "Error",
  timeout: "Timeout",
};

export const USAGE_STATUS_TONE: Record<UsageStatus, BadgeTone> = {
  success: "emerald",
  error: "coral",
  timeout: "amber",
};

export const MEMBER_ROLE_LABEL: Record<MemberRole, string> = {
  owner: "Owner",
  admin: "Admin",
  strategist: "Strategist",
  designer: "Designer",
  client_viewer: "Client Viewer",
};

export const MEMBER_ROLE_TONE: Record<MemberRole, BadgeTone> = {
  owner: "accent",
  admin: "cyan",
  strategist: "amber",
  designer: "emerald",
  client_viewer: "neutral",
};

export const AUDIT_CATEGORY_TONE: Record<AuditCategory, BadgeTone> = {
  approval: "cyan",
  billing: "emerald",
  security: "coral",
  project: "accent",
  integration: "amber",
  settings: "neutral",
  team: "outline",
};

export const PROMPT_CATEGORY_LABEL: Record<PromptCategory, string> = {
  system: "System Prompts",
  onboarding: "Client Onboarding",
  research: "Research",
  proposal: "Proposals",
  email: "Email",
};

export const PROMPT_KIND_TONE: Record<PromptKind, BadgeTone> = {
  prompt: "accent",
  asset: "cyan",
};

export function progressToneForPercent(value: number): ProgressTone {
  if (value >= 80) return "coral";
  if (value >= 60) return "amber";
  return "accent";
}

export function waitingLabel(iso: string, days: number): string {
  if (days <= 0) return "Waiting since today";
  if (days === 1) return "Waiting 1 day";
  return `Waiting ${days} days`;
}
