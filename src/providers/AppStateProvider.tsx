"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { seedClients } from "@/data/projects";
import { createSeedWorkspace, seedAppearance } from "@/data/seed";
import { createId, generateDemoKey, lastFour, maskDemoKey } from "@/lib/ids";
import {
  clearPersistedState,
  readAppearance,
  readWorkspace,
  writeAppearance,
  writeWorkspace,
} from "@/lib/safe-storage";
import type {
  Accent,
  ApiKey,
  ApiScope,
  ApprovalComment,
  AuditActor,
  AuditCategory,
  AuditEvent,
  CreateInvoiceInput,
  CreateProjectInput,
  Deliverable,
  DeliverableStatus,
  IntegrationId,
  InviteMemberInput,
  Invoice,
  MemberRole,
  Project,
  ProjectStatus,
  Theme,
  WorkspaceState,
} from "@/types";
import { useToast, type ToastInput } from "@/providers/ToastProvider";

const OWNER_ACTOR: AuditActor = { name: "Maya Okafor", role: "Owner", type: "agency" };

const ROLE_LABELS: Record<MemberRole, string> = {
  owner: "Owner",
  admin: "Admin",
  strategist: "Strategist",
  designer: "Designer",
  client_viewer: "Client Viewer",
};

const ACCENT_LABELS: Record<Accent, string> = {
  lime: "Acid Lime",
  cyan: "Electric Cyan",
  amber: "Amber",
};

const DELIVERABLE_STATUS_LABELS: Record<DeliverableStatus, string> = {
  backlog: "Backlog",
  in_progress: "In progress",
  in_review: "In review",
  approved: "Approved",
  delivered: "Delivered",
};

interface AuditSeed {
  actor?: AuditActor;
  action: string;
  category: AuditCategory;
  target: string;
  summary: string;
  payload: Record<string, unknown>;
}

function makeAuditEvent(seed: AuditSeed): AuditEvent {
  return {
    id: createId("evt"),
    timestamp: new Date().toISOString(),
    actor: seed.actor ?? OWNER_ACTOR,
    action: seed.action,
    category: seed.category,
    target: seed.target,
    summary: seed.summary,
    payload: seed.payload,
  };
}

function withAudit(state: WorkspaceState, event: AuditEvent): WorkspaceState {
  return { ...state, auditEvents: [event, ...state.auditEvents] };
}

function nextInvoiceNumber(invoices: readonly Invoice[]): string {
  const max = invoices.reduce((highest, invoice) => {
    const parsed = Number.parseInt(invoice.number.split("-").pop() ?? "0", 10);
    return Number.isFinite(parsed) && parsed > highest ? parsed : highest;
  }, 0);
  return `INV-2026-${String(max + 1).padStart(3, "0")}`;
}

function clientName(clientId: string): string {
  return seedClients.find((client) => client.id === clientId)?.name ?? "client";
}

export interface CreateApiKeyResult {
  key: ApiKey;
  rawKey: string;
}

export interface AppStateContextValue {
  hydrated: boolean;
  state: WorkspaceState;
  theme: Theme;
  accent: Accent;
  setTheme: (theme: Theme) => void;
  saveBranding: (input: { brandName: string; accent: Accent }) => void;
  createProject: (input: CreateProjectInput) => Project;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  updateDeliverable: (
    projectId: string,
    deliverableId: string,
    patch: Partial<Pick<Deliverable, "status" | "ownerId">>,
  ) => void;
  approveArtifact: (approvalId: string) => void;
  requestChanges: (approvalId: string, note: string) => void;
  addComment: (approvalId: string, body: string) => void;
  replyToComment: (approvalId: string, parentId: string, body: string) => void;
  createInvoice: (input: CreateInvoiceInput) => Invoice;
  sendInvoice: (invoiceId: string) => void;
  markInvoicePaid: (invoiceId: string) => void;
  deleteDraftInvoice: (invoiceId: string) => void;
  inviteMember: (input: InviteMemberInput) => void;
  revokeInvite: (memberId: string) => void;
  createApiKey: (input: { label: string; scopes: ApiScope[] }) => CreateApiKeyResult;
  revokeApiKey: (keyId: string) => void;
  setIntegrationConnected: (integrationId: IntegrationId, connected: boolean) => void;
  sendIntegrationTest: (integrationId: IntegrationId) => void;
  resetWorkspace: () => void;
  toast: (input: ToastInput) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [state, setState] = useState<WorkspaceState>(() => createSeedWorkspace());
  const [theme, setThemeState] = useState<Theme>(seedAppearance.theme);
  const [accent, setAccentState] = useState<Accent>(seedAppearance.accent);
  const [hydrated, setHydrated] = useState(false);

