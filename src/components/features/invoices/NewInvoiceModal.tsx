"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { IconButton } from "@/components/ui/IconButton";
import { useAppState } from "@/providers/AppStateProvider";
import { seedClients } from "@/data/projects";
import type { CreateInvoiceInput, Invoice } from "@/types";

interface LineDraft {
  key: string;
  description: string;
  quantity: string;
  unitPriceUsd: string;
}

export function NewInvoiceModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (invoice: Invoice) => void;
}) {
  const { state, createInvoice } = useAppState();
  const nextKey = useRef(2);

  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [issueDate, setIssueDate] = useState("2026-12-26");
  const [dueDate, setDueDate] = useState("2027-01-15");
  const [notes, setNotes] = useState("Net 14. Remit by ACH to Northbeam AI Studio and reference the invoice number.");
  const [items, setItems] = useState<LineDraft[]>([
    { key: "item-1", description: "", quantity: "1", unitPriceUsd: "" },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clientProjects = state.projects.filter((project) => project.clientId === clientId);

  const updateItem = (key: string, patch: Partial<LineDraft>) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const addItem = () => {
    nextKey.current += 1;
    setItems((current) => [
      ...current,
      { key: `item-${nextKey.current}`, description: "", quantity: "1", unitPriceUsd: "" },
    ]);
  };

  const removeItem = (key: string) => {
    setItems((current) => (current.length > 1 ? current.filter((item) => item.key !== key) : current));
  };

  const submit = () => {
    const next: Record<string, string> = {};
    if (!clientId) next.clientId = "Select a client.";
    if (!projectId) next.projectId = "Select a project.";
    if (milestoneTitle.trim().length < 3) next.milestoneTitle = "Enter a milestone title (3+ characters).";
    if (!issueDate) next.issueDate = "Pick an issue date.";
    if (!dueDate) next.dueDate = "Pick a due date.";
    if (issueDate && dueDate && dueDate <= issueDate) next.dueDate = "Due date must be after the issue date.";

    let validItems = 0;
    for (const item of items) {
      const description = item.description.trim();
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPriceUsd);
      let rowValid = true;
      if (description.length < 2) {
        next[`item-${item.key}-description`] = "Describe this line item (2+ characters).";
        rowValid = false;
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        next[`item-${item.key}-quantity`] = "Min 1.";
        rowValid = false;
      }
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        next[`item-${item.key}-unitPrice`] = "Enter an amount.";
        rowValid = false;
      }
      if (rowValid) validItems += 1;
    }
    if (validItems === 0) next.items = "Add at least one complete line item before saving the draft.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const input: CreateInvoiceInput = {
      clientId,
      projectId,
      milestoneTitle: milestoneTitle.trim(),
      issueDate,
      dueDate,
      notes: notes.trim(),
      lineItems: items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPriceUsd: Number(item.unitPriceUsd),
      })),
    };
    const invoice = createInvoice(input);
    onCreated(invoice);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New invoice"
      description="Draft a milestone invoice. It starts as a Draft in local workspace state; no payment processor is contacted."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="new-invoice-form"
            variant="primary"
            leftIcon={<Plus size={16} strokeWidth={2.5} aria-hidden="true" />}
          >
            Save draft invoice
          </Button>
        </>
      }
    >
      <form
        id="new-invoice-form"
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            id="new-invoice-client"
            label="Client"
            required
            value={clientId}
            error={errors.clientId}
            onChange={(event) => {
              setClientId(event.target.value);
              setProjectId("");
              setMilestoneTitle("");
            }}
          >
            <option value="">Select a client…</option>
            {seedClients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </Select>
          <Select
            id="new-invoice-project"
            label="Project"
            required
            value={projectId}
            error={errors.projectId}
            disabled={!clientId}
            hint={!clientId ? "Pick a client first." : clientProjects.length === 0 ? "This client has no projects." : undefined}
            onChange={(event) => {
              const nextProjectId = event.target.value;
              setProjectId(nextProjectId);
              const project = state.projects.find((entry) => entry.id === nextProjectId);
              if (project && milestoneTitle.trim() === "") setMilestoneTitle(`${project.name} — milestone`);
            }}
          >
            <option value="">{clientId ? "Select a project…" : "Choose a client first"}</option>
            {clientProjects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
          <div className="sm:col-span-2">
            <Input
              id="new-invoice-milestone"
              label="Milestone title"
              required
              value={milestoneTitle}
              error={errors.milestoneTitle}
              placeholder="e.g. Milestone 3 — evaluation & handoff"
              onChange={(event) => setMilestoneTitle(event.target.value)}
            />
          </div>
          <Input
            id="new-invoice-issue"
            label="Issue date"
            type="date"
            required
            value={issueDate}
            error={errors.issueDate}
            onChange={(event) => setIssueDate(event.target.value)}
          />
          <Input
            id="new-invoice-due"
            label="Due date"
            type="date"
            required
            value={dueDate}
            error={errors.dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </div>

        <fieldset className="flex flex-col gap-3 border-2 border-ink bg-muted p-3">
          <legend className="px-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">
            Line items
          </legend>
          {errors.items ? (
            <p role="alert" className="border-2 border-ink bg-coral px-2 py-1 font-mono text-xs font-bold text-accent-ink">
              {errors.items}
            </p>
          ) : null}
          <ul className="flex flex-col gap-3">
            {items.map((item, index) => (
              <li key={item.key} className="border-2 border-ink bg-surface p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                    Line {index + 1}
                  </p>
                  <IconButton
                    label={`Remove line item ${index + 1}`}
                    size="sm"
                    variant="outline"
                    disabled={items.length === 1}
                    onClick={() => removeItem(item.key)}
                  >
                    <Trash2 size={15} strokeWidth={2.5} aria-hidden="true" />
                  </IconButton>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_84px_116px]">
                  <Input
                    id={`new-invoice-item-${item.key}-description`}
                    label="Description"
                    required
                    value={item.description}
                    error={errors[`item-${item.key}-description`]}
                    placeholder="e.g. Intake flow build sprint"
                    onChange={(event) => updateItem(item.key, { description: event.target.value })}
                  />
                  <Input
                    id={`new-invoice-item-${item.key}-quantity`}
                    label="Qty"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={item.quantity}
                    error={errors[`item-${item.key}-quantity`]}
                    onChange={(event) => updateItem(item.key, { quantity: event.target.value })}
                  />
                  <Input
                    id={`new-invoice-item-${item.key}-unit`}
                    label="Unit USD"
                    type="number"
                    min={1}
                    step={50}
                    required
                    value={item.unitPriceUsd}
                    error={errors[`item-${item.key}-unitPrice`]}
                    placeholder="1200"
                    onChange={(event) => updateItem(item.key, { unitPriceUsd: event.target.value })}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={addItem}
              leftIcon={<Plus size={15} strokeWidth={2.5} aria-hidden="true" />}
            >
              Add line item
            </Button>
          </div>
        </fieldset>

        <Textarea
          id="new-invoice-notes"
          label="Payment terms & notes"
          value={notes}
          rows={3}
          onChange={(event) => setNotes(event.target.value)}
        />

        <p className="border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-sub">
          Drafts are stored in this browser only. Sending an invoice flips its local status to Sent and appends an audit
          event — no email leaves this demo.
        </p>
      </form>
    </Modal>
  );
}
