import { CURRENT_MONTH, PREVIOUS_MONTH, planInfo, referenceData } from "@/data/seed";
import { percentChange } from "@/lib/format";
import type {
  Approval,
  ApprovalComment,
  Client,
  Invoice,
  Member,
  MonthlyRevenue,
  Project,
  PromptAsset,
  PromptCategory,
  ProjectStatus,
  UsageEvent,
  UsageStatus,
  WorkspaceState,
} from "@/types";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/* -------------------------------------------------------------------------- */
/* Clients, members, projects                                                  */
/* -------------------------------------------------------------------------- */

export function getClient(clientId: string, clients: readonly Client[] = referenceData.clients): Client | undefined {
  return clients.find((client) => client.id === clientId);
}

export function getClientName(clientId: string): string {
  return getClient(clientId)?.name ?? "Unknown client";
}

export function getMember(memberId: string, members: readonly Member[]): Member | undefined {
  return members.find((member) => member.id === memberId);
}

export function getTeamStats(members: readonly Member[]) {
  return {
    total: members.length,
    agency: members.filter((member) => member.type === "agency" && member.status === "active").length,
    clientSeats: members.filter((member) => member.type === "client" && member.status === "active").length,
    invited: members.filter((member) => member.status === "invited").length,
  };
}

export function getProjectSpend(project: Project): number {
  return round2(project.deliverables.reduce((sum, deliverable) => sum + deliverable.tokenSpendUsd, 0));
}

export interface ProjectFilters {
  clientId?: string;
  status?: ProjectStatus | "all";
  query?: string;
}

