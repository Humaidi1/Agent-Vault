"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Clock,
  Columns3,
  FolderKanban,
  Plus,
  Search,
  Table2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Progress } from "@/components/ui/Progress";
import { Select } from "@/components/ui/Select";
import { TableWrap, TBody, TD, TH, THead, TR, SortableTH } from "@/components/ui/Table";
import { Textarea } from "@/components/ui/Textarea";
import { useAppState } from "@/providers/AppStateProvider";
import { seedClients } from "@/data/projects";
import { filterProjects, getClient, getMember, getProjectSpend } from "@/data/selectors";
import { formatDate, formatUsd, } from "@/lib/format";
import {
  CLIENT_TONE,
  DELIVERABLE_FORMAT_LABEL,
  DELIVERABLE_STATUS_LABEL,
  DELIVERABLE_STATUS_TONE,
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_ORDER,
  PROJECT_STATUS_TONE,
  progressToneForPercent,
} from "@/lib/status";
import { cn } from "@/lib/cn";
import type { CreateProjectInput, DeliverableStatus, Project, ProjectStatus } from "@/types";

type ViewMode = "kanban" | "table";
type SortKey = "name" | "client" | "status" | "progress" | "dueDate";

const SORT_DEFAULT_DIRECTION: Record<SortKey, "asc" | "desc"> = {
  name: "asc",
  client: "asc",
  status: "asc",
  progress: "desc",
  dueDate: "asc",
};

function statusRank(status: ProjectStatus): number {
  return PROJECT_STATUS_ORDER.indexOf(status);
}

function NewProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (input: CreateProjectInput) => void;
}) {
  const { state } = useAppState();
  const agencyMembers = state.members.filter((member) => member.type === "agency" && member.status === "active");
  const defaultOwner = agencyMembers[0]?.id ?? "";

  const [clientId, setClientId] = useState("");
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [ownerId, setOwnerId] = useState(defaultOwner);
  const [status, setStatus] = useState<ProjectStatus>("discovery");
  const [dueDate, setDueDate] = useState("2027-02-26");
  const [budget, setBudget] = useState("3500");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const next: Record<string, string> = {};
    if (!clientId) next.clientId = "Choose which client org this project belongs to.";
    if (name.trim().length < 3) next.name = "Project name must be at least 3 characters.";
    if (summary.trim().length < 10) next.summary = "Add at least 10 characters describing the outcome.";
    if (!ownerId) next.ownerId = "Assign an agency owner.";
    if (!dueDate) next.dueDate = "Pick a target due date.";
    const budgetValue = Number(budget);
    if (!Number.isFinite(budgetValue) || budgetValue < 500) next.budget = "Token budget must be at least $500.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onCreated({
      clientId,
      name: name.trim(),
      summary: summary.trim(),
      ownerId,
      status,
      dueDate,
      tokenBudgetUsd: budgetValue,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New project"
      description="Creates a draft engagement in local workspace state and appends a project.created audit event."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="new-project-form" variant="primary" leftIcon={<Plus size={16} strokeWidth={2.5} aria-hidden="true" />}>
            Create project
          </Button>
        </>
      }
    >
      <form
        id="new-project-form"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Select
          id="new-project-client"
          label="Client"
          required
          value={clientId}
          error={errors.clientId}
          onChange={(event) => setClientId(event.target.value)}
        >
          <option value="">Select a client…</option>
          {seedClients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </Select>
        <Select
          id="new-project-owner"
          label="Agency owner"
          required
          value={ownerId}
          error={errors.ownerId}
          onChange={(event) => setOwnerId(event.target.value)}
        >
          {agencyMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Select>
        <div className="sm:col-span-2">
          <Input
            id="new-project-name"
            label="Project name"
            required
            value={name}
            error={errors.name}
            placeholder="e.g. Member Triage Agent"
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Textarea
            id="new-project-summary"
            label="Summary"
            required
            value={summary}
            error={errors.summary}
            hint="Describe the outcome in one or two sentences."
            placeholder="What should the agent or workflow do for the client?"
            maxLength={260}
            onChange={(event) => setSummary(event.target.value)}
          />
        </div>
        <Select
          id="new-project-status"
          label="Starting status"
          value={status}
          onChange={(event) => setStatus(event.target.value as ProjectStatus)}
        >
          {PROJECT_STATUS_ORDER.map((entry) => (
            <option key={entry} value={entry}>
              {PROJECT_STATUS_LABEL[entry]}
            </option>
          ))}
        </Select>
        <Input
          id="new-project-due"
          label="Target due date"
          type="date"
          required
          value={dueDate}
          error={errors.dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />
        <div className="sm:col-span-2">
          <Input
            id="new-project-budget"
            label="Token budget (USD)"
            type="number"
            min={500}
            step={100}
            required
            value={budget}
            error={errors.budget}
            hint="Minimum $500. Used for the project budget meter."
            onChange={(event) => setBudget(event.target.value)}
          />
        </div>
        <p className="sm:col-span-2 border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-sub">
          Demo note: the project is stored only in this browser&apos;s localStorage. Nothing is sent to a server.
        </p>
      </form>
    </Modal>
  );
}

export function ProjectsScreen() {
  const { state, updateProjectStatus, updateDeliverable, createProject, toast } = useAppState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectParam = searchParams.get("project");
  const newParam = searchParams.get("new");
  const clientParam = searchParams.get("client");
  const validClientParam =
    clientParam && seedClients.some((client) => client.id === clientParam) ? clientParam : "all";

  const [view, setView] = useState<ViewMode>("kanban");
  const [query, setQuery] = useState("");
  const [clientFilter, setClientFilter] = useState(() => validClientParam);
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    projectParam && state.projects.some((project) => project.id === projectParam) ? projectParam : null,
  );
  const [newOpen, setNewOpen] = useState(() => newParam === "1");

  /* Sync the client filter when the shell org switcher updates ?client=. */
  /* eslint-disable react-hooks/set-state-in-effect -- URL query param is the source of truth for org switching */
  useEffect(() => {
    setClientFilter(validClientParam);
  }, [validClientParam]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const replaceClientParam = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("client");
    else params.set("client", next);
    const queryString = params.toString();
    router.replace(queryString ? `/projects?${queryString}` : "/projects", { scroll: false });
  };

  const handleClientFilterChange = (next: string) => {
    setClientFilter(next);
    replaceClientParam(next);
  };

  const filtered = useMemo(
    () =>
      filterProjects(state.projects, {
        clientId: clientFilter,
        status: statusFilter,
        query,
      }),
    [state.projects, clientFilter, statusFilter, query],
  );

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const direction = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "name":
          return a.name.localeCompare(b.name) * direction;
        case "client":
          return (getClient(a.clientId)?.name ?? "").localeCompare(getClient(b.clientId)?.name ?? "") * direction;
        case "status":
          return (statusRank(a.status) - statusRank(b.status)) * direction;
        case "progress":
          return (a.progress - b.progress) * direction;
        case "dueDate":
          return a.dueDate.localeCompare(b.dueDate) * direction;
        default:
          return 0;
      }
    });
  }, [filtered, sortKey, sortDirection]);

  const filtersActive = query.trim() !== "" || clientFilter !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setQuery("");
    setClientFilter("all");
    setStatusFilter("all");
    if (searchParams.get("client")) replaceClientParam("all");
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDirection(SORT_DEFAULT_DIRECTION[key]);
      return;
    }
    if (sortDirection === "asc") {
      setSortDirection("desc");
      return;
    }
    setSortKey(null);
    setSortDirection("asc");
  };

  const selectedProject = selectedId ? state.projects.find((project) => project.id === selectedId) ?? null : null;

  const closeDrawer = () => {
    setSelectedId(null);
    if (projectParam) router.replace("/projects", { scroll: false });
  };

  const closeNewModal = () => {
    setNewOpen(false);
    if (newParam === "1") router.replace("/projects", { scroll: false });
  };

  const handleStatusChange = (project: Project, status: ProjectStatus) => {
    if (project.status === status) return;
    updateProjectStatus(project.id, status);
    toast({
      title: "Project moved",
      description: `${project.name} → ${PROJECT_STATUS_LABEL[status]}. Audit event appended.`,
      tone: "success",
    });
  };

  const handleDeliverableStatus = (project: Project, deliverableId: string, title: string, status: DeliverableStatus) => {
    updateDeliverable(project.id, deliverableId, { status });
    toast({
      title: "Deliverable updated",
      description: `${title} → ${DELIVERABLE_STATUS_LABEL[status]}.`,
      tone: "success",
    });
  };

  const handleDeliverableOwner = (project: Project, deliverableId: string, title: string, ownerId: string) => {
    const member = getMember(ownerId, state.members);
    updateDeliverable(project.id, deliverableId, { ownerId });
    toast({
      title: "Owner reassigned",
      description: `${title} is now owned by ${member?.name ?? "a teammate"}.`,
      tone: "success",
    });
  };

  const handleCreated = (input: CreateProjectInput) => {
    const project = createProject(input);
    closeNewModal();
    toast({
      title: "Project created",
      description: `${project.name} added under ${getClient(project.clientId)?.name ?? "client"} as ${PROJECT_STATUS_LABEL[project.status]}.`,
      tone: "success",
    });
  };

  const agencyMembers = state.members.filter((member) => member.type === "agency" && member.status === "active");

  return (
    <>
      <PageHeader
        eyebrow="Workspace · /projects"
        title="Client projects"
        description="Six active and delivered engagements across Kestrel Health, Harbor Freight Systems and Solis Commerce. Open any project to edit its status, owner and deliverables."
        actions={
          <>
            <div role="group" aria-label="Project view" className="inline-flex border-2 border-ink bg-surface shadow-brutal-sm">
              <button
                type="button"
                aria-pressed={view === "kanban"}
                onClick={() => setView("kanban")}
                className={cn(
                  "inline-flex h-11 items-center gap-1.5 border-r-2 border-ink px-3 font-mono text-xs font-bold uppercase tracking-wide",
                  view === "kanban" ? "bg-accent text-accent-ink" : "bg-surface text-fg hover:bg-muted",
                )}
              >
                <Columns3 size={15} strokeWidth={2.5} aria-hidden="true" />
                Kanban
              </button>
              <button
                type="button"
                aria-pressed={view === "table"}
                onClick={() => setView("table")}
                className={cn(
                  "inline-flex h-11 items-center gap-1.5 px-3 font-mono text-xs font-bold uppercase tracking-wide",
                  view === "table" ? "bg-accent text-accent-ink" : "bg-surface text-fg hover:bg-muted",
                )}
              >
                <Table2 size={15} strokeWidth={2.5} aria-hidden="true" />
                Table
              </button>
            </div>
            <Button
              variant="primary"
              leftIcon={<Plus size={16} strokeWidth={2.5} aria-hidden="true" />}
              onClick={() => setNewOpen(true)}
            >
              New project
            </Button>
          </>
        }
      />

      <Card>
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto]">
          <Input
            id="projects-search"
            label="Search projects"
            type="search"
            value={query}
            placeholder="Name, summary or client…"
            onChange={(event) => setQuery(event.target.value)}
          />
          <Select
            id="projects-client"
            label="Client"
            value={clientFilter}
            onChange={(event) => handleClientFilterChange(event.target.value)}
          >
            <option value="all">All clients</option>
            {seedClients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </Select>
          <Select
            id="projects-status"
            label="Status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as ProjectStatus | "all")}
          >
            <option value="all">All statuses</option>
            {PROJECT_STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {PROJECT_STATUS_LABEL[status]}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-2">
            {filtersActive ? (
              <Button variant="outline" onClick={clearFilters} leftIcon={<X size={15} strokeWidth={2.5} aria-hidden="true" />}>
                Clear filters
              </Button>
            ) : (
              <span className="inline-flex h-11 items-center gap-1.5 border-2 border-ink bg-muted px-3 font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                <Search size={14} strokeWidth={2.5} aria-hidden="true" />
                {filtered.length} of {state.projects.length} shown
              </span>
            )}
          </div>
        </div>
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-wide text-soft" aria-live="polite">
          Showing {filtered.length} of {state.projects.length} projects
          {sortKey ? ` · sorted by ${sortKey} (${sortDirection})` : ""}
        </p>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No projects match these filters"
          description="Try a different client, status or search term. Clearing filters brings all six seeded engagements back."
          icon={FolderKanban}
          action={
            <Button variant="primary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : view === "kanban" ? (
        <section aria-label="Projects Kanban board" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PROJECT_STATUS_ORDER.map((status) => {
            const columnProjects = filtered.filter((project) => project.status === status);
            return (
              <div key={status} className="flex min-w-0 flex-col gap-3 border-2 border-ink bg-muted p-3">
                <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-2.5">
                  <h2 className="font-display text-sm font-black uppercase tracking-tight text-fg">
                    {PROJECT_STATUS_LABEL[status]}
                  </h2>
                  <span className="inline-flex min-w-7 items-center justify-center border-2 border-ink bg-surface px-1.5 py-0.5 font-mono text-xs font-bold text-fg">
                    {String(columnProjects.length).padStart(2, "0")}
                  </span>
                </div>
                {columnProjects.length === 0 ? (
                  <p className="border-2 border-dashed border-ink bg-surface p-4 text-center font-mono text-[11px] uppercase tracking-wide text-soft">
                    No projects in this column
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {columnProjects.map((project) => {
                      const client = getClient(project.clientId);
                      const owner = getMember(project.ownerId, state.members);
                      return (
                        <li key={project.id}>
                          <article className="border-2 border-ink bg-surface shadow-brutal-sm">
                            <button
                              type="button"
                              onClick={() => setSelectedId(project.id)}
                              className="block w-full p-4 text-left hover:bg-muted focus-visible:outline-3"
                              aria-label={`Open project ${project.name}`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Badge tone={client ? CLIENT_TONE[client.accent] : "neutral"}>{client?.name ?? "Client"}</Badge>
                                <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                                  {project.deliverables.length} deliverables
                                </span>
                              </div>
                              <h3 className="mt-3 font-display text-base font-black uppercase leading-tight tracking-tight text-fg">
                                {project.name}
                              </h3>
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-sub">{project.summary}</p>
                              <div className="mt-3">
                                <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-soft">
                                  <span>Progress</span>
                                  <span className="font-bold text-fg">{project.progress}%</span>
                                </div>
                                <Progress
                                  value={project.progress}
                                  label={`${project.name} progress`}
                                  tone={project.progress >= 100 ? "emerald" : progressToneForPercent(project.progress)}
                                  size="sm"
                                />
                              </div>
                              <div className="mt-3 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-soft">
                                  <Clock size={13} strokeWidth={2.5} aria-hidden="true" />
                                  {formatDate(project.dueDate)}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-fg">
                                  <Avatar name={owner?.name ?? "Unassigned"} size="sm" tone="muted" />
                                  <span className="max-w-24 truncate">{owner?.name.split(" ")[0] ?? "Unassigned"}</span>
                                </span>
                              </div>
                            </button>
                            <div className="flex items-center justify-between gap-2 border-t-2 border-ink bg-muted px-3 py-2">
                              <label
                                htmlFor={`card-status-${project.id}`}
                                className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft"
                              >
                                Move
                              </label>
                              <select
                                id={`card-status-${project.id}`}
                                value={project.status}
                                onChange={(event) => handleStatusChange(project, event.target.value as ProjectStatus)}
                                className="h-10 border-2 border-ink bg-surface px-2 font-mono text-[11px] font-bold uppercase tracking-wide text-fg"
                              >
                                {PROJECT_STATUS_ORDER.map((entry) => (
                                  <option key={entry} value={entry}>
                                    {PROJECT_STATUS_LABEL[entry]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <TableWrap label="Client projects" tableClassName="min-w-[860px]">
          <THead>
            <tr>
              <SortableTH
                active={sortKey === "name"}
                direction={sortDirection}
                onToggle={() => toggleSort("name")}
              >
                Project
              </SortableTH>
              <SortableTH
                active={sortKey === "client"}
                direction={sortDirection}
                onToggle={() => toggleSort("client")}
              >
                Client
              </SortableTH>
              <SortableTH
                active={sortKey === "status"}
                direction={sortDirection}
                onToggle={() => toggleSort("status")}
              >
                Status
              </SortableTH>
              <SortableTH
                active={sortKey === "progress"}
                direction={sortDirection}
                onToggle={() => toggleSort("progress")}
                align="right"
              >
                Progress
              </SortableTH>
              <SortableTH
                active={sortKey === "dueDate"}
                direction={sortDirection}
                onToggle={() => toggleSort("dueDate")}
              >
                Due date
              </SortableTH>
              <TH align="right">Action</TH>
            </tr>
          </THead>
          <TBody>
            {sorted.map((project) => {
              const client = getClient(project.clientId);
              const owner = getMember(project.ownerId, state.members);
              return (
                <TR key={project.id}>
                  <TD>
                    <p className="font-bold text-fg">{project.name}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-soft">{project.summary}</p>
                    <p className="mt-1 font-mono text-[11px] text-soft">
                      {owner?.name ?? "Unassigned"} · {project.deliverables.length} deliverables
                    </p>
                  </TD>
                  <TD>
                    <Badge tone={client ? CLIENT_TONE[client.accent] : "neutral"}>{client?.name ?? "Client"}</Badge>
                  </TD>
                  <TD>
                    <Badge tone={PROJECT_STATUS_TONE[project.status]}>{PROJECT_STATUS_LABEL[project.status]}</Badge>
                  </TD>
                  <TD align="right">
                    <div className="ml-auto w-28">
                      <Progress
                        value={project.progress}
                        label={`${project.name} progress`}
                        tone={project.progress >= 100 ? "emerald" : progressToneForPercent(project.progress)}
                        size="sm"
                      />
                      <p className="mt-1 font-mono text-xs font-bold text-fg">{project.progress}%</p>
                    </div>
                  </TD>
                  <TD>
                    <span className="font-mono text-xs text-fg">{formatDate(project.dueDate)}</span>
                  </TD>
                  <TD align="right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedId(project.id)}
                      aria-label={`Open ${project.name}`}
                    >
                      Open
                      <ArrowRight size={14} strokeWidth={2.5} aria-hidden="true" />
                    </Button>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </TableWrap>
      )}

      <Drawer
        open={selectedProject !== null}
        onClose={closeDrawer}
        title={selectedProject?.name ?? "Project"}
        eyebrow={
          selectedProject
            ? `${getClient(selectedProject.clientId)?.name ?? "Client"} · ${selectedProject.id}`
            : undefined
        }
        footer={
          <Button variant="secondary" onClick={closeDrawer}>
            Close
          </Button>
        }
      >
        {selectedProject ? (
          <div className="flex flex-col gap-6">
            <section aria-label="Project status and ownership" className="flex flex-col gap-4">
              <Select
                id={`drawer-status-${selectedProject.id}`}
                label="Project status"
                value={selectedProject.status}
                hint="Changing status appends a project.status_changed audit event."
                onChange={(event) => handleStatusChange(selectedProject, event.target.value as ProjectStatus)}
              >
                {PROJECT_STATUS_ORDER.map((entry) => (
                  <option key={entry} value={entry}>
                    {PROJECT_STATUS_LABEL[entry]}
                  </option>
                ))}
              </Select>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border-2 border-ink bg-muted p-3">
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Owner</dt>
                  <dd className="mt-1.5 flex items-center gap-2 text-sm font-bold text-fg">
                    <Avatar name={getMember(selectedProject.ownerId, state.members)?.name ?? "Unassigned"} size="sm" />
                    {getMember(selectedProject.ownerId, state.members)?.name ?? "Unassigned"}
                  </dd>
                </div>
                <div className="border-2 border-ink bg-muted p-3">
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Due date</dt>
                  <dd className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm font-bold text-fg">
                    <Clock size={14} strokeWidth={2.5} aria-hidden="true" />
                    {formatDate(selectedProject.dueDate)}
                  </dd>
                </div>
              </dl>
              <div className="border-2 border-ink bg-surface p-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Summary</p>
                <p className="mt-1.5 text-sm leading-relaxed text-sub">{selectedProject.summary}</p>
              </div>
            </section>

            <section aria-label="Progress and token budget" className="flex flex-col gap-4 border-2 border-ink bg-muted p-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between font-mono text-xs font-bold text-fg">
                  <span>Project progress</span>
                  <span>{selectedProject.progress}%</span>
                </div>
                <Progress
                  value={selectedProject.progress}
                  label={`${selectedProject.name} progress`}
                  tone={selectedProject.progress >= 100 ? "emerald" : progressToneForPercent(selectedProject.progress)}
                />
              </div>
              <div>
                {(() => {
                  const spent = getProjectSpend(selectedProject);
                  const pct = selectedProject.tokenBudgetUsd > 0 ? (spent / selectedProject.tokenBudgetUsd) * 100 : 0;
                  return (
                    <>
                      <div className="mb-1.5 flex items-center justify-between font-mono text-xs font-bold text-fg">
                        <span>Token budget</span>
                        <span>
                          {formatUsd(spent)} / {formatUsd(selectedProject.tokenBudgetUsd)}
                        </span>
                      </div>
                      <Progress
                        value={pct}
                        label={`${selectedProject.name} token budget used`}
                        tone={progressToneForPercent(pct)}
                      />
                      <p className="mt-1.5 font-mono text-[11px] text-soft">{pct.toFixed(1)}% of project budget spent</p>
                    </>
                  );
                })()}
              </div>
            </section>

            <section aria-labelledby="milestone-timeline-heading">
              <h3
                id="milestone-timeline-heading"
                className="font-display text-base font-black uppercase tracking-tight text-fg"
              >
                Milestone timeline
              </h3>
              {selectedProject.deliverables.length === 0 ? (
                <p className="mt-3 border-2 border-dashed border-ink bg-surface p-4 text-sm text-sub">
                  No milestones yet. Newly scoped projects start with an empty timeline.
                </p>
              ) : (
                <ol className="mt-4 ml-2 flex flex-col gap-4 border-l-2 border-ink pl-5">
                  {[...selectedProject.deliverables]
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .map((deliverable) => (
                      <li key={deliverable.id} className="relative">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute -left-[29px] top-0.5 size-4 border-2 border-ink",
                            deliverable.status === "delivered" || deliverable.status === "approved"
                              ? "bg-emerald"
                              : deliverable.status === "in_review"
                                ? "bg-amber"
                                : deliverable.status === "in_progress"
                                  ? "bg-cyan"
                                  : "bg-surface",
                          )}
                        />
                        <p className="text-sm font-bold leading-snug text-fg">{deliverable.title}</p>
                        <p className="mt-1 font-mono text-[11px] text-soft">
                          {formatDate(deliverable.dueDate)} · {DELIVERABLE_STATUS_LABEL[deliverable.status]} ·{" "}
                          {formatUsd(deliverable.tokenSpendUsd)}
                        </p>
                      </li>
                    ))}
                </ol>
              )}
            </section>

            <section aria-labelledby="deliverables-heading">
              <h3 id="deliverables-heading" className="font-display text-base font-black uppercase tracking-tight text-fg">
                Deliverables
              </h3>
              {selectedProject.deliverables.length === 0 ? (
                <p className="mt-3 border-2 border-dashed border-ink bg-surface p-4 text-sm text-sub">
                  No deliverables are attached to this project yet.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {selectedProject.deliverables.map((deliverable) => (
                    <li key={deliverable.id} className="border-2 border-ink bg-surface p-4 shadow-brutal-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold leading-snug text-fg">{deliverable.title}</p>
                          <p className="mt-1 inline-flex flex-wrap items-center gap-2 font-mono text-[11px] text-soft">
                            <CalendarClock size={13} strokeWidth={2.5} aria-hidden="true" />
                            Due {formatDate(deliverable.dueDate)}
                            <span aria-hidden="true">·</span>
                            {formatUsd(deliverable.tokenSpendUsd)} spent
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="outline">{DELIVERABLE_FORMAT_LABEL[deliverable.format]}</Badge>
                          <Badge tone={DELIVERABLE_STATUS_TONE[deliverable.status]}>
                            {DELIVERABLE_STATUS_LABEL[deliverable.status]}
                          </Badge>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Select
                          id={`deliverable-status-${deliverable.id}`}
                          label="Deliverable status"
                          value={deliverable.status}
                          onChange={(event) =>
                            handleDeliverableStatus(
                              selectedProject,
                              deliverable.id,
                              deliverable.title,
                              event.target.value as DeliverableStatus,
                            )
                          }
                        >
                          {(Object.keys(DELIVERABLE_STATUS_LABEL) as DeliverableStatus[]).map((entry) => (
                            <option key={entry} value={entry}>
                              {DELIVERABLE_STATUS_LABEL[entry]}
                            </option>
                          ))}
                        </Select>
                        <Select
                          id={`deliverable-owner-${deliverable.id}`}
                          label="Owner"
                          value={deliverable.ownerId}
                          onChange={(event) =>
                            handleDeliverableOwner(selectedProject, deliverable.id, deliverable.title, event.target.value)
                          }
                        >
                          {agencyMembers.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.name}
                            </option>
                          ))}
                          {!agencyMembers.some((member) => member.id === deliverable.ownerId) ? (
                            <option value={deliverable.ownerId}>Unassigned</option>
                          ) : null}
                        </Select>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <p className="border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-sub">
              All edits are saved to this browser only and append an audit event with actor Maya Okafor (Owner).
            </p>
          </div>
        ) : null}
      </Drawer>

      {newOpen ? <NewProjectModal open={newOpen} onClose={closeNewModal} onCreated={handleCreated} /> : null}
    </>
  );
}
