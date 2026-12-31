import type { Invoice, InvoiceLineItem, MonthlyRevenue, UsageEvent } from "@/types";

/**
 * Mock billing + usage data. Usage events are generated deterministically from
 * a fixed monthly blueprint (never from the runtime clock) so every chart, KPI,
 * CSV export and quota meter derives from the same numbers.
 */

export const monthlyRevenue: MonthlyRevenue[] = [
  { month: "2026-07", billedUsd: 18400 },
  { month: "2026-08", billedUsd: 21200 },
  { month: "2026-09", billedUsd: 24800 },
  { month: "2026-10", billedUsd: 23600 },
  { month: "2026-11", billedUsd: 27900 },
  { month: "2026-12", billedUsd: 31400 },
];

export const PLAN_TOKEN_QUOTA = 2_500_000;
export const PLAN_RENEWS_ON = "2027-01-01";

export interface ModelRate {
  model: string;
  inputPerMillion: number;
  cachedInputPerMillion: number;
  outputPerMillion: number;
}

/** Published-style list prices in USD per million tokens (mock snapshot). */
export const MODEL_RATES: ModelRate[] = [
  { model: "Claude Sonnet 4.5", inputPerMillion: 3, cachedInputPerMillion: 0.3, outputPerMillion: 15 },
  { model: "GPT-5.1", inputPerMillion: 5, cachedInputPerMillion: 0.5, outputPerMillion: 20 },
  { model: "Claude Opus 4.1", inputPerMillion: 15, cachedInputPerMillion: 1.5, outputPerMillion: 75 },
  { model: "Gemini 2.5 Pro", inputPerMillion: 1.25, cachedInputPerMillion: 0.31, outputPerMillion: 10 },
  { model: "GPT-5 mini", inputPerMillion: 0.6, cachedInputPerMillion: 0.06, outputPerMillion: 2.4 },
  { model: "Llama 3.3 70B", inputPerMillion: 0.4, cachedInputPerMillion: 0.04, outputPerMillion: 1.2 },
];

interface MonthBlueprint {
  month: string;
  baseInput: number;
  baseOutput: number;
  cacheRate: number;
}

const USAGE_BLUEPRINT: MonthBlueprint[] = [
  { month: "2026-07", baseInput: 85_000, baseOutput: 13_000, cacheRate: 0.34 },
  { month: "2026-08", baseInput: 95_000, baseOutput: 14_000, cacheRate: 0.38 },
  { month: "2026-09", baseInput: 108_000, baseOutput: 16_000, cacheRate: 0.41 },
  { month: "2026-10", baseInput: 104_000, baseOutput: 15_000, cacheRate: 0.44 },
  { month: "2026-11", baseInput: 128_000, baseOutput: 18_000, cacheRate: 0.48 },
  { month: "2026-12", baseInput: 195_000, baseOutput: 23_000, cacheRate: 0.52 },
];

const RUN_DAYS = [3, 6, 9, 13, 16, 20, 23, 27];
const RUN_HOURS = [9, 11, 14, 16, 10, 13, 15, 18];
const RUN_MINUTES = [5, 18, 42, 7, 26, 51, 33, 12];

