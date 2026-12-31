"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CornerDownRight,
  MessageSquare,
  PenLine,
  Search,
  Send,
  SquareCheckBig,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useAppState } from "@/providers/AppStateProvider";
import { seedClients } from "@/data/projects";
import { buildCommentThreads, getApprovalCounts, getClient } from "@/data/selectors";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  APPROVAL_STATUS_LABEL,
  APPROVAL_STATUS_TONE,
  ARTIFACT_TYPE_LABEL,
  CLIENT_TONE,
} from "@/lib/status";
import type { Approval, ApprovalComment, ApprovalStatus } from "@/types";

const STATUS_FILTERS: Array<{ id: Approval["status"] | "all"; label: string }> = [
  { id: "pending", label: "Pending" },
  { id: "changes_requested", label: "Changes requested" },
  { id: "approved", label: "Approved" },
  { id: "all", label: "All" },
];

const ARTIFACT_TONE: Record<Approval["artifactType"], BadgeTone> = {
  "landing-page": "cyan",
  "email-sequence": "amber",
  report: "emerald",
  workflow: "accent",
  "one-pager": "coral",
};

function CommentItem({
  comment,
  replies,
  replyingTo,
  onStartReply,
  onCancelReply,
  onReplySubmit,
}: {
  comment: ApprovalComment;
  replies: ApprovalComment[];
  replyingTo: string | null;
  onStartReply: (commentId: string) => void;
  onCancelReply: () => void;
  onReplySubmit: (parentId: string, body: string) => void;
}) {
  const [replyBody, setReplyBody] = useState("");
  const [replyError, setReplyError] = useState("");
  const replyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (replyingTo === comment.id) replyRef.current?.focus();
  }, [replyingTo, comment.id]);

  const isReplying = replyingTo === comment.id;

  return (
    <li data-comment-item className="border-2 border-ink bg-surface p-3.5 shadow-brutal-sm" tabIndex={-1}>
      <div className="flex items-start gap-2.5">
        <Avatar name={comment.authorName} size="sm" tone={comment.authorType === "client" ? "cyan" : "lime"} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-bold text-fg">{comment.authorName}</p>
            <Badge tone={comment.authorType === "client" ? "cyan" : "accent"}>
              {comment.authorType === "client" ? "Client" : "Agency"}
            </Badge>
            <span className="font-mono text-[10px] uppercase tracking-wide text-soft">{comment.authorRole}</span>
          </div>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-soft">
            {formatDateTime(comment.createdAt)}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-sub">{comment.body}</p>
          {!isReplying ? (
            <button
              type="button"
              onClick={() => onStartReply(comment.id)}
              className="mt-2 inline-flex h-9 items-center gap-1.5 border-2 border-ink bg-surface px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              aria-label={`Reply to ${comment.authorName}`}
            >
              <CornerDownRight size={13} strokeWidth={2.5} aria-hidden="true" />
              Reply
            </button>
          ) : null}
        </div>
      </div>

      {replies.length > 0 ? (
        <ul className="ml-4 mt-3 flex flex-col gap-3 border-l-2 border-ink pl-4">
          {replies.map((reply) => (
            <li key={reply.id} data-comment-item tabIndex={-1} className="border-2 border-ink bg-muted p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                Replying to {comment.authorName}
              </p>
              <div className="mt-1.5 flex items-start gap-2.5">
                <Avatar name={reply.authorName} size="sm" tone={reply.authorType === "client" ? "cyan" : "lime"} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-xs font-bold text-fg">{reply.authorName}</p>
                    <Badge tone={reply.authorType === "client" ? "cyan" : "accent"}>
                      {reply.authorType === "client" ? "Client" : "Agency"}
                    </Badge>
                    <span className="font-mono text-[10px] uppercase tracking-wide text-soft">{reply.authorRole}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-soft">
                    {formatDateTime(reply.createdAt)}
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-sub">{reply.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {isReplying ? (
        <form
          className="ml-4 mt-3 flex flex-col gap-2 border-l-2 border-ink pl-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (replyBody.trim() === "") {
              setReplyError("Write a reply before posting.");
              return;
            }
            setReplyError("");
            onReplySubmit(comment.id, replyBody);
            setReplyBody("");
            onCancelReply();
          }}
        >
          <Textarea
            ref={replyRef}
            id={`reply-${comment.id}`}
            label={`Reply to ${comment.authorName}`}
            value={replyBody}
            rows={2}
            error={replyError}
            placeholder="Add a threaded reply for the client and delivery team…"
            onChange={(event) => setReplyBody(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              leftIcon={<Send size={13} strokeWidth={2.5} aria-hidden="true" />}
            >
              Post reply
            </Button>
            <Button variant="secondary" size="sm" onClick={onCancelReply}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}
    </li>
  );
}

export function ApprovalsScreen() {
  const { state, approveArtifact, requestChanges, addComment, replyToComment, toast } = useAppState();
  const searchParams = useSearchParams();
  const artifactParam = searchParams.get("artifact");

  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | "all">(() => (artifactParam ? "all" : "pending"));
  const [clientFilter, setClientFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [composer, setComposer] = useState("");
  const [composerError, setComposerError] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [changesModalOpen, setChangesModalOpen] = useState(false);
  const [changesNote, setChangesNote] = useState("");
  const [changesError, setChangesError] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const approvals = state.approvals;
  const counts = getApprovalCounts(approvals);

  const projectNames = useMemo(
    () => Object.fromEntries(state.projects.map((project) => [project.id, project.name])),
    [state.projects],
  );

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return approvals
      .filter((approval) => {
        if (statusFilter !== "all" && approval.status !== statusFilter) return false;
        if (clientFilter !== "all" && approval.clientId !== clientFilter) return false;
        if (search) {
          const haystack = `${approval.artifactTitle} ${approval.version} ${
            getClient(approval.clientId)?.name ?? ""
          } ${projectNames[approval.projectId] ?? ""}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aPending = a.status === "pending" ? 0 : 1;
        const bPending = b.status === "pending" ? 0 : 1;
        return aPending - bPending || a.dueDate.localeCompare(b.dueDate);
      });
  }, [approvals, statusFilter, clientFilter, query, projectNames]);

  const selected = useMemo(() => {
    if (selectedId) {
      const explicit = approvals.find((approval) => approval.id === selectedId);
      if (explicit) return explicit;
    }
    if (artifactParam) {
      const deepLinked = approvals.find((approval) => approval.id === artifactParam);
      if (deepLinked) return deepLinked;
    }
    return (
      filtered[0] ??
      approvals.find((approval) => approval.status === "pending") ??
      approvals[0] ??
      null
    );
  }, [approvals, filtered, selectedId, artifactParam]);

  const focusLatestComment = () => {
    window.requestAnimationFrame(() => {
      const items = threadRef.current?.querySelectorAll<HTMLElement>("[data-comment-item]");
      const last = items?.[items.length - 1];
      last?.focus();
    });
  };

  const filtersActive = statusFilter !== "pending" || clientFilter !== "all" || query.trim() !== "";
  const clearFilters = () => {
    setStatusFilter("all");
    setClientFilter("all");
    setQuery("");
  };

  const selectApproval = (approvalId: string) => {
    setSelectedId(approvalId);
    setReplyingTo(null);
    setComposerError("");
  };

  const handleApprove = (approval: Approval) => {
    approveArtifact(approval.id);
    toast({
      title: "Artifact approved",
      description: `${approval.artifactTitle} ${approval.version} approved for ${getClient(approval.clientId)?.name ?? "client"}. Audit event appended.`,
      tone: "success",
    });
  };

  const openChangesModal = () => {
    setChangesNote(composer);
    setChangesError("");
    setChangesModalOpen(true);
  };

  const confirmChanges = () => {
    if (!selected) return;
    const note = changesNote.trim();
    if (note === "") {
      setChangesError("Add a short note describing the requested changes.");
      return;
    }
    requestChanges(selected.id, note);
    setComposer("");
    setComposerError("");
    setChangesModalOpen(false);
    setChangesNote("");
    setChangesError("");
    focusLatestComment();
    toast({
      title: "Changes requested",
      description: `${selected.artifactTitle} ${selected.version} marked Changes requested and your note posted as an agency comment.`,
      tone: "warning",
    });
  };

  const submitComment = () => {
    if (!selected) return;
    if (composer.trim() === "") {
      setComposerError("Write a comment before posting.");
      return;
    }
    addComment(selected.id, composer);
    setComposer("");
    setComposerError("");
    focusLatestComment();
    toast({
      title: "Comment posted",
      description: `Added to ${selected.artifactTitle} ${selected.version} and appended an audit event.`,
      tone: "success",
    });
  };

  const submitReply = (parentId: string, body: string) => {
    if (!selected) return;
    replyToComment(selected.id, parentId, body);
    focusLatestComment();
    toast({
      title: "Reply posted",
      description: `Threaded reply added to ${selected.artifactTitle} ${selected.version}.`,
      tone: "success",
    });
  };

  const selectedClient = selected ? getClient(selected.clientId) : undefined;
  const selectedThreads = selected ? buildCommentThreads(selected.comments) : [];
  const selectedSubmitter = selected ? state.members.find((member) => member.id === selected.submittedBy) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Workspace · /approvals"
        title="Approval queue"
        description="Client decisions on AI-agency artifacts. Review the live preview, reply in threaded comments and record approve or request-changes decisions that persist with an audit trail."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section aria-label="Approval queue filters and items" className="flex min-w-0 flex-col gap-3">
          <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter queue by status">
              {STATUS_FILTERS.map((entry) => {
                const active = statusFilter === entry.id;
                const count = counts[entry.id];
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(entry.id)}
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 border-2 border-ink px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                      active ? "bg-accent text-accent-ink" : "bg-surface text-fg",
                    )}
                  >
                    {entry.label}
                    <span
                      className={cn(
                        "inline-flex min-w-5 items-center justify-center border-2 border-ink px-1 py-0.5 text-[10px] leading-none",
                        active ? "bg-surface text-fg" : "bg-muted text-fg",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <Input
              id="approvals-search"
              label="Search queue"
              type="search"
              value={query}
              placeholder="Artifact title, version or project…"
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              id="approvals-client"
              label="Client"
              value={clientFilter}
              onChange={(event) => setClientFilter(event.target.value)}
            >
              <option value="all">All clients</option>
              {seedClients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
            <div className="flex items-center justify-between gap-2">
              <p role="status" aria-live="polite" className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                Showing {filtered.length} of {approvals.length} artifacts
              </p>
              {filtersActive ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  leftIcon={<X size={13} strokeWidth={2.5} aria-hidden="true" />}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          </Card>

          {filtered.length === 0 ? (
            <EmptyState
              title="No artifacts match"
              description="No approval items match the current status, client or search term. Clear filters to see all five seeded artifacts."
              icon={Search}
              action={
                <Button variant="primary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <ul
              aria-label="Approval artifacts"
              className="flex max-h-[320px] flex-col gap-3 overflow-y-auto pr-1 xl:max-h-[calc(100vh-260px)]"
            >
              {filtered.map((approval) => {
                const client = getClient(approval.clientId);
                const active = selected?.id === approval.id;
                return (
                  <li key={approval.id}>
                    <button
                      type="button"
                      onClick={() => selectApproval(approval.id)}
                      aria-pressed={active}
                      aria-label={`Open ${approval.artifactTitle} ${approval.version}, ${APPROVAL_STATUS_LABEL[approval.status]}`}
                      className={cn(
                        "flex w-full flex-col gap-2 border-2 border-ink p-3.5 text-left shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                        active ? "bg-muted outline-3 outline-offset-2 outline-ink" : "bg-surface hover:bg-muted",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={client ? CLIENT_TONE[client.accent] : "neutral"}>
                          {client?.name ?? "Client"}
                        </Badge>
                        <Badge tone="outline">{approval.version}</Badge>
                        <span className="ml-auto">
                          <Badge tone={APPROVAL_STATUS_TONE[approval.status]}>
                            {APPROVAL_STATUS_LABEL[approval.status]}
                          </Badge>
                        </span>
                      </div>
                      <p className="text-sm font-bold leading-snug text-fg">{approval.artifactTitle}</p>
                      <p className="font-mono text-[11px] text-soft">
                        Submitted {formatDate(approval.submittedAt)} · Due {formatDate(approval.dueDate)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-label="Artifact preview" className="min-w-0">
          {selected ? (
            <Card className="flex min-w-0 flex-col gap-5">
              <header className="flex flex-col gap-3 border-b-2 border-ink pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={ARTIFACT_TONE[selected.artifactType]}>
                    {ARTIFACT_TYPE_LABEL[selected.artifactType]}
                  </Badge>
                  <Badge tone={selectedClient ? CLIENT_TONE[selectedClient.accent] : "neutral"}>
                    {selectedClient?.name ?? "Client"}
                  </Badge>
                  <Badge tone="outline">{selected.version}</Badge>
                  <Badge tone={APPROVAL_STATUS_TONE[selected.status]}>
                    {APPROVAL_STATUS_LABEL[selected.status]}
                  </Badge>
                  <span className="ml-auto font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                    {selected.id}
                  </span>
                </div>
                <div>
                  <h2 className="font-display text-2xl font-black uppercase leading-tight tracking-tight text-fg sm:text-3xl">
                    {selected.artifactTitle}
                  </h2>
                  <dl className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-soft sm:grid-cols-2 xl:grid-cols-4">
                    <div>
                      <dt className="font-bold uppercase tracking-wide">Project</dt>
                      <dd className="mt-0.5 text-fg">{projectNames[selected.projectId] ?? selected.projectId}</dd>
                    </div>
                    <div>
                      <dt className="font-bold uppercase tracking-wide">Submitted</dt>
                      <dd className="mt-0.5 text-fg">
                        {formatDate(selected.submittedAt)} · {selectedSubmitter?.name ?? "Agency team"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-bold uppercase tracking-wide">Decision due</dt>
                      <dd className="mt-0.5 text-fg">{formatDate(selected.dueDate)}</dd>
                    </div>
                    <div>
                      <dt className="font-bold uppercase tracking-wide">Comments</dt>
                      <dd className="mt-0.5 text-fg">{selected.comments.length} in thread</dd>
                    </div>
                  </dl>
                </div>
              </header>

              {selected.status === "approved" ? (
                <div className="flex items-start gap-3 border-2 border-ink bg-emerald p-3.5 text-accent-ink">
                  <CheckCircle2 size={20} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-display text-sm font-black uppercase tracking-tight">Approved by client</p>
                    <p className="mt-0.5 font-mono text-[11px]">
                      {selected.decidedBy ?? "Client reviewer"} ·{" "}
                      {selected.decidedAt ? formatDateTime(selected.decidedAt) : "decision recorded"}
                    </p>
                  </div>
                </div>
              ) : null}

              {selected.status === "changes_requested" ? (
                <div className="flex items-start gap-3 border-2 border-ink bg-coral p-3.5 text-accent-ink">
                  <PenLine size={20} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-display text-sm font-black uppercase tracking-tight">Changes requested</p>
                    <p className="mt-0.5 font-mono text-[11px]">
                      {selected.decidedBy ?? "Agency"} ·{" "}
                      {selected.decidedAt ? formatDateTime(selected.decidedAt) : "decision recorded"} — revise and
                      re-submit for client review.
                    </p>
                  </div>
                </div>
              ) : null}

              <section aria-labelledby="artifact-preview-heading" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id="artifact-preview-heading"
                    className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft"
                  >
                    Artifact preview
                  </h3>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                    Mock content · rendered from structured seed blocks
                  </span>
                </div>
                <article className="flex flex-col gap-4 border-[3px] border-ink bg-bg p-5 shadow-brutal-md sm:p-6">
                  <p className="inline-flex w-fit items-center border-2 border-ink bg-accent px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent-ink">
                    {selected.preview.eyebrow}
                  </p>
                  <h4 className="max-w-2xl font-display text-2xl font-black uppercase leading-[1.02] tracking-tight text-fg sm:text-3xl">
                    {selected.preview.headline}
                  </h4>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {selected.preview.paragraphs.map((paragraph, index) => (
                      <p key={index} className="text-sm leading-relaxed text-sub">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                  {selected.preview.bullets && selected.preview.bullets.length > 0 ? (
                    <ul className="flex flex-col gap-2 border-2 border-ink bg-surface p-4">
                      {selected.preview.bullets.map((bullet, index) => (
                        <li key={index} className="flex items-start gap-2.5 text-sm leading-relaxed text-fg">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 inline-flex size-3 shrink-0 border-2 border-ink bg-accent"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {selected.preview.stats && selected.preview.stats.length > 0 ? (
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {selected.preview.stats.map((stat) => (
                        <div key={stat.label} className="border-2 border-ink bg-surface p-3 shadow-brutal-sm">
                          <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                            {stat.label}
                          </dt>
                          <dd className="mt-1 font-mono text-2xl font-bold leading-none text-fg">{stat.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {selected.preview.callout ? (
                    <div className="border-2 border-ink bg-amber p-4 text-accent-ink">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">Guardrail callout</p>
                      <p className="mt-1.5 text-sm font-bold leading-relaxed">{selected.preview.callout}</p>
                    </div>
                  ) : null}
                  {selected.preview.cta ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex h-11 items-center border-2 border-ink bg-accent px-4 font-mono text-xs font-bold uppercase tracking-wide text-accent-ink">
                        {selected.preview.cta}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wide text-soft">
                        Preview only — CTA is part of the artifact copy
                      </span>
                    </div>
                  ) : null}
                </article>
              </section>

              <section aria-labelledby="feedback-thread-heading" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id="feedback-thread-heading"
                    className="inline-flex items-center gap-2 font-display text-lg font-black uppercase tracking-tight text-fg"
                  >
                    <MessageSquare size={18} strokeWidth={2.5} aria-hidden="true" />
                    Feedback thread
                  </h3>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                    {selected.comments.length} comments
                  </span>
                </div>

                <div ref={threadRef}>
                  {selectedThreads.length === 0 ? (
                    <div className="border-2 border-dashed border-ink bg-muted p-5 text-center">
                      <p className="font-display text-sm font-black uppercase tracking-tight text-fg">
                        No feedback yet
                      </p>
                      <p className="mt-1 text-sm text-sub">
                        Start the thread below. Client reviewers will see your comment when they open this artifact.
                      </p>
                    </div>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {selectedThreads.map((thread) => (
                        <CommentItem
                          key={thread.comment.id}
                          comment={thread.comment}
                          replies={thread.replies}
                          replyingTo={replyingTo}
                          onStartReply={(commentId) => setReplyingTo(commentId)}
                          onCancelReply={() => setReplyingTo(null)}
                          onReplySubmit={submitReply}
                        />
                      ))}
                    </ul>
                  )}
                </div>

                <form
                  className="flex flex-col gap-3 border-2 border-ink bg-muted p-4"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitComment();
                  }}
                >
                  <Textarea
                    ref={composerRef}
                    id="approval-composer"
                    label="Post a comment"
                    value={composer}
                    rows={3}
                    error={composerError}
                    hint="Comments are stored in workspace state and append an approval.comment_added audit event."
                    placeholder="Share a note with the client reviewer and delivery team…"
                    onChange={(event) => setComposer(event.target.value)}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      leftIcon={<Send size={14} strokeWidth={2.5} aria-hidden="true" />}
                    >
                      Post comment
                    </Button>
                    <span className="font-mono text-[10px] uppercase tracking-wide text-soft">
                      Replying as Maya Okafor · Owner
                    </span>
                  </div>
                </form>
              </section>

              <footer className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-ink bg-surface px-4 py-3 sm:-mx-5 sm:px-5">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                  {selected.status === "pending"
                    ? "Decision required · applies immediately"
                    : selected.status === "approved"
                      ? "Approved · comments still open"
                      : "Changes requested · comments still open"}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="danger"
                    size="md"
                    disabled={selected.status === "approved"}
                    onClick={openChangesModal}
                    leftIcon={<PenLine size={15} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Request changes
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    disabled={selected.status === "approved"}
                    onClick={() => handleApprove(selected)}
                    leftIcon={<Check size={16} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Approve
                  </Button>
                </div>
              </footer>
            </Card>
          ) : (
            <EmptyState
              title="No artifact selected"
              description="Choose an artifact from the queue to preview it and leave feedback."
              icon={SquareCheckBig}
            />
          )}
        </section>
      </div>

      <Modal
        open={changesModalOpen}
        onClose={() => {
          setChangesModalOpen(false);
          setChangesError("");
        }}
        title="Request changes"
        description={
          selected
            ? `${selected.artifactTitle} ${selected.version} will be marked Changes requested and your note posts as an agency redline comment.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setChangesModalOpen(false);
                setChangesError("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmChanges}
              leftIcon={<ArrowUpRight size={15} strokeWidth={2.5} aria-hidden="true" />}
            >
              Confirm request changes
            </Button>
          </>
        }
      >
        <form
          className="flex flex-col gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            confirmChanges();
          }}
        >
          <Textarea
            id="approval-changes-note"
            label="Redline note"
            required
            rows={4}
            value={changesNote}
            error={changesError}
            hint="Defaults to whatever you typed in the comment composer. A non-empty note is required."
            placeholder="Explain what needs to change before re-submission…"
            onChange={(event) => setChangesNote(event.target.value)}
          />
        </form>
      </Modal>
    </>
  );
}
