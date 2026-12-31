import type { AuditActor, AuditCategory, AuditEvent, Integration, WebhookDelivery } from "@/types";

/**
 * Mock integrations, audit trail and webhook deliveries. No third-party API is
 * contacted anywhere: toggles, payloads and "deliveries" exist only in browser
 * state to demonstrate the product surface.
 */

export const seedIntegrations: Integration[] = [
  {
    id: "supabase",
    name: "Supabase",
    category: "Database & Auth",
    description:
      "Sync workspace snapshots, client records and audit events into your own Postgres project with row-level security.",
    connected: true,
    config: [
      { label: "Project ref", value: "nbkvault-prod" },
      { label: "Region", value: "us-east-1" },
      { label: "Sync mode", value: "Nightly + on approval" },
    ],
    eventName: "workspace.sync",
    endpointLabel: "https://hooks.agentvault.demo/supabase/workspace-sync",
    testPayload: {
      type: "workspace.sync",
      table: "audit_events",
      workspace_id: "ws_northbeam",
      record: {
        id: "evt_demo_001",
        action: "approval.approved",
        target: "apr_solis_hero",
        created_at: "2026-12-26T17:00:00.000Z",
      },
    },
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Payments",
    description:
      "Turn approved milestones into invoices and reflect payment status back on the client portal.",
    connected: true,
    config: [
      { label: "Account", value: "acct_northbeam_demo" },
      { label: "Mode", value: "Test — no live charges" },
      { label: "Events", value: "invoice.paid, invoice.sent" },
    ],
    eventName: "invoice.paid",
    endpointLabel: "https://hooks.agentvault.demo/stripe/events",
    testPayload: {
      id: "evt_demo_stripe_001",
      type: "invoice.paid",
      data: {
        object: {
          id: "in_demo_014",
          amount_paid: 530000,
          currency: "usd",
          customer_email: "elena.voss@kestrelhealth.example",
        },
      },
    },
  },
  {
    id: "slack",
    name: "Slack",
    category: "Notifications",
    description:
      "Post delivery, approval and invoice events to the channels your team already watches.",
    connected: true,
    config: [
      { label: "Workspace", value: "Northbeam HQ" },
      { label: "Channel", value: "#client-deliveries" },
      { label: "Events", value: "4 selected" },
    ],
    eventName: "notification.test",
    endpointLabel: "https://hooks.agentvault.demo/slack/client-deliveries",
    testPayload: {
      channel: "#client-deliveries",
      text: "AgentVault test payload for Northbeam AI Studio",
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: "*Approval requested* — Clinician Handoff Summary v1.2 · Kestrel Health",
          },
        },
      ],
    },
  },
  {
    id: "github",
    name: "GitHub",
    category: "Developer tools",
    description:
      "Mirror delivered prompt packs and workflow configs into a private repository for version control.",
    connected: false,
    config: [
      { label: "Repository", value: "northbeam/agent-deliveries" },
      { label: "Branch", value: "main" },
      { label: "Last sync", value: "Paused 2026-12-23" },
    ],
    eventName: "delivery.sync",
    endpointLabel: "https://hooks.agentvault.demo/github/deliveries",
    testPayload: {
      event_type: "agentvault-delivery",
      client_payload: {
        client: "Solis Commerce",
        package: "support-macro-generator",
        version: "1.3.0",
        files: ["macros.json", "tone-profile.md", "escalation-rules.json"],
      },
    },
  },
  {
    id: "resend",
    name: "Resend",
    category: "Email",
    description:
      "Send client approval requests, magic links and invoice reminders from your verified domain.",
    connected: true,
    config: [
      { label: "Sender", value: "studio@northbeam.studio" },
      { label: "Domain", value: "northbeam.studio (verified)" },
      { label: "Reply-to", value: "maya@northbeam.studio" },
    ],
    eventName: "email.test",
    endpointLabel: "https://hooks.agentvault.demo/resend/events",
    testPayload: {
      from: "Northbeam AI Studio <studio@northbeam.studio>",
      to: ["elena.voss@kestrelhealth.example"],
      subject: "[Test] Approval request — Clinician Handoff Summary v1.2",
      html: "<p>This is a simulated test payload. No email was sent.</p>",
    },
  },
];

