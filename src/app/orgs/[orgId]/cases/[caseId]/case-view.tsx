"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import useSWR, { mutate } from "swr";
import { CustomFieldInputs, useCustomFields } from "@/components/cases/fields";
import { ConfirmDialog, useAction, useToast } from "@/components/feedback";
import { Markdown } from "@/components/markdown";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Dialog,
  Input,
  Select,
  Spinner,
  TagInput,
  Tabs,
  Textarea,
  cx,
} from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useCaseSettings, useContacts, usePaged, useTeams } from "@/lib/api/hooks";
import type {
  AiSuggestion,
  Attachment,
  Case,
  CaseLink,
  HistoryEntry,
  Message,
  Page,
} from "@/lib/api/types";
import { CHANNEL_LABELS } from "@/lib/api/types";
import { dateTime, timeAgo } from "@/lib/format";
import { useMemberName, useOrg } from "@/lib/org-context";
import { LG, useMediaQuery } from "@/lib/use-media-query";

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function CaseView() {
  const { caseId } = useParams<{ caseId: string }>();
  const { orgId } = useOrg();
  const base = `${org(orgId)}/cases/${caseId}`;
  const kase = useApi<Case>(base, "case");
  const [deletedUntil, setDeletedUntil] = useState<string | null>(null);

  useEffect(() => {
    if (kase.data) document.title = `#${kase.data.number} ${kase.data.subject} · Ultrivly`;
  }, [kase.data]);

  const back = (
    <Link href={`/orgs/${orgId}/cases`} className="text-muted hover:text-foreground">
      ← Cases
    </Link>
  );

  if (deletedUntil) return <DeletedCase base={base} purgeAfter={deletedUntil} onRestored={() => { setDeletedUntil(null); kase.mutate(); }} back={back} />;

  if (kase.error) {
    return (
      <div className="flex flex-col gap-4 px-4 py-5 sm:px-6">
        {back}
        <Alert>{kase.error.status === 404 ? "This case doesn’t exist, or you can’t see it." : kase.error.message}</Alert>
      </div>
    );
  }
  if (!kase.data) return <div className="px-4 py-5 sm:px-6"><Spinner /></div>;

  return <CaseDetail c={kase.data} base={base} back={back} onDeleted={setDeletedUntil} />;
}

function DeletedCase({ base, purgeAfter, onRestored, back }: { base: string; purgeAfter: string; onRestored: () => void; back: ReactNode }) {
  const { busy, run } = useAction();
  return (
    <div className="flex max-w-xl flex-col gap-4 px-4 py-5 sm:px-6">
      {back}
      <Alert tone="warning">
        This case was deleted. It will be removed permanently after {dateTime(purgeAfter)}.
      </Alert>
      <div>
        <Button disabled={busy} onClick={() => run(async () => { await http.post(`${base}/restore`); onRestored(); }, "Case restored")}>
          Restore case
        </Button>
      </div>
    </div>
  );
}

