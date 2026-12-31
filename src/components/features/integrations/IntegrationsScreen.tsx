"use client";

import { useMemo, useState } from "react";
import {
  CreditCard,
  Database,
  GitBranch,
  Info,
  Mail,
  MessageSquare,
  Plug,
  Send,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CodeCopyBox } from "@/components/ui/CodeCopyBox";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useAppState } from "@/providers/AppStateProvider";
import { cn } from "@/lib/cn";
import type { Integration, IntegrationId } from "@/types";

const INTEGRATION_ICON: Record<IntegrationId, LucideIcon> = {
  supabase: Database,
  stripe: CreditCard,
  slack: MessageSquare,
  github: GitBranch,
  resend: Mail,
};

function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function IntegrationsScreen() {
  const { state, setIntegrationConnected, sendIntegrationTest, toast } = useAppState();
  const [testTargetId, setTestTargetId] = useState<IntegrationId | null>(null);

  const integrations = state.integrations;
  const connectedCount = integrations.filter((integration) => integration.connected).length;
  const testTarget = useMemo(
    () => (testTargetId ? integrations.find((integration) => integration.id === testTargetId) ?? null : null),
    [integrations, testTargetId],
  );

  const handleToggle = (integration: Integration, next: boolean) => {
    setIntegrationConnected(integration.id, next);
    toast({
      title: `${integration.name} ${next ? "connected" : "disconnected"}`,
      description: next
        ? `${integration.name} is enabled in mock mode. Toggles and tests never contact real third parties.`
        : `${integration.name} is disabled. No external calls were made and the state is saved in this browser.`,
      tone: next ? "success" : "warning",
    });
  };

  const handleSendTest = (integration: Integration) => {
    sendIntegrationTest(integration.id);
    setTestTargetId(null);
    toast({
      title: "Test payload sent (simulated)",
      description: `${integration.name} recorded a 200 delivery to ${integration.endpointLabel} in Audit Log → Webhook Deliveries. No network request was made.`,
      tone: "success",
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="Admin · /integrations"
        title="Integrations & webhooks"
        description="Mock adapters show how AgentVault connects to a database, payments, chat, code and email. Every toggle and test payload is simulated locally — no third-party API is contacted."
        actions={
          <span className="inline-flex items-center gap-2 border-2 border-ink bg-amber px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm">
            <Info size={15} strokeWidth={2.5} aria-hidden="true" />
            Mock adapters · {connectedCount} of {integrations.length} connected
          </span>
        }
      />

      <div className="border-2 border-ink bg-muted p-4 shadow-brutal-sm">
        <p className="text-sm leading-relaxed text-sub">
          <strong className="font-bold text-fg">Honest boundary:</strong> these five integrations never leave your
          browser. Switching one on or off appends an{" "}
          <code className="font-mono text-xs font-bold text-fg">integration.enabled</code> or{" "}
          <code className="font-mono text-xs font-bold text-fg">integration.disabled</code> audit event. Sending a test
          payload records a simulated <code className="font-mono text-xs font-bold text-fg">integration.test</code>{" "}
          delivery with HTTP 200 in the Audit Log. Endpoint labels use a <code className="font-mono text-xs font-bold text-fg">.demo</code> host.
        </p>
      </div>

      <section aria-label="Integrations" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {integrations.map((integration) => {
          const Icon = INTEGRATION_ICON[integration.id];
          const helperId = `integration-test-help-${integration.id}`;
          return (
            <Card
              key={integration.id}
              className={cn(
                "flex flex-col gap-4",
                integration.connected ? "bg-surface" : "bg-muted",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center border-2 border-ink shadow-brutal-sm",
                      integration.connected ? "bg-accent text-accent-ink" : "bg-bg text-fg",
                    )}
                  >
                    <Icon size={22} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">
                      {integration.category}
                    </p>
                    <h2 className="mt-0.5 font-display text-xl font-black uppercase leading-tight tracking-tight text-fg">
                      {integration.name}
                    </h2>
                  </div>
                </div>
                <Badge tone={integration.connected ? "emerald" : "neutral"}>
                  {integration.connected ? "Connected" : "Disconnected"}
                </Badge>
              </div>

              <p className="text-sm leading-relaxed text-sub">{integration.description}</p>

              <dl className="border-2 border-ink bg-bg">
                {integration.config.map((row, index) => (
                  <div
                    key={row.label}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2 px-3 py-2",
                      index > 0 && "border-t-2 border-ink-subtle",
                    )}
                  >
                    <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                      {row.label}
                    </dt>
                    <dd className="break-all font-mono text-[11px] font-bold text-fg">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex items-center justify-between gap-3 border-t-2 border-ink-subtle pt-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-fg">
                    {integration.connected ? "Enabled for this workspace" : "Paused in this workspace"}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-soft">
                    Event {integration.eventName}
                  </p>
                </div>
                <Toggle
                  checked={integration.connected}
                  onCheckedChange={(next) => handleToggle(integration, next)}
                  label={`Enable ${integration.name} integration`}
                />
              </div>

              <div className="flex flex-col gap-2 border-t-2 border-ink-subtle pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    disabled={!integration.connected}
                    onClick={() => setTestTargetId(integration.id)}
                    aria-describedby={!integration.connected ? helperId : undefined}
                    aria-label={`Send test payload to ${integration.name}`}
                    leftIcon={<Send size={15} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Send test payload
                  </Button>
                  <code className="min-w-0 break-all font-mono text-[10px] text-soft">
                    {integration.endpointLabel}
                  </code>
                </div>
                {!integration.connected ? (
                  <p id={helperId} className="font-mono text-[11px] leading-relaxed text-sub">
                    Connect {integration.name} with the switch above before sending a test payload.
                  </p>
                ) : (
                  <p className="font-mono text-[11px] leading-relaxed text-soft">
                    Opens a preview of the JSON this adapter would send. Nothing leaves your browser.
                  </p>
                )}
              </div>
            </Card>
          );
        })}
      </section>

      <p className="inline-flex items-start gap-2 font-mono text-[11px] leading-relaxed text-soft">
        <Plug size={14} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
        Integrations are configuration only in this demo. Production wiring and keys live outside this repository, in
        your own server or automation layer.
      </p>

      <Modal
        open={testTarget !== null}
        onClose={() => setTestTargetId(null)}
        title={testTarget ? `Send test payload · ${testTarget.name}` : "Send test payload"}
        description="Delivery is simulated. Review the JSON payload, copy it if you need it, then send to record a mock delivery and audit event."
        size="lg"
        footer={
          testTarget ? (
            <>
              <Button variant="secondary" onClick={() => setTestTargetId(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => handleSendTest(testTarget)}
                leftIcon={<Send size={15} strokeWidth={2.5} aria-hidden="true" />}
              >
                Send test
              </Button>
            </>
          ) : undefined
        }
      >
        {testTarget ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 border-2 border-ink bg-amber p-3.5 text-accent-ink">
              <Info size={18} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
              <p className="text-sm font-bold leading-relaxed">
                Simulated delivery only. Sending records one 200 delivery in Audit Log → Webhook Deliveries and appends an
                integration.test_sent audit event. No HTTP request is made.
              </p>
            </div>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="border-2 border-ink bg-muted p-2.5">
                <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Endpoint</dt>
                <dd className="mt-1 break-all font-mono text-[11px] font-bold text-fg">{testTarget.endpointLabel}</dd>
              </div>
              <div className="border-2 border-ink bg-muted p-2.5">
                <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Event</dt>
                <dd className="mt-1 font-mono text-[11px] font-bold text-fg">{testTarget.eventName}</dd>
              </div>
              <div className="border-2 border-ink bg-muted p-2.5">
                <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Expected response</dt>
                <dd className="mt-1 font-mono text-[11px] font-bold text-fg">200 OK (mock)</dd>
              </div>
            </dl>
            <CodeCopyBox
              title="Request body JSON"
              code={prettyJson(testTarget.testPayload)}
              copyDescription={`${testTarget.name} test payload JSON is on your clipboard.`}
              codeClassName="max-h-[42vh]"
            />
          </div>
        ) : null}
      </Modal>
    </>
  );
}