const ACTORS = {
  maya: { name: "Maya Okafor", role: "Owner", type: "agency" },
  jonas: { name: "Jonas Lindqvist", role: "Admin", type: "agency" },
  priya: { name: "Priya Raman", role: "Strategist", type: "agency" },
  theo: { name: "Theo Alvarez", role: "Designer", type: "agency" },
  elena: { name: "Dr. Elena Voss", role: "Medical Director, Kestrel Health", type: "client" },
  camila: { name: "Camila Reyes", role: "VP Brand, Solis Commerce", type: "client" },
  marcus: { name: "Marcus Bell", role: "VP RevOps, Harbor Freight Systems", type: "client" },
  system: { name: "AgentVault", role: "Automation", type: "system" },
} satisfies Record<string, AuditActor>;

function auditEvent(
  id: string,
  timestamp: string,
  actor: AuditActor,
  action: string,
  category: AuditCategory,
  target: string,
  summary: string,
  payload: Record<string, unknown>,
): AuditEvent {
  return { id, timestamp, actor, action, category, target, summary, payload };
}

const rawAuditEvents: AuditEvent[] = [
  auditEvent("evt_0001", "2026-12-26T16:42:00.000Z", ACTORS.maya, "settings.branding_updated", "settings", "ws_northbeam", "Confirmed workspace brand name and accent for Q1 onboarding", {
    workspaceId: "ws_northbeam",
    brandName: "Northbeam AI Studio",
    accent: "lime",
  }),
  auditEvent("evt_0002", "2026-12-26T14:18:00.000Z", ACTORS.jonas, "project.status_changed", "project", "prj_kestrel_kb", "Moved HIPAA-Safe Knowledge Base into client review", {
    projectId: "prj_kestrel_kb",
    from: "in_progress",
    to: "in_review",
    clientId: "cli_kestrel",
  }),
  auditEvent("evt_0003", "2026-12-26T11:05:00.000Z", ACTORS.priya, "deliverable.updated", "project", "dlv_kb_guardrails", "Submitted Policy guardrail prompts for client review", {
    projectId: "prj_kestrel_kb",
    deliverableId: "dlv_kb_guardrails",
    from: "in_progress",
    to: "in_review",
  }),
  auditEvent("evt_0004", "2026-12-26T09:12:00.000Z", ACTORS.maya, "integration.test_sent", "integration", "resend", "Sent a simulated test payload to Resend", {
    integrationId: "resend",
    event: "integration.test",
    deliveryId: "whd_1024",
    statusCode: 200,
    simulated: true,
  }),
  auditEvent("evt_0005", "2026-12-26T08:05:00.000Z", ACTORS.system, "key.used", "security", "key_ci", "CI usage sync key authenticated a usage export", {
    keyId: "key_ci",
    last4: "9c7d",
    scope: "read:usage",
    sourceIp: "203.0.113.24",
  }),
  auditEvent("evt_0006", "2026-12-24T17:30:00.000Z", ACTORS.theo, "deliverable.updated", "project", "dlv_quote_guardrail", "Published Margin Guardrail Policy v1.1 for client review", {
    projectId: "prj_harbor_quote",
    deliverableId: "dlv_quote_guardrail",
    approvalId: "apr_harbor_margin",
    version: "v1.1",
  }),
  auditEvent("evt_0007", "2026-12-24T16:48:00.000Z", ACTORS.marcus, "approval.comment_added", "approval", "apr_harbor_margin", "Commented on Margin Guardrail Policy v1.1", {
    approvalId: "apr_harbor_margin",
    commentId: "cmt_margin_3",
    clientId: "cli_harbor",
  }),
  auditEvent("evt_0008", "2026-12-24T13:05:00.000Z", ACTORS.jonas, "approval.comment_added", "approval", "apr_harbor_margin", "Replied to Marcus Bell about strategic-lane floor overrides", {
    approvalId: "apr_harbor_margin",
    commentId: "cmt_margin_2",
    clientId: "cli_harbor",
  }),
  auditEvent("evt_0009", "2026-12-24T09:10:00.000Z", ACTORS.maya, "invoice.created", "billing", "inv_2026_023", "Drafted invoice INV-2026-023 for Solis Commerce", {
    invoiceId: "inv_2026_023",
    number: "INV-2026-023",
    amountUsd: 3000,
    status: "draft",
  }),
  auditEvent("evt_0010", "2026-12-24T08:22:00.000Z", ACTORS.system, "webhook.delivery_failed", "integration", "github", "GitHub delivery whd_1023 failed with 502", {
    deliveryId: "whd_1023",
    integrationId: "github",
    event: "integration.test",
    statusCode: 502,
    attempt: 2,
  }),
  auditEvent("evt_0011", "2026-12-23T15:02:00.000Z", ACTORS.elena, "approval.comment_added", "approval", "apr_kestrel_handoff", "Replied on Clinician Handoff Summary v1.2", {
    approvalId: "apr_kestrel_handoff",
    commentId: "cmt_handoff_3",
    clientId: "cli_kestrel",
  }),
  auditEvent("evt_0012", "2026-12-23T14:10:00.000Z", ACTORS.elena, "approval.changes_requested", "approval", "apr_kestrel_sms", "Requested changes on Intake Reminder SMS Sequence v1.0", {
    approvalId: "apr_kestrel_sms",
    version: "v1.0",
    reason: "Quiet-hours rule and tone edit required",
    deliveryId: "whd_1022",
  }),
  auditEvent("evt_0013", "2026-12-23T11:40:00.000Z", ACTORS.priya, "approval.comment_added", "approval", "apr_kestrel_handoff", "Replied to Dr. Elena Voss on escalation flag placement", {
    approvalId: "apr_kestrel_handoff",
    commentId: "cmt_handoff_2",
    clientId: "cli_kestrel",
  }),
  auditEvent("evt_0014", "2026-12-23T08:30:00.000Z", ACTORS.jonas, "integration.disabled", "integration", "github", "Disconnected GitHub while the delivery repository is restructured", {
    integrationId: "github",
    reason: "Repository migration",
  }),
  auditEvent("evt_0015", "2026-12-22T15:40:00.000Z", ACTORS.maya, "invoice.sent", "billing", "inv_2026_021", "Sent invoice INV-2026-021 to Harbor Freight Systems", {
    invoiceId: "inv_2026_021",
    number: "INV-2026-021",
    amountUsd: 2500,
    to: "marcus.bell@harborfreight.example",
    deliveryId: "whd_1021",
  }),
  auditEvent("evt_0016", "2026-12-22T10:20:00.000Z", ACTORS.system, "webhook.delivery_finished", "integration", "resend", "Delivery whd_1019 to Resend returned 200", {
    deliveryId: "whd_1019",
    integrationId: "resend",
    event: "approval.requested",
    statusCode: 200,
  }),
  auditEvent("evt_0017", "2026-12-22T10:20:00.000Z", ACTORS.priya, "deliverable.updated", "project", "dlv_intake_handoff", "Submitted Clinician handoff summary for client approval", {
    projectId: "prj_kestrel_intake",
    deliverableId: "dlv_intake_handoff",
    approvalId: "apr_kestrel_handoff",
    version: "v1.2",
  }),
  auditEvent("evt_0018", "2026-12-21T09:40:00.000Z", ACTORS.maya, "integration.enabled", "integration", "slack", "Enabled Slack delivery notifications for #client-deliveries", {
    integrationId: "slack",
    channel: "#client-deliveries",
  }),
  auditEvent("evt_0019", "2026-12-19T17:25:00.000Z", ACTORS.camila, "approval.approved", "approval", "apr_solis_hero", "Approved Launch Hero Landing Page v2.0", {
    approvalId: "apr_solis_hero",
    version: "v2.0",
    clientId: "cli_solis",
    deliveryId: "whd_1018",
  }),
  auditEvent("evt_0020", "2026-12-19T10:12:00.000Z", ACTORS.theo, "approval.comment_added", "approval", "apr_solis_hero", "Replied to Camila Reyes on Launch Hero Landing Page v2.0", {
    approvalId: "apr_solis_hero",
    commentId: "cmt_hero_4",
    clientId: "cli_solis",
  }),
  auditEvent("evt_0021", "2026-12-18T16:10:00.000Z", ACTORS.maya, "invoice.sent", "billing", "inv_2026_020", "Sent invoice INV-2026-020 to Solis Commerce", {
    invoiceId: "inv_2026_020",
    number: "INV-2026-020",
    amountUsd: 4600,
    to: "camila.reyes@soliscommerce.example",
  }),
  auditEvent("evt_0022", "2026-12-18T14:30:00.000Z", ACTORS.priya, "deliverable.updated", "project", "dlv_launch_qa", "Marked Campaign QA checklist as delivered", {
    projectId: "prj_solis_launch",
    deliverableId: "dlv_launch_qa",
    from: "approved",
    to: "delivered",
  }),
  auditEvent("evt_0023", "2026-12-16T16:05:00.000Z", ACTORS.camila, "approval.approved", "approval", "apr_solis_tone", "Approved Tone-of-Voice Guide v1.3", {
    approvalId: "apr_solis_tone",
    version: "v1.3",
    clientId: "cli_solis",
  }),
  auditEvent("evt_0024", "2026-12-15T10:03:00.000Z", ACTORS.system, "webhook.delivery_failed", "integration", "stripe", "Stripe delivery whd_1016 was rate limited with 429", {
    deliveryId: "whd_1016",
    integrationId: "stripe",
    event: "invoice.created",
    statusCode: 429,
    attempt: 1,
    nextRetry: "2026-12-15T10:18:00.000Z",
  }),
  auditEvent("evt_0025", "2026-12-15T09:45:00.000Z", ACTORS.jonas, "deliverable.updated", "project", "dlv_carrier_notes", "Marked Discovery workshop notes as delivered", {
    projectId: "prj_harbor_carrier",
    deliverableId: "dlv_carrier_notes",
    from: "in_review",
    to: "delivered",
  }),
  auditEvent("evt_0026", "2026-12-10T09:30:00.000Z", ACTORS.maya, "member.invited", "team", "mem_naomi", "Invited Naomi Chen as Strategist", {
    memberId: "mem_naomi",
    email: "naomi@northbeam.studio",
    role: "strategist",
    simulated: true,
  }),
  auditEvent("evt_0027", "2026-12-08T15:02:00.000Z", ACTORS.system, "webhook.delivery_failed", "integration", "github", "GitHub delivery whd_1014 returned 500", {
    deliveryId: "whd_1014",
    integrationId: "github",
    event: "integration.test",
    statusCode: 500,
    attempt: 1,
  }),
  auditEvent("evt_0028", "2026-12-08T15:00:00.000Z", ACTORS.jonas, "integration.enabled", "integration", "github", "Connected the GitHub delivery repository", {
    integrationId: "github",
    repository: "northbeam/agent-deliveries",
  }),
  auditEvent("evt_0029", "2026-12-06T12:40:00.000Z", ACTORS.priya, "deliverable.updated", "project", "dlv_support_tone", "Approved Tone-of-voice profile", {
    projectId: "prj_solis_support",
    deliverableId: "dlv_support_tone",
    from: "in_review",
    to: "approved",
  }),
  auditEvent("evt_0030", "2026-12-01T14:05:00.000Z", ACTORS.maya, "invoice.sent", "billing", "inv_2026_019", "Sent invoice INV-2026-019 to Harbor Freight Systems", {
    invoiceId: "inv_2026_019",
    number: "INV-2026-019",
    amountUsd: 4600,
    to: "marcus.bell@harborfreight.example",
  }),
  auditEvent("evt_0031", "2026-11-28T16:20:00.000Z", ACTORS.maya, "invoice.sent", "billing", "inv_2026_018", "Sent invoice INV-2026-018 to Kestrel Health", {
    invoiceId: "inv_2026_018",
    number: "INV-2026-018",
    amountUsd: 5300,
    to: "elena.voss@kestrelhealth.example",
  }),
  auditEvent("evt_0032", "2026-11-18T15:15:00.000Z", ACTORS.system, "webhook.delivery_finished", "integration", "stripe", "Stripe payment webhook for INV-2026-016 was acknowledged", {
    deliveryId: "whd_1002",
    integrationId: "stripe",
    event: "invoice.payment_succeeded",
    statusCode: 200,
  }),
  auditEvent("evt_0033", "2026-11-08T09:05:00.000Z", ACTORS.maya, "key.created", "security", "key_ci", "Created scoped API key “CI usage sync”", {
    keyId: "key_ci",
    label: "CI usage sync",
    scopes: ["read:usage", "read:audit"],
    last4: "9c7d",
  }),
  auditEvent("evt_0034", "2026-11-02T13:24:00.000Z", ACTORS.maya, "member.invite_revoked", "team", "invite_dana", "Revoked a stale invite for dana@northbeam.studio", {
    email: "dana@northbeam.studio",
    reason: "Invite expired after 14 days",
    simulated: true,
  }),
  auditEvent("evt_0035", "2026-11-02T13:20:00.000Z", ACTORS.maya, "key.revoked", "security", "key_bridge", "Revoked API key “Legacy CRM bridge”", {
    keyId: "key_bridge",
    label: "Legacy CRM bridge",
    last4: "1b8e",
    reason: "Replaced by the Supabase sync",
  }),
  auditEvent("evt_0036", "2026-10-03T10:15:00.000Z", ACTORS.maya, "key.created", "security", "key_prod", "Created scoped API key “Production automation”", {
    keyId: "key_prod",
    label: "Production automation",
    scopes: ["read:usage", "read:projects", "write:approvals"],
    last4: "4f2a",
  }),
];