export function filterProjects(projects: readonly Project[], filters: ProjectFilters): Project[] {
  const query = (filters.query ?? "").trim().toLowerCase();
  return projects.filter((project) => {
    if (filters.clientId && filters.clientId !== "all" && project.clientId !== filters.clientId) return false;
    if (filters.status && filters.status !== "all" && project.status !== filters.status) return false;
    if (query) {
      const haystack = `${project.name} ${project.summary} ${getClientName(project.clientId)}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/* -------------------------------------------------------------------------- */
/* Usage, revenue and quota                                                    */
/* -------------------------------------------------------------------------- */

export interface UsageFilters {
  clientId?: string;
  model?: string;
  status?: UsageStatus | "all";
  query?: string;
  projectNames?: Record<string, string>;
}

export function filterUsage(events: readonly UsageEvent[], filters: UsageFilters): UsageEvent[] {
  const query = (filters.query ?? "").trim().toLowerCase();
  return events.filter((event) => {
    if (filters.clientId && filters.clientId !== "all" && event.clientId !== filters.clientId) return false;
    if (filters.model && filters.model !== "all" && event.model !== filters.model) return false;
    if (filters.status && filters.status !== "all" && event.status !== filters.status) return false;
    if (query) {
      const projectName = filters.projectNames?.[event.projectId] ?? "";
      const haystack = `${event.id} ${event.projectId} ${projectName} ${event.model}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function getUsageModels(events: readonly UsageEvent[]): string[] {
  return Array.from(new Set(events.map((event) => event.model)));
}

export interface CacheStats {
  inputTokens: number;
  cachedInputTokens: number;
  uncachedInputTokens: number;
  outputTokens: number;
  totalTokens: number;
  hitRatioPct: number;
}

export function getCacheStats(events: readonly UsageEvent[]): CacheStats {
  const totals = events.reduce(
    (acc, event) => {
      acc.input += event.inputTokens;
      acc.cached += event.cachedInputTokens;
      acc.uncached += event.uncachedInputTokens;
      acc.output += event.outputTokens;
      return acc;
    },
    { input: 0, cached: 0, uncached: 0, output: 0 },
  );
  return {
    inputTokens: totals.input,
    cachedInputTokens: totals.cached,
    uncachedInputTokens: totals.uncached,
    outputTokens: totals.output,
    totalTokens: totals.input + totals.output,
    hitRatioPct: totals.input > 0 ? (totals.cached / totals.input) * 100 : 0,
  };
}

export function getMonthEvents(events: readonly UsageEvent[], month: string): UsageEvent[] {
  return events.filter((event) => event.timestamp.startsWith(month));
}

export function getMonthSpend(events: readonly UsageEvent[], month: string): number {
  return round2(getMonthEvents(events, month).reduce((sum, event) => sum + event.costUsd, 0));
}

export interface MonthlyUsagePoint {
  month: string;
  label: string;
  tokenSpendUsd: number;
  billedUsd: number;
  tokens: number;
  runs: number;
  grossMarginPct: number;
}

const MONTH_LABELS: Record<string, string> = {
  "2026-07": "Jul",
  "2026-08": "Aug",
  "2026-09": "Sep",
  "2026-10": "Oct",
  "2026-11": "Nov",
  "2026-12": "Dec",
};

export function getMonthlyUsage(
  events: readonly UsageEvent[],
  revenue: readonly MonthlyRevenue[] = referenceData.monthlyRevenue,
): MonthlyUsagePoint[] {
  return revenue.map((entry) => {
    const monthEvents = getMonthEvents(events, entry.month);
    const tokenSpendUsd = round2(monthEvents.reduce((sum, event) => sum + event.costUsd, 0));
    const tokens = monthEvents.reduce((sum, event) => sum + event.inputTokens + event.outputTokens, 0);
    return {
      month: entry.month,
      label: MONTH_LABELS[entry.month] ?? entry.month,
      tokenSpendUsd,
      billedUsd: entry.billedUsd,
      tokens,
      runs: monthEvents.length,
      grossMarginPct: entry.billedUsd > 0 ? ((entry.billedUsd - tokenSpendUsd) / entry.billedUsd) * 100 : 0,
    };
  });
}

export interface QuotaStats {
  month: string;
  usedTokens: number;
  quotaTokens: number;
  percentUsed: number;
  remainingTokens: number;
  runs: number;
  resetsOn: string;
}

export function getQuotaStats(events: readonly UsageEvent[], quotaTokens: number = planInfo.monthlyTokenQuota): QuotaStats {
  const monthEvents = getMonthEvents(events, CURRENT_MONTH);
  const usedTokens = monthEvents.reduce((sum, event) => sum + event.inputTokens + event.outputTokens, 0);
  return {
    month: CURRENT_MONTH,
    usedTokens,
    quotaTokens,
    percentUsed: quotaTokens > 0 ? (usedTokens / quotaTokens) * 100 : 0,
    remainingTokens: Math.max(0, quotaTokens - usedTokens),
    runs: monthEvents.length,
    resetsOn: planInfo.renewsOn,
  };
}

export interface ModelBreakdownRow {
  model: string;
  costUsd: number;
  runs: number;
  tokens: number;
  sharePct: number;
}

export function getModelBreakdown(events: readonly UsageEvent[]): ModelBreakdownRow[] {
  const byModel = new Map<string, { cost: number; runs: number; tokens: number }>();
  for (const event of events) {
    const current = byModel.get(event.model) ?? { cost: 0, runs: 0, tokens: 0 };
    current.cost += event.costUsd;
    current.runs += 1;
    current.tokens += event.inputTokens + event.outputTokens;
    byModel.set(event.model, current);
  }
  const totalCost = Array.from(byModel.values()).reduce((sum, entry) => sum + entry.cost, 0);
  return Array.from(byModel.entries())
    .map(([model, entry]) => ({
      model,
      costUsd: round2(entry.cost),
      runs: entry.runs,
      tokens: entry.tokens,
      sharePct: totalCost > 0 ? (entry.cost / totalCost) * 100 : 0,
    }))
    .sort((a, b) => b.costUsd - a.costUsd);
}

export interface OverviewMetrics {
  billedThisMonthUsd: number;
  billedPreviousMonthUsd: number;
  revenueDeltaPct: number;
  spendThisMonthUsd: number;
  spendPreviousMonthUsd: number;
  spendDeltaPct: number;
  marginPct: number;
  marginPreviousPct: number;
  marginDeltaPts: number;
  pendingApprovals: number;
  activeProjects: number;
  totalProjects: number;
  monthRuns: number;
  tokensThisMonth: number;
}

export function getOverviewMetrics(state: WorkspaceState, events: readonly UsageEvent[]): OverviewMetrics {
  const points = getMonthlyUsage(events);
  const current = points.find((point) => point.month === CURRENT_MONTH);
  const previous = points.find((point) => point.month === PREVIOUS_MONTH);
  const billed = current?.billedUsd ?? 0;
  const spend = current?.tokenSpendUsd ?? 0;
  const prevBilled = previous?.billedUsd ?? 0;
  const prevSpend = previous?.tokenSpendUsd ?? 0;
  const margin = billed > 0 ? ((billed - spend) / billed) * 100 : 0;
  const prevMargin = prevBilled > 0 ? ((prevBilled - prevSpend) / prevBilled) * 100 : 0;
  return {
    billedThisMonthUsd: billed,
    billedPreviousMonthUsd: prevBilled,
    revenueDeltaPct: percentChange(billed, prevBilled),
    spendThisMonthUsd: spend,
    spendPreviousMonthUsd: prevSpend,
    spendDeltaPct: percentChange(spend, prevSpend),
    marginPct: margin,
    marginPreviousPct: prevMargin,
    marginDeltaPts: margin - prevMargin,
    pendingApprovals: state.approvals.filter((approval) => approval.status === "pending").length,
    activeProjects: state.projects.filter((project) => project.status !== "delivered").length,
    totalProjects: state.projects.length,
    monthRuns: current?.runs ?? 0,
    tokensThisMonth: current?.tokens ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Invoices                                                                    */
/* -------------------------------------------------------------------------- */

export function getInvoiceTotal(invoice: Invoice): number {
  return round2(invoice.lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceUsd, 0));
}

export interface InvoiceSummary {
  outstandingUsd: number;
  outstandingCount: number;
  sentUsd: number;
  sentCount: number;
  overdueUsd: number;
  overdueCount: number;
  paidUsd: number;
  paidCount: number;
  draftUsd: number;
  draftCount: number;
  totalCount: number;
}

export function getInvoiceSummary(invoices: readonly Invoice[]): InvoiceSummary {
  const summary: InvoiceSummary = {
    outstandingUsd: 0,
    outstandingCount: 0,
    sentUsd: 0,
    sentCount: 0,
    overdueUsd: 0,
    overdueCount: 0,
    paidUsd: 0,
    paidCount: 0,
    draftUsd: 0,
    draftCount: 0,
    totalCount: invoices.length,
  };
  for (const invoice of invoices) {
    const total = getInvoiceTotal(invoice);
    if (invoice.status === "sent") {
      summary.sentUsd = round2(summary.sentUsd + total);
      summary.sentCount += 1;
    } else if (invoice.status === "overdue") {
      summary.overdueUsd = round2(summary.overdueUsd + total);
      summary.overdueCount += 1;
    } else if (invoice.status === "paid") {
      summary.paidUsd = round2(summary.paidUsd + total);
      summary.paidCount += 1;
    } else {
      summary.draftUsd = round2(summary.draftUsd + total);
      summary.draftCount += 1;
    }
  }
  summary.outstandingUsd = round2(summary.sentUsd + summary.overdueUsd);
  summary.outstandingCount = summary.sentCount + summary.overdueCount;
  return summary;
}

/* -------------------------------------------------------------------------- */
/* Approvals                                                                   */
/* -------------------------------------------------------------------------- */

export interface CommentThread {
  comment: ApprovalComment;
  replies: ApprovalComment[];
}

export function buildCommentThreads(comments: readonly ApprovalComment[]): CommentThread[] {
  const byTime = (a: ApprovalComment, b: ApprovalComment) => a.createdAt.localeCompare(b.createdAt);
  const ids = new Set(comments.map((comment) => comment.id));
  const roots = comments.filter((comment) => comment.parentId === null || !ids.has(comment.parentId)).sort(byTime);
  const assigned = new Set<string>();
  const threads = roots.map((root) => {
    assigned.add(root.id);
    const replies = comments.filter((comment) => comment.parentId === root.id).sort(byTime);
    replies.forEach((reply) => assigned.add(reply.id));
    return { comment: root, replies };
  });
  const leftovers = comments.filter((comment) => !assigned.has(comment.id)).sort(byTime);
  for (const leftover of leftovers) {
    threads.push({ comment: leftover, replies: [] });
  }
  return threads;
}

export function getApprovalCounts(approvals: readonly Approval[]): Record<Approval["status"] | "all", number> {
  return {
    all: approvals.length,
    pending: approvals.filter((approval) => approval.status === "pending").length,
    approved: approvals.filter((approval) => approval.status === "approved").length,
    changes_requested: approvals.filter((approval) => approval.status === "changes_requested").length,
  };
}

/* -------------------------------------------------------------------------- */
/* Vault                                                                       */
/* -------------------------------------------------------------------------- */

export interface PromptFilters {
  category: PromptCategory | "all";
  tags: string[];
  query: string;
}

export function getPromptTags(prompts: readonly PromptAsset[]): string[] {
  return Array.from(new Set(prompts.flatMap((prompt) => prompt.tags))).sort((a, b) => a.localeCompare(b));
}

export function filterPrompts(prompts: readonly PromptAsset[], filters: PromptFilters): PromptAsset[] {
  const query = filters.query.trim().toLowerCase();
  return prompts.filter((prompt) => {
    if (filters.category !== "all" && prompt.category !== filters.category) return false;
    if (filters.tags.length > 0 && !filters.tags.some((tag) => prompt.tags.includes(tag))) return false;
    if (query) {
      const haystack = `${prompt.title} ${prompt.description} ${prompt.content} ${prompt.tags.join(" ")}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}
