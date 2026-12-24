"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, Card, Dialog, Field, Input, PageHeader, Select, Spinner, TagInput, Textarea } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useCaseSettings, usePaged, useTeams } from "@/lib/api/hooks";
import type { Condition, ConditionField, ConditionOp, PluginInstall, Trigger, Workflow, WorkflowAction, WorkflowDefinition, WorkflowRun } from "@/lib/api/types";
import { CHANNEL_LABELS } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { TRIGGERS } from "./workflows";

const FIELDS: Record<ConditionField, string> = {
  status: "Status", status_category: "Status category", priority: "Priority", source_channel: "Channel",
  team_id: "Team", assignee_user_id: "Assignee", tags: "Tags", subject: "Subject", category: "Category",
};
const OPS: Record<ConditionOp, string> = { eq: "is", neq: "is not", in: "is one of", contains: "contains", is_empty: "is empty", is_not_empty: "is not empty" };
const ACTIONS: Record<WorkflowAction["type"], string> = {
  set_status: "Set status", set_priority: "Set priority", add_tags: "Add tags", remove_tags: "Remove tags",
  assign_team: "Assign to team", assign_user: "Assign to person", add_note: "Add internal note", plugin: "Run plugin action",
};

export function WorkflowEditor() {
  const { workflowId } = useParams<{ workflowId: string }>();
  const { orgId } = useOrg();
  const wf = useApi<Workflow>(`${org(orgId)}/workflows/${workflowId}`, "workflow");
  if (wf.error) return <Alert>{wf.error.status === 404 ? "This workflow doesn’t exist." : wf.error.message}</Alert>;
  if (!wf.data) return <Spinner />;
  return <Editor key={wf.data.updated_at} w={wf.data} onSaved={(w) => wf.mutate(w, { revalidate: false })} />;
}