export const seedAuditEvents: AuditEvent[] = [...rawAuditEvents].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

export const seedWebhookDeliveries: WebhookDelivery[] = [
  {
    id: "whd_1024",
    timestamp: "2026-12-26T09:12:00.000Z",
    event: "integration.test",
    integrationId: "resend",
    endpointLabel: "https://hooks.agentvault.demo/resend/events",
    statusCode: 200,
    attempt: 1,
    durationMs: 142,
    payload: {
      from: "Northbeam AI Studio <studio@northbeam.studio>",
      to: ["elena.voss@kestrelhealth.example"],
      subject: "[Test] Approval request — Clinician Handoff Summary v1.2",
      simulated: true,
    },
    responseNote: "200 OK — mock delivery recorded",
  },
  {
    id: "whd_1023",
    timestamp: "2026-12-24T08:22:00.000Z",
    event: "integration.test",
    integrationId: "github",
    endpointLabel: "https://hooks.agentvault.demo/github/deliveries",
    statusCode: 502,
    attempt: 2,
    durationMs: 912,
    payload: {
      event_type: "agentvault-delivery",
      client_payload: { client: "Solis Commerce", package: "support-macro-generator", version: "1.3.0" },
    },
    responseNote: "502 Bad Gateway from mock upstream — repository sync paused",
  },
  {
    id: "whd_1022",
    timestamp: "2026-12-23T14:10:00.000Z",
    event: "approval.changes_requested",
    integrationId: "slack",
    endpointLabel: "https://hooks.agentvault.demo/slack/client-deliveries",
    statusCode: 200,
    attempt: 1,
    durationMs: 188,
    payload: {
      channel: "#client-deliveries",
      text: "Changes requested on Intake Reminder SMS Sequence v1.0 — Kestrel Health",
    },
    responseNote: "200 OK — mock delivery recorded",
  },
  {
    id: "whd_1021",
    timestamp: "2026-12-22T15:40:00.000Z",
    event: "invoice.sent",
    integrationId: "stripe",
    endpointLabel: "https://hooks.agentvault.demo/stripe/events",
    statusCode: 200,
    attempt: 1,
    durationMs: 231,
    payload: {
      type: "invoice.sent",
      invoice: "INV-2026-021",
      amount_due: 250000,
      currency: "usd",
      customer_email: "marcus.bell@harborfreight.example",
    },
    responseNote: "200 OK — mock delivery recorded",
  },
  {
    id: "whd_1020",
    timestamp: "2026-12-22T10:22:00.000Z",
    event: "project.updated",
    integrationId: "supabase",
    endpointLabel: "https://hooks.agentvault.demo/supabase/workspace-sync",
    statusCode: 200,
    attempt: 1,
    durationMs: 96,
    payload: {
      type: "workspace.sync",
      table: "deliverables",
      record: { id: "dlv_intake_handoff", project_id: "prj_kestrel_intake", status: "in_review" },
    },
    responseNote: "200 OK — mock row upserted",
  },
  {
    id: "whd_1019",
    timestamp: "2026-12-22T10:20:00.000Z",
    event: "approval.requested",
    integrationId: "resend",
    endpointLabel: "https://hooks.agentvault.demo/resend/events",
    statusCode: 200,
    attempt: 1,
    durationMs: 204,
    payload: {
      to: ["elena.voss@kestrelhealth.example"],
      subject: "Approval requested — Clinician Handoff Summary v1.2",
      approval_id: "apr_kestrel_handoff",
      simulated: true,
    },
    responseNote: "200 OK — mock delivery recorded",
  },
  {
    id: "whd_1018",
    timestamp: "2026-12-19T17:25:00.000Z",
    event: "approval.approved",
    integrationId: "slack",
    endpointLabel: "https://hooks.agentvault.demo/slack/client-deliveries",
    statusCode: 200,
    attempt: 1,
    durationMs: 165,
    payload: {
      channel: "#client-deliveries",
      text: "Approved — Launch Hero Landing Page v2.0 · Solis Commerce",
    },
    responseNote: "200 OK — mock delivery recorded",
  },
  {
    id: "whd_1017",
    timestamp: "2026-12-18T14:30:00.000Z",
    event: "deliverable.updated",
    integrationId: "supabase",
    endpointLabel: "https://hooks.agentvault.demo/supabase/workspace-sync",
    statusCode: 202,
    attempt: 1,
    durationMs: 118,
    payload: {
      type: "workspace.sync",
      table: "deliverables",
      record: { id: "dlv_launch_qa", project_id: "prj_solis_launch", status: "delivered" },
    },
    responseNote: "202 Accepted — queued for the next mock sync window",
  },
  {
    id: "whd_1016",
    timestamp: "2026-12-15T10:03:00.000Z",
    event: "invoice.created",
    integrationId: "stripe",
    endpointLabel: "https://hooks.agentvault.demo/stripe/events",
    statusCode: 429,
    attempt: 1,
    durationMs: 84,
    payload: {
      type: "invoice.created",
      invoice: "INV-2026-020",
      amount_due: 460000,
      currency: "usd",
    },
    responseNote: "429 Too Many Requests — mock queue scheduled a retry",
  },
  {
    id: "whd_1015",
    timestamp: "2026-12-10T09:30:00.000Z",
    event: "member.invited",
    integrationId: "slack",
    endpointLabel: "https://hooks.agentvault.demo/slack/client-deliveries",
    statusCode: 202,
    attempt: 1,
    durationMs: 151,
    payload: {
      channel: "#client-deliveries",
      text: "Naomi Chen was invited as Strategist (simulated invite)",
    },
    responseNote: "202 Accepted — queued for digest",
  },
  {
    id: "whd_1014",
    timestamp: "2026-12-08T15:02:00.000Z",
    event: "integration.test",
    integrationId: "github",
    endpointLabel: "https://hooks.agentvault.demo/github/deliveries",
    statusCode: 500,
    attempt: 1,
    durationMs: 640,
    payload: {
      event_type: "agentvault-delivery",
      client_payload: { client: "Harbor Freight Systems", package: "quote-guardrail", version: "1.1.0" },
    },
    responseNote: "500 Internal Server Error from mock upstream",
  },
  {
    id: "whd_1013",
    timestamp: "2026-12-03T09:50:00.000Z",
    event: "integration.test",
    integrationId: "supabase",
    endpointLabel: "https://hooks.agentvault.demo/supabase/workspace-sync",
    statusCode: 202,
    attempt: 1,
    durationMs: 133,
    payload: {
      type: "workspace.sync",
      table: "audit_events",
      record: { id: "evt_demo_000", action: "integration.test", simulated: true },
    },
    responseNote: "202 Accepted — queued for the next mock sync window",
  },
];
