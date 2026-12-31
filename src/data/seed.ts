import { mockData } from "@/data/mock-data";
import type { Appearance, PlanInfo, WorkspaceState } from "@/types";

/**
 * Single seed entry point backed by the aggregated mock-data module. Everything
 * here is fictional demo data for Northbeam AI Studio — no database, API keys
 * or network requests are used. Collections are deep-cloned per call so reducer
 * updates never touch seeds.
 */

export const WORKSPACE_ID = mockData.workspaceId;
export const DEFAULT_BRAND_NAME = mockData.brandName;
export const CURRENT_MONTH = "2026-12";
export const PREVIOUS_MONTH = "2026-11";

export const planInfo: PlanInfo = { ...mockData.plan };

export const seedAppearance: Appearance = { theme: "light", accent: "lime" };

/** Read-only reference data used across screens. */
export const referenceData = {
  clients: mockData.clients,
  usageEvents: mockData.usageEvents,
  monthlyRevenue: mockData.monthlyRevenue,
  prompts: mockData.prompts,
  currentUser: mockData.currentUser,
  permissionMatrix: mockData.permissionMatrix,
  plan: planInfo,
  workspaceId: WORKSPACE_ID,
} as const;

export function createSeedWorkspace(): WorkspaceState {
  return structuredClone({
    version: 1 as const,
    brandName: mockData.brandName,
    projects: mockData.projects,
    approvals: mockData.approvals,
    invoices: mockData.invoices,
    members: mockData.members,
    apiKeys: mockData.apiKeys,
    integrations: mockData.integrations,
    auditEvents: mockData.auditEvents,
    webhookDeliveries: mockData.webhookDeliveries,
  });
}

export {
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
} from "@/data/mock-data";