function CaseDetail({ c, base, back, onDeleted }: { c: Case; base: string; back: ReactNode; onDeleted: (purgeAfter: string) => void }) {
  const [tab, setTab] = useState<"conversation" | "activity" | "details">("conversation");
  const [editingSubject, setEditingSubject] = useState(false);
  const [subject, setSubject] = useState(c.subject);
  const toast = useToast();
  // The details tab exists only while the side panel is hidden, so on a wide
  // screen (say, after rotating a tablet) it means the conversation.
  const wide = useMediaQuery(LG);
  const shown = wide && tab === "details" ? "conversation" : tab;

  async function update(changes: Partial<Record<keyof Case, unknown>>) {
    try {
      const { case: updated } = await http.patch<{ case: Case }>(base, changes);
      await mutate(base, updated, { revalidate: false });
      mutate(`${base}/history`);
      return true;
    } catch (e) {
      toast.error(e);
      return false;
    }
  }

  return (
    <div className="flex flex-col lg:min-h-dvh lg:flex-row">
      <div className="min-w-0 px-4 py-5 sm:px-6 lg:flex-1">
        {back}
        <div className="mt-3 flex items-start gap-2">
          <span className="mt-0.5 font-mono text-base text-muted">#{c.number}</span>
          {editingSubject ? (
            <form
              className="flex min-w-0 flex-1 flex-wrap gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await update({ subject })) setEditingSubject(false);
              }}
            >
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full text-base sm:w-auto sm:flex-1" autoFocus />
              <Button type="submit">Save</Button>
              <Button variant="ghost" onClick={() => { setSubject(c.subject); setEditingSubject(false); }}>Cancel</Button>
            </form>
          ) : (
            <h1 className="group min-w-0 flex-1 break-words text-xl font-semibold tracking-tight">
              {c.subject}{" "}
              <button onClick={() => setEditingSubject(true)} className="ml-1 text-sm font-normal text-muted opacity-0 hover:text-foreground group-hover:opacity-100 focus:opacity-100 pointer-coarse:px-2 pointer-coarse:py-1 pointer-coarse:opacity-100">
                Edit
              </button>
            </h1>
          )}
        </div>
        {c.requester_unverified && (
          <div className="mt-3">
            <Alert tone="warning">The requester typed their email into the chat widget. It hasn’t been verified, so don’t share account details until you’ve confirmed who they are.</Alert>
          </div>
        )}

        <div className="mt-5">
          <Tabs
            value={shown}
            onChange={setTab}
            tabs={[
              { value: "conversation", label: "Conversation" },
              { value: "activity", label: "Activity" },
              { value: "details", label: "Details", className: "lg:hidden" },
            ]}
          />
        </div>
        {shown === "activity" ? (
          <Activity base={base} />
        ) : (
          // Stays mounted behind the details tab so a half-written reply isn't lost.
          <div className={cx(shown === "details" && "hidden")}>
            <Conversation c={c} base={base} />
          </div>
        )}
      </div>

      <aside
        className={cx(
          "px-4 pb-8 sm:px-6 lg:block lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-border lg:bg-surface lg:p-5",
          shown !== "details" && "hidden",
        )}
      >
        {/* Keyed on updated_at so local edits reset whenever the case changes. */}
        <Properties key={c.updated_at} c={c} base={base} update={update} onDeleted={onDeleted} />
      </aside>
    </div>
  );
}

// Conversation

function Conversation({ c, base }: { c: Case; base: string }) {
  const messages = useApi<Message[]>(`${base}/messages`, "messages");
  const attachments = useApi<Attachment[]>(`${base}/attachments`, "attachments");
  const byMessage = new Map<string, Attachment[]>();
  for (const a of attachments.data ?? []) {
    if (!a.message_id) continue;
    byMessage.set(a.message_id, [...(byMessage.get(a.message_id) ?? []), a]);
  }

  return (
    <div className="mt-5 flex flex-col gap-4">
      <article className="rounded-lg border border-border bg-surface p-4">
        <p className="mb-2 text-xs text-muted">Description · {dateTime(c.created_at)}</p>
        {c.description ? <p className="whitespace-pre-wrap break-words">{c.description}</p> : <p className="text-muted">No description</p>}
      </article>
      {messages.error && <Alert>{messages.error.message}</Alert>}
      {!messages.data && !messages.error && <Spinner label="Loading conversation" />}
      {messages.data?.map((m) => <MessageItem key={m.id} m={m} attachments={byMessage.get(m.id) ?? []} />)}
      <Composer c={c} base={base} />
    </div>
  );
}