const CLIENT_IDS = ["cli_kestrel", "cli_harbor", "cli_solis"] as const;
const CLIENT_PROJECTS: Record<(typeof CLIENT_IDS)[number], string[]> = {
  cli_kestrel: ["prj_kestrel_intake", "prj_kestrel_kb"],
  cli_harbor: ["prj_harbor_quote", "prj_harbor_carrier"],
  cli_solis: ["prj_solis_launch", "prj_solis_support"],
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildUsageEvents(): UsageEvent[] {
  const events: UsageEvent[] = [];
  let globalIndex = 0;

  USAGE_BLUEPRINT.forEach((blueprint, monthIndex) => {
    for (let run = 0; run < 8; run += 1) {
      const rate = MODEL_RATES[(run + monthIndex * 2) % MODEL_RATES.length] ?? MODEL_RATES[0];
      const clientId = CLIENT_IDS[(run + monthIndex) % CLIENT_IDS.length] ?? CLIENT_IDS[0];
      const projects = CLIENT_PROJECTS[clientId];
      const projectId = projects[(run + monthIndex) % projects.length] ?? projects[0] ?? "";

      const inputTokens = blueprint.baseInput + run * 3000 + (run % 3) * 1800;
      const outputTokens = blueprint.baseOutput + run * 500 + (run % 2) * 700;
      const cacheRatio = Math.min(0.9, blueprint.cacheRate + (run % 4) * 0.03);
      const cachedInputTokens = Math.round((inputTokens * cacheRatio) / 100) * 100;
      const uncachedInputTokens = inputTokens - cachedInputTokens;

      const costUsd = round2(
        (uncachedInputTokens * rate.inputPerMillion +
          cachedInputTokens * rate.cachedInputPerMillion +
          outputTokens * rate.outputPerMillion) /
          1_000_000,
      );

      const isError = globalIndex % 13 === 5;
      const isTimeout = !isError && globalIndex % 19 === 9;
      const status: UsageEvent["status"] = isError ? "error" : isTimeout ? "timeout" : "success";
      const baseLatency = isTimeout
        ? 30_000
        : isError
          ? 1900 + ((run * 431 + monthIndex * 317) % 1800)
          : 2400 + ((run * 517 + monthIndex * 733) % 6200);

      const day = RUN_DAYS[run] ?? 1;
      const hour = RUN_HOURS[run] ?? 9;
      const minute = RUN_MINUTES[run] ?? 0;
      const timestamp = `${blueprint.month}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000Z`;

      events.push({
        id: `run_${blueprint.month}_${String(run + 1).padStart(2, "0")}`,
        timestamp,
        clientId,
        projectId,
        model: rate.model,
        inputTokens,
        cachedInputTokens,
        uncachedInputTokens,
        outputTokens,
        costUsd,
        latencyMs: baseLatency,
        status,
      });
      globalIndex += 1;
    }
  });

  return events;
}

export const seedUsageEvents: UsageEvent[] = buildUsageEvents();

function line(id: string, description: string, quantity: number, unitPriceUsd: number): InvoiceLineItem {
  return { id, description, quantity, unitPriceUsd };
}

export const seedInvoices: Invoice[] = [
  {
    id: "inv_2026_016",
    number: "INV-2026-016",
    clientId: "cli_kestrel",
    projectId: "prj_kestrel_intake",
    milestoneTitle: "Discovery & solution architecture",
    issueDate: "2026-11-06",
    dueDate: "2026-11-20",
    status: "paid",
    paidAt: "2026-11-18T15:10:00.000Z",
    notes: "Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.",
    lineItems: [
      line("li_016_1", "Discovery sprint — clinical intake stakeholder interviews", 1, 2400),
      line("li_016_2", "Solution architecture blueprint & risk register", 1, 1800),
    ],
  },
  {
    id: "inv_2026_017",
    number: "INV-2026-017",
    clientId: "cli_solis",
    projectId: "prj_solis_launch",
    milestoneTitle: "Phase 1 — messaging house & launch emails",
    issueDate: "2026-11-13",
    dueDate: "2026-11-27",
    status: "paid",
    paidAt: "2026-11-25T10:40:00.000Z",
    notes: "Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.",
    lineItems: [
      line("li_017_1", "Messaging house prompt system", 1, 2600),
      line("li_017_2", "Launch email sequence — five-message flow", 1, 1400),
    ],
  },
  {
    id: "inv_2026_018",
    number: "INV-2026-018",
    clientId: "cli_kestrel",
    projectId: "prj_kestrel_kb",
    milestoneTitle: "Phase 2 — retrieval evaluation & guardrails",
    issueDate: "2026-11-28",
    dueDate: "2026-12-19",
    status: "overdue",
    notes: "Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.",
    lineItems: [
      line("li_018_1", "Retrieval evaluation set — 120 clinical policy questions", 1, 2800),
      line("li_018_2", "Guardrail prompt library & PHI redaction checks", 1, 1600),
      line("li_018_3", "Admin audit reporting templates", 1, 900),
    ],
  },
  {
    id: "inv_2026_019",
    number: "INV-2026-019",
    clientId: "cli_harbor",
    projectId: "prj_harbor_quote",
    milestoneTitle: "Milestone 1 — quote parser & workflow map",
    issueDate: "2026-12-01",
    dueDate: "2026-12-22",
    status: "overdue",
    notes: "Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.",
    lineItems: [
      line("li_019_1", "Quote request parser agent", 1, 3200),
      line("li_019_2", "CRM workflow map & field dictionary", 1, 1400),
    ],
  },
  {
    id: "inv_2026_020",
    number: "INV-2026-020",
    clientId: "cli_solis",
    projectId: "prj_solis_launch",
    milestoneTitle: "Final delivery — PDP engine & QA checklist",
    issueDate: "2026-12-18",
    dueDate: "2027-01-08",
    status: "sent",
    notes: "Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.",
    lineItems: [
      line("li_020_1", "PDP copy generator — 12 SKU templates", 1, 3400),
      line("li_020_2", "Campaign QA checklist & reviewer training", 1, 1200),
    ],
  },
  {
    id: "inv_2026_021",
    number: "INV-2026-021",
    clientId: "cli_harbor",
    projectId: "prj_harbor_carrier",
    milestoneTitle: "Discovery sprint & data schema map",
    issueDate: "2026-12-22",
    dueDate: "2027-01-12",
    status: "sent",
    notes: "Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.",
    lineItems: [
      line("li_021_1", "Discovery workshop series — finance & carrier ops", 1, 1900),
      line("li_021_2", "Data schema map for invoice ingestion", 1, 600),
    ],
  },
  {
    id: "inv_2026_022",
    number: "INV-2026-022",
    clientId: "cli_kestrel",
    projectId: "prj_kestrel_intake",
    milestoneTitle: "Milestone 2 — intake flow build",
    issueDate: "2026-12-26",
    dueDate: "2027-01-15",
    status: "draft",
    notes: "Draft — confirm scope hours with Dr. Voss before sending.",
    lineItems: [
      line("li_022_1", "Conversation flow build & red-flag routing", 1, 3200),
      line("li_022_2", "Clinician handoff summary templates", 1, 1100),
    ],
  },
  {
    id: "inv_2026_023",
    number: "INV-2026-023",
    clientId: "cli_solis",
    projectId: "prj_solis_support",
    milestoneTitle: "Final milestone — escalation classifier & import pack",
    issueDate: "2026-12-26",
    dueDate: "2027-01-20",
    status: "draft",
    notes: "Draft — pending acceptance of macro batch B.",
    lineItems: [
      line("li_023_1", "Escalation classifier configuration", 1, 2200),
      line("li_023_2", "Helpdesk import pack & admin runbook", 1, 800),
    ],
  },
];