function Editor({ w, onSaved }: { w: Workflow; onSaved: (w: Workflow) => void }) {
  const { orgId, can } = useOrg();
  const router = useRouter();
  const [name, setName] = useState(w.name);
  const [def, setDef] = useState<WorkflowDefinition>({ ...w.definition, conditions: w.definition.conditions ?? [] });
  const [deleting, setDeleting] = useState(false);
  const [runs, setRuns] = useState(false);
  const { busy, run } = useAction();
  const base = `${org(orgId)}/workflows/${w.id}`;
  const dirty = name !== w.name || JSON.stringify(def) !== JSON.stringify({ ...w.definition, conditions: w.definition.conditions ?? [] });

  const setCondition = (i: number, c: Condition) => setDef({ ...def, conditions: def.conditions.map((x, j) => (j === i ? c : x)) });
  const setAction = (i: number, a: WorkflowAction) => setDef({ ...def, actions: def.actions.map((x, j) => (j === i ? a : x)) });

  return (
    <>
      <PageHeader
        back={<Link href={`/orgs/${orgId}/settings/workflows`} className="text-muted hover:text-foreground">← Workflows</Link>}
        title={<span className="flex items-center gap-2">{w.name} {w.enabled ? <Badge tone="success">Live</Badge> : <Badge>{w.published_version_id ? "Disabled" : "Draft"}</Badge>}</span>}
        description={`Version ${w.latest_version}${w.published_version_id ? "" : " · never published"}`}
        actions={<>
          <Button variant="ghost" onClick={() => setRuns(true)}>Runs</Button>
          {w.enabled && <Button variant="secondary" disabled={busy} onClick={() => run(async () => onSaved((await http.post<{ workflow: Workflow }>(`${base}/disable`)).workflow), "Workflow disabled")}>Disable</Button>}
          {can("workflows.publish") && <Button variant="secondary" disabled={busy || dirty} title={dirty ? "Save first" : undefined} onClick={() => run(async () => onSaved((await http.post<{ workflow: Workflow }>(`${base}/publish`)).workflow), "Workflow published and live")}>Publish</Button>}
          <Button disabled={busy || !dirty} onClick={() => run(async () => onSaved((await http.patch<{ workflow: Workflow }>(base, { name, definition: def })).workflow), "Saved as a new draft version")}>Save</Button>
        </>}
      />
      <div className="flex flex-col gap-5">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} className="max-w-md" /></Field>
        <Card title="When">
          <Select value={def.trigger} onChange={(e) => setDef({ ...def, trigger: e.target.value as Trigger })}>
            {Object.entries(TRIGGERS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Card>
        <Card title="If all of these match" actions={<Button size="sm" variant="secondary" onClick={() => setDef({ ...def, conditions: [...def.conditions, { field: "priority", op: "eq", value: "" }] })}>Add condition</Button>}>
          {def.conditions.length === 0 && <p className="text-muted">No conditions: runs for every case.</p>}
          <ul className="flex flex-col gap-2">
            {def.conditions.map((c, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 max-sm:border-b max-sm:border-border max-sm:pb-2 max-sm:last:border-b-0 max-sm:last:pb-0">
                <Select value={c.field} onChange={(e) => setCondition(i, { ...c, field: e.target.value as ConditionField, value: "" })} aria-label="Field">
                  {Object.entries(FIELDS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                <Select value={c.op} onChange={(e) => setCondition(i, { ...c, op: e.target.value as ConditionOp, value: e.target.value === "in" ? [] : "" })} aria-label="Operator">
                  {Object.entries(OPS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                {c.op !== "is_empty" && c.op !== "is_not_empty" && <ConditionValue c={c} onChange={(value) => setCondition(i, { ...c, value })} />}
                <Button size="sm" variant="ghost" onClick={() => setDef({ ...def, conditions: def.conditions.filter((_, j) => j !== i) })}>Remove</Button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Then" actions={<Button size="sm" variant="secondary" onClick={() => setDef({ ...def, actions: [...def.actions, { type: "add_tags", tags: [] }] })}>Add action</Button>}>
          <ol className="flex flex-col gap-3">
            {def.actions.map((a, i) => (
              <li key={i} className="flex flex-wrap items-start gap-2 max-sm:border-b max-sm:border-border max-sm:pb-2 max-sm:last:border-b-0 max-sm:last:pb-0">
                <span className="mt-2 w-5 text-muted">{i + 1}.</span>
                <Select value={a.type} onChange={(e) => setAction(i, defaultAction(e.target.value as WorkflowAction["type"]))} aria-label="Action">
                  {Object.entries(ACTIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
                <div className="w-full sm:w-auto sm:min-w-64 sm:flex-1"><ActionInputs a={a} onChange={(x) => setAction(i, x)} /></div>
                <Button size="sm" variant="ghost" onClick={() => setDef({ ...def, actions: def.actions.filter((_, j) => j !== i) })} disabled={def.actions.length === 1}>Remove</Button>
              </li>
            ))}
          </ol>
        </Card>
        <div><Button variant="ghost" className="px-0 text-danger hover:bg-transparent" onClick={() => setDeleting(true)}>Delete workflow</Button></div>
      </div>
      {runs && <RunsDialog id={w.id} onClose={() => setRuns(false)} />}
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} title={`Delete ${w.name}?`} description="It stops running immediately. Run history is removed too."
        onConfirm={async () => { await http.delete(base); router.replace(`/orgs/${orgId}/settings/workflows`); }} />
    </>
  );
}

function defaultAction(type: WorkflowAction["type"]): WorkflowAction {
  switch (type) {
    case "set_status": return { type, status: "" };
    case "set_priority": return { type, priority: "" };
    case "add_tags": case "remove_tags": return { type, tags: [] };
    case "assign_team": return { type, team_id: null };
    case "assign_user": return { type, user_id: null };
    case "add_note": return { type, body: "" };
    case "plugin": return { type, install_id: "", action: "", input: {} };
  }
}

function useOptions(field: ConditionField): { value: string; label: string }[] | null {
  const { orgId, members } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const teams = useTeams(orgId).data;
  switch (field) {
    case "status": return settings?.statuses.map((s) => ({ value: s.key, label: s.label })) ?? [];
    case "priority": return settings?.priorities.map((p) => ({ value: p.key, label: p.label })) ?? [];
    case "status_category": return ["new", "open", "pending", "resolved", "closed"].map((v) => ({ value: v, label: v }));
    case "source_channel": return Object.entries(CHANNEL_LABELS).map(([value, label]) => ({ value, label }));
    case "team_id": return teams?.map((t) => ({ value: t.id, label: t.name })) ?? [];
    case "assignee_user_id": return members?.map((m) => ({ value: m.user_id, label: m.display_name })) ?? [];
    default: return null;
  }
}

function ConditionValue({ c, onChange }: { c: Condition; onChange: (v: unknown) => void }) {
  const options = useOptions(c.field);
  if (c.op === "in") {
    if (options) {
      const value = Array.isArray(c.value) ? (c.value as string[]) : [];
      return (
        <div className="flex flex-wrap gap-2 pointer-coarse:gap-y-3">
          {options.map((o) => (
            <label key={o.value} className="flex items-center gap-1">
              <input type="checkbox" checked={value.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))} />
              {o.label}
            </label>
          ))}
        </div>
      );
    }
    return <div className="w-full sm:w-auto sm:min-w-56"><TagInput value={Array.isArray(c.value) ? (c.value as string[]) : []} onChange={onChange} /></div>;
  }
  if (options && c.op !== "contains") {
    return (
      <Select value={(c.value as string) ?? ""} onChange={(e) => onChange(e.target.value)} aria-label="Value">
        <option value="">Choose…</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    );
  }
  return <Input value={(c.value as string) ?? ""} onChange={(e) => onChange(e.target.value)} aria-label="Value" />;
}

function ActionInputs({ a, onChange }: { a: WorkflowAction; onChange: (a: WorkflowAction) => void }) {
  const { orgId, members } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const teams = useTeams(orgId).data;
  const plugins = useApi<PluginInstall[]>(a.type === "plugin" ? `${org(orgId)}/plugins` : null, "plugins").data;
  const select = (value: string, opts: { value: string; label: string }[], set: (v: string) => void, none?: string): ReactNode => (
    <Select value={value} onChange={(e) => set(e.target.value)} className="w-full">
      <option value="">{none ?? "Choose…"}</option>
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </Select>
  );
  switch (a.type) {
    case "set_status": return select(a.status, settings?.statuses.map((s) => ({ value: s.key, label: s.label })) ?? [], (status) => onChange({ ...a, status }));
    case "set_priority": return select(a.priority, settings?.priorities.map((p) => ({ value: p.key, label: p.label })) ?? [], (priority) => onChange({ ...a, priority }));
    case "add_tags": case "remove_tags": return <TagInput value={a.tags} onChange={(tags) => onChange({ ...a, tags })} placeholder="Type a tag and press Enter" />;
    case "assign_team": return select(a.team_id ?? "", teams?.filter((t) => !t.archived_at).map((t) => ({ value: t.id, label: t.name })) ?? [], (v) => onChange({ ...a, team_id: v || null }), "No team");
    case "assign_user": return select(a.user_id ?? "", members?.filter((m) => m.status === "active").map((m) => ({ value: m.user_id, label: m.display_name })) ?? [], (v) => onChange({ ...a, user_id: v || null }), "Unassigned");
    case "add_note": return <Textarea value={a.body} onChange={(e) => onChange({ ...a, body: e.target.value })} rows={2} className="w-full" placeholder="Note text" />;
    case "plugin": {
      const install = plugins?.find((p) => p.id === a.install_id);
      const spec = install?.manifest.actions.find((x) => x.key === a.action);
      return (
        <div className="flex flex-col gap-2">
          {select(a.install_id, plugins?.filter((p) => p.manifest.actions.length).map((p) => ({ value: p.id, label: p.name })) ?? [], (install_id) => onChange({ ...a, install_id, action: "", input: {} }), "Choose plugin…")}
          {install && select(a.action, install.manifest.actions.map((x) => ({ value: x.key, label: x.name })), (action) => onChange({ ...a, action, input: {} }), "Choose action…")}
          {spec?.inputs.map((inp) =>
            inp.type === "boolean" ? (
              <label key={inp.key} className="flex items-center gap-2"><input type="checkbox" checked={a.input[inp.key] === true} onChange={(e) => onChange({ ...a, input: { ...a.input, [inp.key]: e.target.checked } })} />{inp.label}</label>
            ) : (
              <Field key={inp.key} label={inp.required ? `${inp.label} *` : inp.label}>
                <Input type={inp.type === "number" ? "number" : "text"} value={(a.input[inp.key] as string | number | undefined) ?? ""} onChange={(e) => onChange({ ...a, input: { ...a.input, [inp.key]: inp.type === "number" ? Number(e.target.value) : e.target.value } })} />
              </Field>
            ),
          )}
        </div>
      );
    }
  }
}

function RunsDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { orgId } = useOrg();
  const runs = usePaged<WorkflowRun>(`${org(orgId)}/workflows/${id}/runs`);
  return (
    <Dialog open wide onClose={onClose} title="Recent runs" footer={<Button onClick={onClose}>Close</Button>}>
      {runs.error ? <Alert>{runs.error.message}</Alert> : runs.loading ? <Spinner /> : runs.rows.length === 0 ? <p className="text-muted">It hasn’t run yet.</p> : (
        <ul className="divide-y divide-border">
          {runs.rows.map((r) => (
            <li key={r.id} className="py-2">
              <p className="flex items-center gap-2">
                <Badge tone={r.status === "succeeded" ? "success" : r.status === "failed" ? "danger" : "neutral"}>{r.status}</Badge>
                <span className="text-muted">{dateTime(r.created_at)}</span>
                {r.case_id && <Link href={`/orgs/${orgId}/cases/${r.case_id}`} className="text-accent hover:underline">Open case</Link>}
              </p>
              {r.error && <p className="mt-1 text-xs text-danger">{r.error}</p>}
            </li>
          ))}
          {runs.hasMore && <li className="pt-2"><Button size="sm" variant="secondary" onClick={runs.loadMore}>Load more</Button></li>}
        </ul>
      )}
    </Dialog>
  );
}