function MessageItem({ m, attachments }: { m: Message; attachments: Attachment[] }) {
  const { orgId } = useOrg();
  const internal = m.visibility === "internal";
  const fromRequester = m.author_kind === "contact";
  return (
    <article
      className={cx(
        "rounded-lg border p-4",
        internal ? "border-amber-500/30 bg-amber-500/5" : fromRequester ? "border-border bg-surface" : "border-accent/20 bg-accent-soft/40",
      )}
    >
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="min-w-0 break-words font-medium">
          {m.author_name ?? (m.author_kind === "system" ? "Ultrivly" : m.author_kind === "workflow" ? "Workflow" : "Unknown")}
          {internal && <span className="ml-2 text-xs font-normal text-amber-700 dark:text-amber-400">Internal note</span>}
          {/* Agents' messages are all recorded as API-sourced, so only the requester's channel is informative. */}
          {fromRequester && m.source_channel && m.source_channel !== "web" && (
            <span className="ml-2 text-xs font-normal text-muted">via {CHANNEL_LABELS[m.source_channel] ?? m.source_channel}</span>
          )}
        </p>
        <time dateTime={m.created_at} title={dateTime(m.created_at)} className="shrink-0 text-xs text-muted">
          {timeAgo(m.created_at)}
        </time>
      </div>
      {m.body_format === "markdown" ? <Markdown>{m.body}</Markdown> : <p className="whitespace-pre-wrap break-words">{m.body}</p>}
      {attachments.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {attachments.map((a) => (
            <li key={a.id}>
              <a
                href={`${org(orgId)}/attachments/${a.id}`}
                className="inline-flex items-center gap-1.5 break-all rounded-md border border-border bg-surface px-2 py-1 text-xs hover:bg-hover pointer-coarse:py-2"
              >
                📎 {a.file_name} <span className="shrink-0 text-muted">{formatBytes(a.size_bytes)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function Composer({ c, base }: { c: Case; base: string }) {
  const { orgId } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const ai = useApi<{ enabled: boolean; features: string[] }>(`${org(orgId)}/ai`, "ai", { shouldRetryOnError: false }).data;
  const [visibility, setVisibility] = useState<"public" | "internal">("public");
  const [body, setBody] = useState("");
  const [markdown, setMarkdown] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [statusAfter, setStatusAfter] = useState("");
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const toast = useToast();

  async function send() {
    if (!body.trim()) return;
    setBusy(true);
    try {
      const { message } = await http.post<{ message: Message }>(`${base}/messages`, {
        visibility,
        body,
        body_format: markdown ? "markdown" : "text",
      });
      for (const file of files) {
        await http.upload(`${base}/attachments`, file, { file_name: file.name, message_id: message.id });
      }
      if (statusAfter) await http.patch(base, { status: statusAfter });
      setBody("");
      setFiles([]);
      setStatusAfter("");
      await Promise.all([mutate(`${base}/messages`), mutate(`${base}/attachments`), mutate(base), mutate(`${base}/history`)]);
      toast.success(visibility === "public" ? "Reply sent" : "Note added");
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  }

  async function draft() {
    setDrafting(true);
    try {
      const { suggestion } = await http.post<{ suggestion: AiSuggestion }>(`${org(orgId)}/cases/${c.id}/assist`, { task: "reply_draft" });
      setVisibility("public");
      setBody(suggestion.text);
    } catch (e) {
      toast.error(e);
    } finally {
      setDrafting(false);
    }
  }

  return (
    <div className={cx("rounded-lg border bg-surface", visibility === "internal" ? "border-amber-500/40" : "border-border")}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-border px-3 pt-2">
        <Tabs
          value={visibility}
          onChange={setVisibility}
          tabs={[
            { value: "public", label: "Reply to requester" },
            { value: "internal", label: "Internal note" },
          ]}
        />
        {ai?.enabled && ai.features.includes("reply_draft") && (
          <Button size="sm" variant="ghost" disabled={drafting} onClick={draft}>
            {drafting ? "Drafting…" : "✦ Draft reply"}
          </Button>
        )}
      </div>
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
        }}
        placeholder={visibility === "public" ? "Write a reply. The requester will receive it." : "Only your team can see internal notes."}
        rows={5}
        className="w-full rounded-none border-0 focus:border-0"
        aria-label="Message"
      />
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-3 pb-2">
          {files.map((f, i) => (
            <li key={i} className="inline-flex items-center gap-1 break-all rounded bg-hover px-2 py-0.5 text-xs">
              {f.name} <span className="text-muted">{formatBytes(f.size)}</span>
              <button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="text-muted hover:text-foreground pointer-coarse:px-2 pointer-coarse:py-1 pointer-coarse:text-base">×</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2">
        <div className="flex items-center gap-3">
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              const tooBig = picked.find((f) => f.size > 25 * 1024 * 1024);
              if (tooBig) toast.error(new Error(`${tooBig.name} is over the 25 MB limit.`));
              setFiles([...files, ...picked.filter((f) => f.size <= 25 * 1024 * 1024)]);
              e.target.value = "";
            }}
          />
          <Button size="sm" variant="ghost" onClick={() => fileInput.current?.click()}>Attach files</Button>
          <Checkbox label="Markdown" checked={markdown} onChange={(e) => setMarkdown(e.target.checked)} />
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Select value={statusAfter} onChange={(e) => setStatusAfter(e.target.value)} aria-label="Status after sending" className="h-8 flex-1 text-xs sm:flex-none">
            <option value="">Keep status</option>
            {settings?.statuses.filter((s) => s.key !== c.status).map((s) => (
              <option key={s.id} value={s.key}>Set to {s.label}</option>
            ))}
          </Select>
          <Button disabled={busy || !body.trim()} onClick={send}>
            {busy ? "Sending…" : visibility === "public" ? "Send reply" : "Add note"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Activity

const FIELD_LABELS: Record<string, string> = {
  status: "status",
  priority: "priority",
  assignee_user_id: "assignee",
  team_id: "team",
  tags: "tags",
  subject: "subject",
  description: "description",
  category: "category",
  custom_fields: "custom fields",
};

function Activity({ base }: { base: string }) {
  const history = usePaged<HistoryEntry>(`${base}/history`);
  const memberName = useMemberName();
  const { orgId } = useOrg();
  const teams = useTeams(orgId).data;

  const show = (field: string, value: unknown): string => {
    if (value === null || value === undefined || value === "") return "none";
    if (field === "assignee_user_id") return memberName(value as string) ?? "none";
    if (field === "team_id") return teams?.find((t) => t.id === value)?.name ?? "a team";
    if (Array.isArray(value)) return value.length ? value.join(", ") : "none";
    if (typeof value === "object") return "updated";
    return String(value);
  };

  const actor = (e: HistoryEntry) =>
    e.actor_kind === "user" ? memberName(e.actor_id) : e.actor_kind === "workflow" ? "A workflow" : e.actor_kind === "contact" ? "The requester" : e.actor_kind === "api_credential" ? "An API key" : "Ultrivly";

  const describe = (e: HistoryEntry): ReactNode => {
    const d = e.data;
    switch (e.kind) {
      case "created":
        return <>created the case{d.source_channel ? ` via ${CHANNEL_LABELS[d.source_channel as string] ?? d.source_channel}` : ""}</>;
      case "updated":
        return (
          <ul className="mt-1 flex flex-col gap-0.5">
            {Object.entries(d).map(([field, change]) => {
              const ch = change as { from: unknown; to: unknown };
              return (
                <li key={field}>
                  changed {FIELD_LABELS[field] ?? field}
                  {field !== "description" && field !== "custom_fields" && (
                    <> from <span className="font-medium">{show(field, ch?.from)}</span> to <span className="font-medium">{show(field, ch?.to)}</span></>
                  )}
                </li>
              );
            })}
          </ul>
        );
      case "message_added":
        return d.visibility === "internal" ? "added an internal note" : "replied";
      default:
        return <>{e.kind.replace(/_/g, " ")}</>;
    }
  };

  if (history.error) return <div className="mt-5"><Alert>{history.error.message}</Alert></div>;
  if (history.loading) return <div className="mt-5"><Spinner /></div>;
  return (
    <ol className="mt-5 flex flex-col gap-3 border-l border-border pl-4">
      {history.rows.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-border" />
          <p>
            <span className="font-medium">{actor(e)}</span> {describe(e)}
          </p>
          <time className="text-xs text-muted" dateTime={e.occurred_at} title={dateTime(e.occurred_at)}>
            {timeAgo(e.occurred_at)}
          </time>
        </li>
      ))}
      {history.hasMore && (
        <li>
          <Button size="sm" variant="secondary" disabled={history.loadingMore} onClick={history.loadMore}>Load older</Button>
        </li>
      )}
    </ol>
  );
}

// Sidebar

function Properties({
  c,
  base,
  update,
  onDeleted,
}: {
  c: Case;
  base: string;
  update: (changes: Partial<Record<keyof Case, unknown>>) => Promise<boolean>;
  onDeleted: (purgeAfter: string) => void;
}) {
  const { orgId, members, can } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const teams = useTeams(orgId).data?.filter((t) => t.workspace_id === c.workspace_id && (!t.archived_at || t.id === c.team_id));
  const contact = useContacts(orgId, [c.requester_contact_id]).data?.get(c.requester_contact_id);
  const fields = useCustomFields().data ?? [];
  const [category, setCategory] = useState(c.category ?? "");
  const [custom, setCustom] = useState<Record<string, unknown>>(c.custom_fields ?? {});
  const [deleting, setDeleting] = useState(false);

  const customDirty = JSON.stringify(custom) !== JSON.stringify(c.custom_fields ?? {});

  return (
    <div className="flex flex-col gap-5">
      <Prop label="Requester">
        {contact ? (
          <Link href={`/orgs/${orgId}/contacts/${contact.id}`} className="block break-words hover:underline">
            <span className="block">{contact.display_name || contact.email}</span>
            {contact.display_name && contact.email && <span className="block text-xs text-muted">{contact.email}</span>}
          </Link>
        ) : (
          <span className="text-muted">…</span>
        )}
      </Prop>
      <Prop label="Status">
        <Select value={c.status} onChange={(e) => update({ status: e.target.value })} className="w-full">
          {settings?.statuses.map((s) => <option key={s.id} value={s.key}>{s.label}</option>)}
        </Select>
      </Prop>
      <Prop label="Priority">
        <Select value={c.priority} onChange={(e) => update({ priority: e.target.value })} className="w-full">
          {settings?.priorities.map((p) => <option key={p.id} value={p.key}>{p.label}</option>)}
        </Select>
      </Prop>
      <Prop label="Assignee">
        <Select value={c.assignee_user_id ?? ""} onChange={(e) => update({ assignee_user_id: e.target.value || null })} className="w-full">
          <option value="">Unassigned</option>
          {members?.filter((m) => m.status === "active" || m.user_id === c.assignee_user_id).map((m) => (
            <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
          ))}
        </Select>
      </Prop>
      <Prop label="Team">
        <Select value={c.team_id ?? ""} onChange={(e) => update({ team_id: e.target.value || null })} className="w-full">
          <option value="">None</option>
          {teams?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
      </Prop>
      <Prop label="Category">
        <Input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          onBlur={() => category !== (c.category ?? "") && update({ category: category || null })}
          className="w-full"
        />
      </Prop>
      <Prop label="Tags">
        <TagInput value={c.tags} onChange={(tags) => update({ tags })} placeholder="Add a tag" />
      </Prop>
      {fields.some((f) => !f.archived_at) && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted">Custom fields</p>
          <CustomFieldInputs fields={fields} value={custom} onChange={setCustom} />
          {customDirty && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => update({ custom_fields: custom })}>Save fields</Button>
              <Button size="sm" variant="ghost" onClick={() => setCustom(c.custom_fields ?? {})}>Discard</Button>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <Prop label="SLA">
          <SlaInfo c={c} />
        </Prop>
        <Prop label="Channel">{CHANNEL_LABELS[c.source_channel] ?? c.source_channel}</Prop>
        <Prop label="Created">{dateTime(c.created_at)}</Prop>
        {c.resolved_at && <Prop label="Resolved">{dateTime(c.resolved_at)}</Prop>}
        {c.closed_at && <Prop label="Closed">{dateTime(c.closed_at)}</Prop>}
      </div>

      <AiSummary caseId={c.id} />
      <LinkedCases c={c} base={base} />
      <AllAttachments base={base} />

      {can("cases.delete") && (
        <div className="border-t border-border pt-4">
          <Button variant="ghost" className="px-0 text-danger hover:bg-transparent" onClick={() => setDeleting(true)}>
            Delete case
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete case #${c.number}?`}
        description="It’s hidden right away and removed permanently after the retention period. You can restore it until then."
        confirmText={String(c.number)}
        onConfirm={async (typed) => {
          const { purge_after } = await http.post<{ purge_after: string }>(`${base}/delete`, { confirm: typed });
          onDeleted(purge_after);
        }}
      />
    </div>
  );
}

function Prop({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted">{label}</p>
      <div>{children}</div>
    </div>
  );
}

function SlaInfo({ c }: { c: Case }) {
  if (!c.first_response_due_at && !c.resolution_due_at) return <span className="text-muted">No SLA policy</span>;
  const line = (label: string, due: string | null, met: string | null) => {
    if (!due) return null;
    const late = !met && new Date(due) < new Date();
    return (
      <p className={cx(late && "font-medium text-danger")}>
        {label}: {met ? <>met {timeAgo(met)}</> : <>due {timeAgo(due)}</>}
      </p>
    );
  };
  return (
    <div className="flex flex-col gap-0.5">
      {c.sla_breached_at && <Badge tone="danger">Breached {timeAgo(c.sla_breached_at)}</Badge>}
      {line("First response", c.first_response_due_at, c.first_response_at)}
      {line("Resolution", c.resolution_due_at, c.resolved_at)}
    </div>
  );
}

function AiSummary({ caseId }: { caseId: string }) {
  const { orgId } = useOrg();
  const ai = useApi<{ enabled: boolean; features: string[] }>(`${org(orgId)}/ai`, "ai", { shouldRetryOnError: false }).data;
  const [summary, setSummary] = useState<AiSuggestion | null>(null);
  const { busy, run } = useAction();
  if (!ai?.enabled || !ai.features.includes("summary")) return null;
  return (
    <div className="border-t border-border pt-4">
      <div className="mb-1 flex items-center justify-between">
        <p className="text-xs text-muted">AI summary</p>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const r = await http.post<{ suggestion: AiSuggestion }>(`${org(orgId)}/cases/${caseId}/assist`, { task: "summary" });
              setSummary(r.suggestion);
            })
          }
        >
          {busy ? "Summarizing…" : summary ? "Refresh" : "✦ Summarize"}
        </Button>
      </div>
      {summary && (
        <div className="rounded-md bg-hover p-3">
          <p className="whitespace-pre-wrap">{summary.text}</p>
          <p className="mt-2 text-xs text-muted">Generated by {summary.model}. Check it before relying on it.</p>
        </div>
      )}
    </div>
  );
}

function LinkedCases({ c, base }: { c: Case; base: string }) {
  const { orgId } = useOrg();
  const links = useApi<CaseLink[]>(`${base}/links`, "links");
  const [adding, setAdding] = useState(false);
  const { run } = useAction();
  const ids = links.data?.map((l) => l.linked_case_id) ?? [];
  // Each linked case is fetched by ID; there are only ever a few per case.
  const linked = useSWR<Case[]>(ids.length ? ["linked", base, ids.join(",")] : null, () =>
    Promise.all(ids.map((id) => http.get<{ case: Case }>(`${org(orgId)}/cases/${id}`).then((r) => r.case, () => null))).then(
      (cases) => cases.filter(Boolean) as Case[],
    ),
  );

  return (
    <div className="border-t border-border pt-4">
      <div className="mb-1 flex items-center justify-between">
        <p className="text-xs text-muted">Linked cases</p>
        <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>Link case</Button>
      </div>
      {links.data?.length === 0 && <p className="text-muted">None</p>}
      <ul className="flex flex-col gap-1">
        {links.data?.map((l) => {
          const other = linked.data?.find((x) => x.id === l.linked_case_id);
          return (
            <li key={l.linked_case_id} className="flex items-center justify-between gap-2">
              <Link href={`/orgs/${orgId}/cases/${l.linked_case_id}`} className="min-w-0 truncate hover:underline">
                {l.kind === "duplicate_of" && <span className="text-muted">Duplicate of </span>}
                {other ? <>#{other.number} {other.subject}</> : "Case"}
              </Link>
              <button
                className="shrink-0 text-xs text-muted hover:text-foreground pointer-coarse:py-2 pointer-coarse:pl-2"
                onClick={() =>
                  run(async () => {
                    await http.post(`${base}/links/remove`, { linked_case_id: l.linked_case_id, kind: l.kind });
                    await links.mutate();
                  }, "Link removed")
                }
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      {adding && <LinkCaseDialog c={c} base={base} onClose={() => setAdding(false)} onLinked={() => links.mutate()} />}
    </div>
  );
}

function LinkCaseDialog({ c, base, onClose, onLinked }: { c: Case; base: string; onClose: () => void; onLinked: () => void }) {
  const { orgId } = useOrg();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Case[]>([]);
  const [kind, setKind] = useState<"related" | "duplicate_of">("related");
  const { busy, run } = useAction();

  const searching = q.trim().length >= 2;
  useEffect(() => {
    if (!searching) return;
    const t = setTimeout(() => {
      http.get<Page<Case>>(`${org(orgId)}/cases`, { q: q.trim(), limit: 10 }).then((p) => setResults(p.data.filter((x) => x.id !== c.id)), () => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, searching, orgId, c.id]);

  return (
    <Dialog open onClose={onClose} title="Link a case" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="flex flex-col gap-3">
        <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="related">Related to</option>
          <option value="duplicate_of">This case is a duplicate of</option>
        </Select>
        <Input placeholder="Search by subject" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <ul className="flex flex-col">
          {(searching ? results : []).map((r) => (
            <li key={r.id}>
              <button
                disabled={busy}
                className="flex w-full gap-2 rounded px-2 py-1.5 text-left hover:bg-hover"
                onClick={() =>
                  run(async () => {
                    await http.post(`${base}/links`, { linked_case_id: r.id, kind });
                    onLinked();
                    onClose();
                  }, "Case linked")
                }
              >
                <span className="font-mono text-xs text-muted">#{r.number}</span>
                <span className="truncate">{r.subject}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}

function AllAttachments({ base }: { base: string }) {
  const { orgId } = useOrg();
  const attachments = useApi<Attachment[]>(`${base}/attachments`, "attachments");
  const [removing, setRemoving] = useState<Attachment | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { busy, run } = useAction();
  return (
    <div className="border-t border-border pt-4">
      <div className="mb-1 flex items-center justify-between">
        <p className="text-xs text-muted">Attachments</p>
        <input
          ref={fileInput}
          type="file"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            run(async () => {
              await http.upload(`${base}/attachments`, file, { file_name: file.name });
              await attachments.mutate();
            }, "File uploaded");
          }}
        />
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => fileInput.current?.click()}>
          {busy ? "Uploading…" : "Upload"}
        </Button>
      </div>
      {attachments.data?.length === 0 && <p className="text-muted">None</p>}
      <ul className="flex flex-col gap-1">
        {attachments.data?.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-2">
            <a href={`${org(orgId)}/attachments/${a.id}`} className="min-w-0 truncate hover:underline">{a.file_name}</a>
            <span className="flex shrink-0 items-center gap-2 text-xs text-muted">
              {formatBytes(a.size_bytes)}
              <button className="hover:text-danger pointer-coarse:py-2 pointer-coarse:pl-2" onClick={() => setRemoving(a)} aria-label={`Delete ${a.file_name}`}>Delete</button>
            </span>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={`Delete ${removing?.file_name}?`}
        description="It’s removed from the case and deleted permanently after a short retention period."
        confirmText={removing?.file_name}
        onConfirm={async (typed) => {
          if (!removing) return;
          await http.post(`${org(orgId)}/attachments/${removing.id}/delete`, { confirm: typed });
          await attachments.mutate();
        }}
      />
    </div>
  );
}