  /* Hydrate once from localStorage after mount; the first client render matches SSR seed HTML. */
  /* eslint-disable react-hooks/set-state-in-effect -- one-time post-mount storage hydration */
  useEffect(() => {
    const storedWorkspace = readWorkspace();
    if (storedWorkspace) setState(storedWorkspace);
    const storedAppearance = readAppearance();
    if (storedAppearance) {
      setThemeState(storedAppearance.theme);
      setAccentState(storedAppearance.accent);
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
  }, [theme, accent]);

  useEffect(() => {
    if (!hydrated) return;
    writeWorkspace(state);
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeAppearance({ theme, accent });
  }, [theme, accent, hydrated]);

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
  }, []);

  const saveBranding = useCallback((input: { brandName: string; accent: Accent }) => {
    const brandName = input.brandName.trim();
    if (brandName.length < 2) return;
    setAccentState(input.accent);
    setState((prev) => {
      if (prev.brandName === brandName && accent === input.accent) return prev;
      const event = makeAuditEvent({
        action: "settings.branding_updated",
        category: "settings",
        target: "workspace_settings",
        summary: `Updated workspace branding to “${brandName}” with ${ACCENT_LABELS[input.accent]} accent`,
        payload: {
          brandName,
          accent: input.accent,
          previousBrandName: prev.brandName,
          previousAccent: accent,
        },
      });
      return withAudit({ ...prev, brandName }, event);
    });
  }, [accent]);

  const createProject = useCallback((input: CreateProjectInput): Project => {
    const createdAt = new Date().toISOString();
    const initialProgress =
      input.status === "delivered" ? 100 : input.status === "in_review" ? 80 : input.status === "in_progress" ? 35 : 10;
    const project: Project = {
      id: createId("prj"),
      clientId: input.clientId,
      name: input.name.trim(),
      summary: input.summary.trim(),
      status: input.status,
      ownerId: input.ownerId,
      progress: initialProgress,
      dueDate: input.dueDate,
      createdAt: createdAt.slice(0, 10),
      tokenBudgetUsd: input.tokenBudgetUsd,
      deliverables: [],
    };
    setState((prev) => {
      const event = makeAuditEvent({
        action: "project.created",
        category: "project",
        target: project.id,
        summary: `Created project ${project.name} for ${clientName(input.clientId)}`,
        payload: {
          projectId: project.id,
          clientId: input.clientId,
          name: project.name,
          status: project.status,
          ownerId: input.ownerId,
          dueDate: input.dueDate,
          tokenBudgetUsd: input.tokenBudgetUsd,
        },
      });
      return withAudit({ ...prev, projects: [project, ...prev.projects] }, event);
    });
    return project;
  }, []);

  const updateProjectStatus = useCallback((projectId: string, status: ProjectStatus) => {
    setState((prev) => {
      const project = prev.projects.find((entry) => entry.id === projectId);
      if (!project || project.status === status) return prev;
      const projects = prev.projects.map((entry) =>
        entry.id === projectId
          ? { ...entry, status, progress: status === "delivered" ? 100 : entry.progress }
          : entry,
      );
      const event = makeAuditEvent({
        action: "project.status_changed",
        category: "project",
        target: projectId,
        summary: `Moved ${project.name} to ${status === "in_progress" ? "In progress" : status === "in_review" ? "In review" : status === "discovery" ? "Discovery" : "Delivered"}`,
        payload: { projectId, clientId: project.clientId, from: project.status, to: status },
      });
      return withAudit({ ...prev, projects }, event);
    });
  }, []);

  const updateDeliverable = useCallback(
    (projectId: string, deliverableId: string, patch: Partial<Pick<Deliverable, "status" | "ownerId">>) => {
      setState((prev) => {
        const project = prev.projects.find((entry) => entry.id === projectId);
        const deliverable = project?.deliverables.find((entry) => entry.id === deliverableId);
        if (!project || !deliverable) return prev;
        const nextStatus = patch.status ?? deliverable.status;
        const nextOwner = patch.ownerId ?? deliverable.ownerId;
        if (nextStatus === deliverable.status && nextOwner === deliverable.ownerId) return prev;

        const projects = prev.projects.map((entry) => {
          if (entry.id !== projectId) return entry;
          return {
            ...entry,
            deliverables: entry.deliverables.map((item) =>
              item.id === deliverableId ? { ...item, status: nextStatus, ownerId: nextOwner } : item,
            ),
          };
        });
        const changes: Record<string, unknown> = {};
        if (nextStatus !== deliverable.status) {
          changes.status = { from: deliverable.status, to: nextStatus };
        }
        if (nextOwner !== deliverable.ownerId) {
          changes.ownerId = { from: deliverable.ownerId, to: nextOwner };
        }
        const statusCopy =
          nextStatus !== deliverable.status
            ? ` to ${DELIVERABLE_STATUS_LABELS[nextStatus]}`
            : " owner";
        const event = makeAuditEvent({
          action: "deliverable.updated",
          category: "project",
          target: deliverableId,
          summary: `Updated ${deliverable.title}${statusCopy}`,
          payload: {
            projectId,
            clientId: project.clientId,
            deliverableId,
            changes,
          },
        });
        return withAudit({ ...prev, projects }, event);
      });
    },
    [],
  );

  const approveArtifact = useCallback((approvalId: string) => {
    setState((prev) => {
      const approval = prev.approvals.find((entry) => entry.id === approvalId);
      if (!approval || approval.status === "approved") return prev;
      const now = new Date().toISOString();
      const approvals = prev.approvals.map((entry) =>
        entry.id === approvalId
          ? { ...entry, status: "approved" as const, decidedAt: now, decidedBy: OWNER_ACTOR.name }
          : entry,
      );
      const event = makeAuditEvent({
        action: "approval.approved",
        category: "approval",
        target: approvalId,
        summary: `Approved ${approval.artifactTitle} ${approval.version}`,
        payload: {
          approvalId,
          clientId: approval.clientId,
          projectId: approval.projectId,
          version: approval.version,
          previousStatus: approval.status,
        },
      });
      return withAudit({ ...prev, approvals }, event);
    });
  }, []);

  const requestChanges = useCallback((approvalId: string, note: string) => {
    const body = note.trim();
    if (!body) return;
    setState((prev) => {
      const approval = prev.approvals.find((entry) => entry.id === approvalId);
      if (!approval || approval.status === "approved") return prev;
      const now = new Date().toISOString();
      const comment: ApprovalComment = {
        id: createId("cmt"),
        parentId: null,
        authorName: OWNER_ACTOR.name,
        authorRole: "Owner, Northbeam",
        authorType: "agency",
        createdAt: now,
        body,
      };
      const approvals = prev.approvals.map((entry) =>
        entry.id === approvalId
          ? {
              ...entry,
              status: "changes_requested" as const,
              decidedAt: now,
              decidedBy: OWNER_ACTOR.name,
              comments: [...entry.comments, comment],
            }
          : entry,
      );
      const event = makeAuditEvent({
        action: "approval.changes_requested",
        category: "approval",
        target: approvalId,
        summary: `Requested changes on ${approval.artifactTitle} ${approval.version}`,
        payload: {
          approvalId,
          clientId: approval.clientId,
          projectId: approval.projectId,
          version: approval.version,
          commentId: comment.id,
          note: body,
        },
      });
      return withAudit({ ...prev, approvals }, event);
    });
  }, []);

  const addComment = useCallback((approvalId: string, body: string) => {
    const text = body.trim();
    if (!text) return;
    setState((prev) => {
      const approval = prev.approvals.find((entry) => entry.id === approvalId);
      if (!approval) return prev;
      const now = new Date().toISOString();
      const comment: ApprovalComment = {
        id: createId("cmt"),
        parentId: null,
        authorName: OWNER_ACTOR.name,
        authorRole: "Owner, Northbeam",
        authorType: "agency",
        createdAt: now,
        body: text,
      };
      const approvals = prev.approvals.map((entry) =>
        entry.id === approvalId ? { ...entry, comments: [...entry.comments, comment] } : entry,
      );
      const event = makeAuditEvent({
        action: "approval.comment_added",
        category: "approval",
        target: approvalId,
        summary: `Commented on ${approval.artifactTitle} ${approval.version}`,
        payload: { approvalId, clientId: approval.clientId, commentId: comment.id, parentId: null },
      });
      return withAudit({ ...prev, approvals }, event);
    });
  }, []);

  const replyToComment = useCallback((approvalId: string, parentId: string, body: string) => {
    const text = body.trim();
    if (!text) return;
    setState((prev) => {
      const approval = prev.approvals.find((entry) => entry.id === approvalId);
      if (!approval) return prev;
      const parent = approval.comments.find((comment) => comment.id === parentId);
      if (!parent) return prev;
      const rootId = parent.parentId ?? parent.id;
      const now = new Date().toISOString();
      const comment: ApprovalComment = {
        id: createId("cmt"),
        parentId: rootId,
        authorName: OWNER_ACTOR.name,
        authorRole: "Owner, Northbeam",
        authorType: "agency",
        createdAt: now,
        body: text,
      };
      const approvals = prev.approvals.map((entry) =>
        entry.id === approvalId ? { ...entry, comments: [...entry.comments, comment] } : entry,
      );
      const event = makeAuditEvent({
        action: "approval.comment_added",
        category: "approval",
        target: approvalId,
        summary: `Replied to ${parent.authorName} on ${approval.artifactTitle} ${approval.version}`,
        payload: { approvalId, clientId: approval.clientId, commentId: comment.id, parentId: rootId },
      });
      return withAudit({ ...prev, approvals }, event);
    });
  }, []);

  const createInvoice = useCallback(
    (input: CreateInvoiceInput): Invoice => {
      const now = new Date().toISOString();
      const number = nextInvoiceNumber(state.invoices);
      const invoice: Invoice = {
        id: createId("inv"),
        number,
        clientId: input.clientId,
        projectId: input.projectId,
        milestoneTitle: input.milestoneTitle.trim(),
        issueDate: input.issueDate,
        dueDate: input.dueDate,
        status: "draft",
        notes: input.notes.trim(),
        lineItems: input.lineItems.map((item) => ({
          id: createId("li"),
          description: item.description.trim(),
          quantity: item.quantity,
          unitPriceUsd: item.unitPriceUsd,
        })),
      };
      const amountUsd = invoice.lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceUsd, 0);
      setState((prev) => {
        const event = makeAuditEvent({
          action: "invoice.created",
          category: "billing",
          target: invoice.id,
          summary: `Drafted invoice ${number} for ${clientName(input.clientId)}`,
          payload: {
            invoiceId: invoice.id,
            number,
            clientId: input.clientId,
            projectId: input.projectId,
            amountUsd,
            status: "draft",
            createdAt: now,
          },
        });
        return withAudit({ ...prev, invoices: [invoice, ...prev.invoices] }, event);
      });
      return invoice;
    },
    [state.invoices],
  );

  const sendInvoice = useCallback((invoiceId: string) => {
    setState((prev) => {
      const invoice = prev.invoices.find((entry) => entry.id === invoiceId);
      if (!invoice || invoice.status !== "draft") return prev;
      const invoices = prev.invoices.map((entry) =>
        entry.id === invoiceId ? { ...entry, status: "sent" as const } : entry,
      );
      const event = makeAuditEvent({
        action: "invoice.sent",
        category: "billing",
        target: invoiceId,
        summary: `Sent invoice ${invoice.number} to ${clientName(invoice.clientId)}`,
        payload: {
          invoiceId,
          number: invoice.number,
          clientId: invoice.clientId,
          amountUsd: invoice.lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceUsd, 0),
          from: "draft",
          to: "sent",
        },
      });
      return withAudit({ ...prev, invoices }, event);
    });
  }, []);

  const markInvoicePaid = useCallback((invoiceId: string) => {
    setState((prev) => {
      const invoice = prev.invoices.find((entry) => entry.id === invoiceId);
      if (!invoice || (invoice.status !== "sent" && invoice.status !== "overdue")) return prev;
      const now = new Date().toISOString();
      const invoices = prev.invoices.map((entry) =>
        entry.id === invoiceId ? { ...entry, status: "paid" as const, paidAt: now } : entry,
      );
      const event = makeAuditEvent({
        action: "invoice.paid",
        category: "billing",
        target: invoiceId,
        summary: `Recorded payment for invoice ${invoice.number}`,
        payload: {
          invoiceId,
          number: invoice.number,
          clientId: invoice.clientId,
          amountUsd: invoice.lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceUsd, 0),
          from: invoice.status,
          to: "paid",
        },
      });
      return withAudit({ ...prev, invoices }, event);
    });
  }, []);

  const deleteDraftInvoice = useCallback((invoiceId: string) => {
    setState((prev) => {
      const invoice = prev.invoices.find((entry) => entry.id === invoiceId);
      if (!invoice || invoice.status !== "draft") return prev;
      const event = makeAuditEvent({
        action: "invoice.draft_deleted",
        category: "billing",
        target: invoiceId,
        summary: `Deleted draft invoice ${invoice.number}`,
        payload: { invoiceId, number: invoice.number, clientId: invoice.clientId },
      });
      return withAudit({ ...prev, invoices: prev.invoices.filter((entry) => entry.id !== invoiceId) }, event);
    });
  }, []);

  const inviteMember = useCallback((input: InviteMemberInput) => {
    const email = input.email.trim().toLowerCase();
    const name = input.name.trim();
    setState((prev) => {
      if (prev.members.some((member) => member.email.toLowerCase() === email)) return prev;
      const role = input.role;
      const isClient = role === "client_viewer";
      const member = {
        id: createId("mem"),
        name,
        email,
        role,
        type: isClient ? ("client" as const) : ("agency" as const),
        ...(isClient ? { clientId: input.clientId } : {}),
        status: "invited" as const,
        lastActive: null,
      };
      const event = makeAuditEvent({
        action: "member.invited",
        category: "team",
        target: member.id,
        summary: `Invited ${name} as ${ROLE_LABELS[role]}`,
        payload: {
          memberId: member.id,
          email,
          role,
          type: member.type,
          clientId: member.clientId ?? null,
          simulated: true,
        },
      });
      return withAudit({ ...prev, members: [...prev.members, member] }, event);
    });
  }, []);

  const revokeInvite = useCallback((memberId: string) => {
    setState((prev) => {
      const member = prev.members.find((entry) => entry.id === memberId);
      if (!member || member.status !== "invited") return prev;
      const event = makeAuditEvent({
        action: "member.invite_revoked",
        category: "team",
        target: memberId,
        summary: `Revoked invite for ${member.name}`,
        payload: { memberId, email: member.email, simulated: true },
      });
      return withAudit(
        { ...prev, members: prev.members.filter((entry) => entry.id !== memberId) },
        event,
      );
    });
  }, []);

  const createApiKey = useCallback(
    (input: { label: string; scopes: ApiScope[] }): CreateApiKeyResult => {
      const rawKey = generateDemoKey();
      const last4 = lastFour(rawKey);
      const key: ApiKey = {
        id: createId("key"),
        label: input.label.trim(),
        scopes: input.scopes,
        prefix: "av_live",
        last4,
        masked: maskDemoKey(rawKey),
        createdAt: new Date().toISOString(),
        lastUsedAt: null,
        status: "active",
      };
      setState((prev) => {
        const event = makeAuditEvent({
          action: "key.created",
          category: "security",
          target: key.id,
          summary: `Created scoped API key “${key.label}”`,
          payload: { keyId: key.id, label: key.label, scopes: key.scopes, last4: key.last4 },
        });
        return withAudit({ ...prev, apiKeys: [key, ...prev.apiKeys] }, event);
      });
      return { key, rawKey };
    },
    [],
  );

  const revokeApiKey = useCallback((keyId: string) => {
    setState((prev) => {
      const key = prev.apiKeys.find((entry) => entry.id === keyId);
      if (!key || key.status !== "active") return prev;
      const now = new Date().toISOString();
      const apiKeys = prev.apiKeys.map((entry) =>
        entry.id === keyId ? { ...entry, status: "revoked" as const, revokedAt: now } : entry,
      );
      const event = makeAuditEvent({
        action: "key.revoked",
        category: "security",
        target: keyId,
        summary: `Revoked API key “${key.label}”`,
        payload: { keyId, label: key.label, last4: key.last4 },
      });
      return withAudit({ ...prev, apiKeys }, event);
    });
  }, []);

  const setIntegrationConnected = useCallback((integrationId: IntegrationId, connected: boolean) => {
    setState((prev) => {
      const integration = prev.integrations.find((entry) => entry.id === integrationId);
      if (!integration || integration.connected === connected) return prev;
      const integrations = prev.integrations.map((entry) =>
        entry.id === integrationId ? { ...entry, connected } : entry,
      );
      const event = makeAuditEvent({
        action: connected ? "integration.enabled" : "integration.disabled",
        category: "integration",
        target: integrationId,
        summary: `${connected ? "Enabled" : "Disabled"} ${integration.name} integration`,
        payload: { integrationId, connected, simulated: true },
      });
      return withAudit({ ...prev, integrations }, event);
    });
  }, []);

  const sendIntegrationTest = useCallback((integrationId: IntegrationId) => {
    setState((prev) => {
      const integration = prev.integrations.find((entry) => entry.id === integrationId);
      if (!integration || !integration.connected) return prev;
      const now = new Date().toISOString();
      const deliveryId = createId("whd");
      const delivery = {
        id: deliveryId,
        timestamp: now,
        event: "integration.test",
        integrationId,
        endpointLabel: integration.endpointLabel,
        statusCode: 200,
        attempt: 1,
        durationMs: 120 + (prev.webhookDeliveries.length % 5) * 17,
        payload: { ...integration.testPayload, simulated: true },
        responseNote: "200 OK — simulated delivery recorded",
      };
      const event = makeAuditEvent({
        action: "integration.test_sent",
        category: "integration",
        target: integrationId,
        summary: `Sent a simulated test payload to ${integration.name}`,
        payload: {
          integrationId,
          event: "integration.test",
          deliveryId,
          statusCode: 200,
          simulated: true,
        },
      });
      return withAudit(
        { ...prev, webhookDeliveries: [delivery, ...prev.webhookDeliveries] },
        event,
      );
    });
  }, []);

  const resetWorkspace = useCallback(() => {
    clearPersistedState();
    const fresh = createSeedWorkspace();
    const resetEvent = makeAuditEvent({
      action: "settings.workspace_reset",
      category: "settings",
      target: "ws_northbeam",
      summary: "Reset demo workspace to seed data",
      payload: { restoredSeed: true, clearedKeys: ["agentvault:v1:appearance", "agentvault:v1:workspace"] },
    });
    setState({ ...fresh, auditEvents: [resetEvent, ...fresh.auditEvents] });
    setThemeState("light");
    setAccentState("lime");
    toast({
      title: "Workspace reset to seed data",
      description: "Projects, approvals, invoices, keys, integrations, branding and theme are back to defaults.",
      tone: "success",
    });
  }, [toast]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      hydrated,
      state,
      theme,
      accent,
      setTheme,
      saveBranding,
      createProject,
      updateProjectStatus,
      updateDeliverable,
      approveArtifact,
      requestChanges,
      addComment,
      replyToComment,
      createInvoice,
      sendInvoice,
      markInvoicePaid,
      deleteDraftInvoice,
      inviteMember,
      revokeInvite,
      createApiKey,
      revokeApiKey,
      setIntegrationConnected,
      sendIntegrationTest,
      resetWorkspace,
      toast,
    }),
    [
      hydrated,
      state,
      theme,
      accent,
      setTheme,
      saveBranding,
      createProject,
      updateProjectStatus,
      updateDeliverable,
      approveArtifact,
      requestChanges,
      addComment,
      replyToComment,
      createInvoice,
      sendInvoice,
      markInvoicePaid,
      deleteDraftInvoice,
      inviteMember,
      revokeInvite,
      createApiKey,
      revokeApiKey,
      setIntegrationConnected,
      sendIntegrationTest,
      resetWorkspace,
      toast,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return context;
}
