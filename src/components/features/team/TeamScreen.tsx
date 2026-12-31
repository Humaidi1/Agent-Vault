"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  KeyRound,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserX,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { useAppState } from "@/providers/AppStateProvider";
import { PERMISSION_MATRIX, seedClients } from "@/data/projects";
import { getClient, getTeamStats } from "@/data/selectors";
import { formatDate, formatDateTime } from "@/lib/format";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import {
  CLIENT_TONE,
  MEMBER_ROLE_LABEL,
  MEMBER_ROLE_TONE,
} from "@/lib/status";
import type { ApiKey, ApiScope, InviteMemberInput, Member, MemberRole } from "@/types";

const INVITABLE_ROLES: Array<Exclude<MemberRole, "owner">> = ["admin", "strategist", "designer", "client_viewer"];

const ROLE_COLUMNS: MemberRole[] = ["owner", "admin", "strategist", "designer", "client_viewer"];

const API_SCOPES: ApiScope[] = ["read:usage", "read:projects", "write:approvals", "read:invoices", "read:audit"];

const SCOPE_HINTS: Record<ApiScope, string> = {
  "read:usage": "Read run ledger and token aggregates",
  "read:projects": "Read projects, deliverables and milestones",
  "write:approvals": "Post approval comments and decisions",
  "read:invoices": "Read invoice status and totals",
  "read:audit": "Read the workspace audit trail",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StatCard({
  label,
  value,
  context,
  icon: Icon,
}: {
  label: string;
  value: string;
  context: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
        <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-accent text-accent-ink shadow-brutal-sm">
          <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
        </span>
      </div>
      <div>
        <p className="font-mono text-3xl font-bold leading-none tracking-tight text-fg">{value}</p>
        <p className="mt-2 text-xs leading-relaxed text-soft">{context}</p>
      </div>
    </Card>
  );
}

function InviteMemberModal({
  open,
  onClose,
  members,
  onInvited,
}: {
  open: boolean;
  onClose: () => void;
  members: readonly Member[];
  onInvited: (input: InviteMemberInput) => boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Exclude<MemberRole, "owner"> | "">("");
  const [clientId, setClientId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const reset = () => {
    setName("");
    setEmail("");
    setRole("");
    setClientId("");
    setErrors({});
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = () => {
    const next: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) next.name = "Enter a name with at least 2 characters.";
    if (!EMAIL_PATTERN.test(trimmedEmail)) next.email = "Enter a valid work email address.";
    else if (members.some((member) => member.email.toLowerCase() === trimmedEmail)) {
      next.email = "That email already belongs to a workspace member or pending invite.";
    }
    if (!role) next.role = "Choose a role.";
    if (role === "client_viewer" && !clientId) next.clientId = "Select the client org this viewer belongs to.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    if (!role) return;
    const ok = onInvited({
      name: trimmedName,
      email: trimmedEmail,
      role,
      ...(role === "client_viewer" ? { clientId } : {}),
    });
    if (ok) close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Invite member"
      description="Invite is simulated — no email is sent. The invite is stored as Pending in local workspace state."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="invite-member-form"
            variant="primary"
            leftIcon={<UserPlus size={16} strokeWidth={2.5} aria-hidden="true" />}
          >
            Send invite
          </Button>
        </>
      }
    >
      <form
        id="invite-member-form"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="sm:col-span-2">
          <Input
            id="invite-name"
            label="Full name"
            required
            value={name}
            error={errors.name}
            placeholder="e.g. Naomi Chen"
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Input
            id="invite-email"
            label="Work email"
            type="email"
            required
            value={email}
            error={errors.email}
            placeholder="name@northbeam.studio"
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <Select
          id="invite-role"
          label="Role"
          required
          value={role}
          error={errors.role}
          onChange={(event) => {
            const nextRole = event.target.value as Exclude<MemberRole, "owner"> | "";
            setRole(nextRole);
            if (nextRole !== "client_viewer") setClientId("");
          }}
        >
          <option value="">Select a role…</option>
          {INVITABLE_ROLES.map((entry) => (
            <option key={entry} value={entry}>
              {MEMBER_ROLE_LABEL[entry]}
            </option>
          ))}
        </Select>
        {role === "client_viewer" ? (
          <Select
            id="invite-client"
            label="Client org"
            required
            value={clientId}
            error={errors.clientId}
            onChange={(event) => setClientId(event.target.value)}
          >
            <option value="">Select client org…</option>
            {seedClients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </Select>
        ) : (
          <div className="flex items-end">
            <p className="w-full border-2 border-ink bg-muted px-3 py-2.5 font-mono text-[11px] leading-relaxed text-sub">
              Agency roles get workspace access. Client Viewer seats are scoped to one client org.
            </p>
          </div>
        )}
        <p className="sm:col-span-2 border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-sub">
          Demo note: the invite is stored in this browser only. No email is sent and no account is created.
        </p>
      </form>
    </Modal>
  );
}

function CreateKeyModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: { label: string; scopes: ApiScope[] }) => { rawKey: string; masked: string; label: string };
}) {
  const { toast } = useAppState();
  const [label, setLabel] = useState("");
  const [scopes, setScopes] = useState<ApiScope[]>(["read:usage"]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<{ rawKey: string; masked: string; label: string } | null>(null);

  const close = () => {
    setLabel("");
    setScopes(["read:usage"]);
    setErrors({});
    setCreated(null);
    onClose();
  };

  const toggleScope = (scope: ApiScope) => {
    setScopes((current) => (current.includes(scope) ? current.filter((entry) => entry !== scope) : [...current, scope]));
  };

  const submit = () => {
    const next: Record<string, string> = {};
    const trimmed = label.trim();
    if (trimmed.length < 3 || trimmed.length > 40) next.label = "Label must be between 3 and 40 characters.";
    if (scopes.length === 0) next.scopes = "Select at least one scope.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const result = onCreate({ label: trimmed, scopes });
    setCreated(result);
  };

  const copyRaw = async () => {
    if (!created) return;
    const ok = await copyText(created.rawKey);
    if (ok) {
      toast({ title: "API key copied", description: "The raw demo key is on your clipboard. Store it safely.", tone: "success" });
    } else {
      toast({
        title: "Clipboard unavailable",
        description: "Copy the key manually from the field before closing this dialog.",
        tone: "error",
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={created ? "API key created" : "Create API key"}
      description={
        created
          ? "This key is shown once. Store it safely. Only the masked form is saved in workspace state."
          : "Scoped keys are generated in your browser for this demo. No raw key is ever persisted or sent anywhere."
      }
      footer={
        created ? (
          <>
            <Button variant="primary" onClick={close}>
              Done
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-key-form"
              variant="primary"
              leftIcon={<KeyRound size={16} strokeWidth={2.5} aria-hidden="true" />}
            >
              Generate key
            </Button>
          </>
        )
      }
    >
      {created ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 border-2 border-ink bg-amber p-3.5 text-accent-ink">
            <ShieldCheck size={20} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p className="text-sm font-bold leading-relaxed">
              This key is shown once. Store it safely. Closing this dialog discards the raw key — only the masked form
              ({created.masked}) remains in the workspace list.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-soft">
              {created.label} · raw demo key
            </p>
            <div className="flex flex-wrap items-stretch gap-2">
              <code className="min-w-0 flex-1 break-all border-2 border-ink bg-muted px-3 py-2.5 font-mono text-xs font-bold text-fg">
                {created.rawKey}
              </code>
              <Button
                variant="secondary"
                onClick={copyRaw}
                leftIcon={<Copy size={15} strokeWidth={2.5} aria-hidden="true" />}
              >
                Copy key
              </Button>
            </div>
          </div>
          <p className="border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-sub">
            Demo only: this key is fake and cannot authenticate against any service. Workspace state stores only the
            masked value and last four characters.
          </p>
        </div>
      ) : (
        <form
          id="create-key-form"
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Input
            id="create-key-label"
            label="Key label"
            required
            value={label}
            error={errors.label}
            placeholder="e.g. Reporting pipeline"
            maxLength={40}
            hint="3–40 characters. Shown in the key list and audit log."
            onChange={(event) => setLabel(event.target.value)}
          />
          <fieldset className="flex flex-col gap-2 border-2 border-ink bg-muted p-3">
            <legend className="px-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">
              Scopes
            </legend>
            {errors.scopes ? (
              <p role="alert" className="border-2 border-ink bg-coral px-2 py-1 font-mono text-xs font-bold text-accent-ink">
                {errors.scopes}
              </p>
            ) : null}
            <ul className="flex flex-col gap-2">
              {API_SCOPES.map((scope) => {
                const boxId = `create-key-scope-${scope.replace(/[^a-z]/g, "-")}`;
                return (
                  <li key={scope}>
                    <Checkbox
                      id={boxId}
                      checked={scopes.includes(scope)}
                      onChange={() => toggleScope(scope)}
                      label={<span className="font-mono">{scope}</span>}
                      description={SCOPE_HINTS[scope]}
                    />
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </form>
      )}
    </Modal>
  );
}

export function TeamScreen() {
  const { state, inviteMember, revokeInvite, createApiKey, revokeApiKey, toast } = useAppState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteParam = searchParams.get("invite");

  const [memberQuery, setMemberQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(() => inviteParam === "1");
  const [revokeMemberId, setRevokeMemberId] = useState<string | null>(null);
  const [revokeKeyId, setRevokeKeyId] = useState<string | null>(null);
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  const closeInvite = () => {
    setInviteOpen(false);
    if (inviteParam === "1") router.replace("/team", { scroll: false });
  };

  const stats = getTeamStats(state.members);
  const search = memberQuery.trim().toLowerCase();
  const filteredMembers = useMemo(
    () =>
      state.members
        .filter((member) => {
          if (!search) return true;
          return `${member.name} ${member.email}`.toLowerCase().includes(search);
        })
        .sort((a, b) => {
          const aInvited = a.status === "invited" ? 0 : 1;
          const bInvited = b.status === "invited" ? 0 : 1;
          return aInvited - bInvited || a.name.localeCompare(b.name);
        }),
    [state.members, search],
  );

  const handleInvite = (input: InviteMemberInput): boolean => {
    const email = input.email.trim().toLowerCase();
    if (state.members.some((member) => member.email.toLowerCase() === email)) return false;
    inviteMember(input);
    toast({
      title: "Invite created (simulated)",
      description: `${input.name} added as ${MEMBER_ROLE_LABEL[input.role]}. No email was sent.`,
      tone: "success",
    });
    return true;
  };

  const confirmRevokeInvite = (member: Member) => {
    revokeInvite(member.id);
    setRevokeMemberId(null);
    toast({
      title: "Invite revoked",
      description: `${member.name} (${member.email}) was removed from pending invites.`,
      tone: "warning",
    });
  };

  const handleCreateKey = (input: { label: string; scopes: ApiScope[] }): { rawKey: string; masked: string; label: string } => {
    const { key, rawKey } = createApiKey(input);
    toast({
      title: "API key created",
      description: `${key.label} is active with ${key.scopes.length} scope${key.scopes.length === 1 ? "" : "s"}. Raw key shown once.`,
      tone: "success",
    });
    return { rawKey, masked: key.masked, label: key.label };
  };

  const confirmRevokeKey = (key: ApiKey) => {
    revokeApiKey(key.id);
    setRevokeKeyId(null);
    toast({
      title: "API key revoked",
      description: `${key.label} (…${key.last4}) can no longer authenticate. Audit event appended.`,
      tone: "warning",
    });
  };

  const activeKeys = state.apiKeys.filter((key) => key.status === "active").length;
  const revokedKeys = state.apiKeys.filter((key) => key.status === "revoked").length;

  const memberColumns: Array<DataTableColumn<Member>> = [
    {
      key: "member",
      header: "Member",
      sortValue: (member) => member.name.toLowerCase(),
      render: (member) => (
        <div className="flex items-center gap-3">
          <Avatar
            name={member.name}
            size="md"
            tone={member.role === "owner" ? "lime" : member.type === "client" ? "cyan" : "muted"}
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-fg">{member.name}</p>
            <p className="mt-0.5 font-mono text-[11px] text-soft">{member.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortValue: (member) => MEMBER_ROLE_LABEL[member.role],
      render: (member) => <Badge tone={MEMBER_ROLE_TONE[member.role]}>{MEMBER_ROLE_LABEL[member.role]}</Badge>,
    },
    {
      key: "type",
      header: "Type",
      sortValue: (member) => {
        const client = member.clientId ? getClient(member.clientId) : undefined;
        return `${member.type} ${client?.name ?? ""}`;
      },
      render: (member) => {
        const client = member.clientId ? getClient(member.clientId) : undefined;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
              {member.type === "client" ? "Client" : "Agency"}
            </span>
            {client ? <Badge tone={CLIENT_TONE[client.accent]}>{client.name}</Badge> : null}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      sortValue: (member) => member.status,
      render: (member) => (
        <Badge tone={member.status === "active" ? "emerald" : "amber"}>
          {member.status === "active" ? "Active" : "Invited"}
        </Badge>
      ),
    },
    {
      key: "lastActive",
      header: "Last active",
      sortValue: (member) => member.lastActive ?? "",
      render: (member) => (
        <span className="whitespace-nowrap font-mono text-[11px] text-sub">
          {member.lastActive ? formatDateTime(member.lastActive) : "Never — invite pending"}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (member) => {
        const confirming = revokeMemberId === member.id;
        return member.status === "invited" ? (
          confirming ? (
            <div className="inline-flex flex-wrap items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setRevokeMemberId(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => confirmRevokeInvite(member)}
                leftIcon={<UserX size={14} strokeWidth={2.5} aria-hidden="true" />}
              >
                Confirm revoke
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRevokeMemberId(member.id)}
              leftIcon={<UserX size={14} strokeWidth={2.5} aria-hidden="true" />}
              aria-label={`Revoke invite for ${member.name}`}
            >
              Revoke invite
            </Button>
          )
        ) : (
          <span className="font-mono text-[11px] text-soft">Seat active</span>
        );
      },
    },
  ];


  return (
    <>
      <PageHeader
        eyebrow="Admin · /team"
        title="Team, seats & scoped keys"
        description="Agency teammates, client viewer seats and masked API keys for the Northbeam AI Studio workspace. Invites and key generation are simulated in this browser."
        actions={
          <Button
            variant="primary"
            onClick={() => setInviteOpen(true)}
            leftIcon={<UserPlus size={16} strokeWidth={2.5} aria-hidden="true" />}
          >
            Invite member
          </Button>
        }
      />

      <section aria-label="Team summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total members"
          value={String(stats.total)}
          context="Active and pending seats in this workspace"
          icon={Users}
        />
        <StatCard
          label="Agency team"
          value={String(stats.agency)}
          context="Active internal seats across strategy and design"
          icon={ShieldCheck}
        />
        <StatCard
          label="Client viewers"
          value={String(stats.clientSeats)}
          context="Active client org seats with review access"
          icon={Users}
        />
        <StatCard
          label="Pending invites"
          value={String(stats.invited)}
          context="Simulated invites awaiting acceptance"
          icon={UserPlus}
        />
      </section>

      <section aria-labelledby="members-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="members-heading" className="font-display text-xl font-black uppercase tracking-tight text-fg sm:text-2xl">
              Members
            </h2>
            <p className="mt-1 text-sm text-sub">Search by name or email. Pending invites can be revoked inline.</p>
          </div>
          <div className="w-full sm:w-72">
            <Input
              id="team-search"
              label="Search members"
              type="search"
              value={memberQuery}
              placeholder="Name or email…"
              onChange={(event) => setMemberQuery(event.target.value)}
            />
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <EmptyState
            title="No members match"
            description={`No member name or email contains “${memberQuery.trim()}”. Clear the search to bring everyone back.`}
            icon={Search}
            action={
              <Button variant="primary" onClick={() => setMemberQuery("")}>
                Clear search
              </Button>
            }
          />
        ) : (
          <DataTable<Member>
            ariaLabel="Workspace members"
            rows={filteredMembers}
            rowKey={(member) => member.id}
            tableClassName="min-w-[900px]"
            columns={memberColumns}
          />

        )}
      </section>

      <section aria-labelledby="matrix-heading" className="flex flex-col gap-4">
        <div>
          <h2 id="matrix-heading" className="font-display text-xl font-black uppercase tracking-tight text-fg sm:text-2xl">
            Role permissions matrix
          </h2>
          <p className="mt-1 text-sm text-sub">
            Reference documentation for what each seat can do. This demo always signs you in as the Owner, so the matrix
            is informational rather than an access gate.
          </p>
        </div>
        <TableWrap label="Role permissions matrix" tableClassName="min-w-[720px]">
          <THead>
            <tr>
              <TH>Permission</TH>
              {ROLE_COLUMNS.map((role) => (
                <TH key={role} align="center">
                  {MEMBER_ROLE_LABEL[role]}
                </TH>
              ))}
            </tr>
          </THead>
          <TBody>
            {PERMISSION_MATRIX.map((row) => (
              <TR key={row.permission}>
                <TD>
                  <span className="text-xs font-bold text-fg">{row.permission}</span>
                </TD>
                {ROLE_COLUMNS.map((role) => {
                  const allowed = row.roles[role];
                  return (
                    <TD key={role} align="center">
                      <span
                        className={cn(
                          "inline-flex size-8 items-center justify-center border-2 border-ink",
                          allowed ? "bg-emerald text-accent-ink" : "bg-muted text-soft",
                        )}
                      >
                        {allowed ? (
                          <Check size={16} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Minus size={16} strokeWidth={3} aria-hidden="true" />
                        )}
                        <span className="sr-only">{allowed ? "Allowed" : "Not allowed"}</span>
                      </span>
                    </TD>
                  );
                })}
              </TR>
            ))}
          </TBody>
        </TableWrap>
        <p className="inline-flex flex-wrap items-center gap-4 font-mono text-[11px] text-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-5 items-center justify-center border-2 border-ink bg-emerald text-accent-ink">
              <Check size={12} strokeWidth={3} aria-hidden="true" />
            </span>
            Allowed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-5 items-center justify-center border-2 border-ink bg-muted text-soft">
              <Minus size={12} strokeWidth={3} aria-hidden="true" />
            </span>
            Not allowed
          </span>
        </p>
      </section>

      <section aria-labelledby="keys-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="keys-heading" className="font-display text-xl font-black uppercase tracking-tight text-fg sm:text-2xl">
              Scoped API keys
            </h2>
            <p className="mt-1 text-sm text-sub">
              {activeKeys} active · {revokedKeys} revoked. Keys are masked after creation — raw values are never stored
              in workspace state or the audit log.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => setKeyModalOpen(true)}
            leftIcon={<Plus size={16} strokeWidth={2.5} aria-hidden="true" />}
          >
            Create key
          </Button>
        </div>

        <TableWrap label="Scoped API keys" tableClassName="min-w-[980px]">
          <THead>
            <tr>
              <TH>Label</TH>
              <TH>Masked key</TH>
              <TH>Scopes</TH>
              <TH>Created</TH>
              <TH>Last used</TH>
              <TH>Status</TH>
              <TH align="right">Action</TH>
            </tr>
          </THead>
          <TBody>
            {state.apiKeys.map((key) => {
              const confirming = revokeKeyId === key.id;
              return (
                <TR key={key.id}>
                  <TD>
                    <p className="text-sm font-bold text-fg">{key.label}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-soft">{key.id}</p>
                  </TD>
                  <TD>
                    <code className="whitespace-nowrap border-2 border-ink bg-muted px-2 py-1 font-mono text-[11px] font-bold text-fg">
                      {key.masked}
                    </code>
                  </TD>
                  <TD>
                    <div className="flex max-w-64 flex-wrap gap-1">
                      {key.scopes.map((scope) => (
                        <Badge key={scope} tone="outline">
                          {scope}
                        </Badge>
                      ))}
                    </div>
                  </TD>
                  <TD>
                    <span className="whitespace-nowrap font-mono text-[11px] text-sub">{formatDate(key.createdAt)}</span>
                  </TD>
                  <TD>
                    <span className="whitespace-nowrap font-mono text-[11px] text-sub">
                      {key.lastUsedAt ? formatDateTime(key.lastUsedAt) : "Never"}
                    </span>
                  </TD>
                  <TD>
                    <Badge tone={key.status === "active" ? "emerald" : "coral"}>
                      {key.status === "active" ? "Active" : "Revoked"}
                    </Badge>
                  </TD>
                  <TD align="right">
                    {key.status === "active" ? (
                      confirming ? (
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => setRevokeKeyId(null)}>
                            Cancel
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => confirmRevokeKey(key)}
                            leftIcon={<Trash2 size={14} strokeWidth={2.5} aria-hidden="true" />}
                          >
                            Confirm revoke
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setRevokeKeyId(key.id)}
                          leftIcon={<Trash2 size={14} strokeWidth={2.5} aria-hidden="true" />}
                          aria-label={`Revoke API key ${key.label}`}
                        >
                          Revoke
                        </Button>
                      )
                    ) : (
                      <span className="font-mono text-[11px] text-soft">
                        Revoked {key.revokedAt ? formatDate(key.revokedAt) : ""}
                      </span>
                    )}
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </TableWrap>
        <p className="font-mono text-[11px] leading-relaxed text-soft">
          Copy is only available in the one-time success panel right after creation because only the masked value
          (<code className="font-bold">av_live_••••••••••••last4</code>) is persisted.
        </p>
      </section>

      <InviteMemberModal
        open={inviteOpen}
        onClose={closeInvite}
        members={state.members}
        onInvited={handleInvite}
      />
      <CreateKeyModal open={keyModalOpen} onClose={() => setKeyModalOpen(false)} onCreate={handleCreateKey} />
    </>
  );
}
