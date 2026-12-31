import { seedApprovals } from "@/data/approvals";
import {
  PLAN_RENEWS_ON,
  PLAN_TOKEN_QUOTA,
  monthlyRevenue,
  seedInvoices,
  seedUsageEvents,
} from "@/data/billing";
import { seedPrompts } from "@/data/library";
import { seedAuditEvents, seedIntegrations, seedWebhookDeliveries } from "@/data/operations";
import {
  PERMISSION_MATRIX,
  currentUser,
  seedApiKeys,
  seedClients,
  seedMembers,
  seedProjects,
} from "@/data/projects";
import type { PlanInfo } from "@/types";

/**
 * Aggregated mock seed for the AgentVault demo workspace (Northbeam AI Studio).
 *
 * Collection sizes follow the locked SPEC §10 contract: 3 client orgs, 6 projects
 * with deliverables, 48 token-ledger usage runs, 8 invoices, 5 approval artifacts
 * (2 pending), 8 members, 3 masked API keys, 12 prompt/asset items, 24+ audit
 * events, 10 webhook deliveries and 5 integrations.
 *
 * Everything here is deterministic, fictional, client-side data. No fetch,
 * database, API key or third-party service is used anywhere in the demo.
 */
export const mockPlan: PlanInfo = {
  name: "Pro Agency",
  priceUsd: 199,
  monthlyTokenQuota: PLAN_TOKEN_QUOTA,
  renewsOn: PLAN_RENEWS_ON,
};

export const mockData = {
  workspaceId: "ws_northbeam",
  brandName: "Northbeam AI Studio",
  plan: mockPlan,
  clients: seedClients,
  currentUser,
  members: seedMembers,
  projects: seedProjects,
  usageEvents: seedUsageEvents,
  monthlyRevenue,
  invoices: seedInvoices,
  approvals: seedApprovals,
  apiKeys: seedApiKeys,
  prompts: seedPrompts,
  integrations: seedIntegrations,
  auditEvents: seedAuditEvents,
  webhookDeliveries: seedWebhookDeliveries,
  permissionMatrix: PERMISSION_MATRIX,
};

export {
  PERMISSION_MATRIX,
  currentUser,
  monthlyRevenue,
  seedApiKeys,
  seedApprovals,
  seedAuditEvents,
  seedClients,
  seedInvoices,
  seedIntegrations,
  seedMembers,
  seedProjects,
  seedPrompts,
  seedUsageEvents,
  seedWebhookDeliveries,
};
