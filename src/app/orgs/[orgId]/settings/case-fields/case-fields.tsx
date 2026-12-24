"use client";

import { useState } from "react";
import { mutate } from "swr";
import { StatusBadge, PriorityBadge } from "@/components/case-badges";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, Card, Checkbox, Dialog, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useCaseSettings } from "@/lib/api/hooks";
import type { CasePriority, CaseStatus, StatusCategory } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

const CATEGORIES: { value: StatusCategory; label: string; hint: string }[] = [
  { value: "new", label: "New", hint: "Not looked at yet" },
  { value: "open", label: "Open", hint: "Being worked on" },
  { value: "pending", label: "Pending", hint: "Waiting on someone else" },
  { value: "resolved", label: "Resolved", hint: "Answered; may reopen" },
  { value: "closed", label: "Closed", hint: "Finished" },
];

export function CaseFields() {
  const { orgId } = useOrg();
  const settings = useCaseSettings(orgId);
  const [status, setStatus] = useState<CaseStatus | "new" | null>(null);
  const [priority, setPriority] = useState<CasePriority | "new" | null>(null);
  const [deleting, setDeleting] = useState<{ kind: "statuses" | "priorities"; id: string; label: string } | null>(null);
  const refresh = () => mutate(`${org(orgId)}/case-settings`);
  return (
    <>
      <PageHeader title="Statuses & priorities" description="The options agents pick from on every case. Each status belongs to a category, which drives views, SLAs and reports." />
      <Loadable error={settings.error} loading={!settings.data}>
        <div className="flex flex-col gap-6">
          <Card title="Statuses" actions={<Button size="sm" onClick={() => setStatus("new")}>Add status</Button>}>
            <Table headers={["Status", "Key", "Category", "Order", ""]}>
              {settings.data?.statuses.map((s) => (
                <tr key={s.id}>
                  <td><StatusBadge status={s.key} category={s.category} settings={settings.data} /> {s.is_default && <Badge>Default</Badge>}</td>
                  <td><code className="font-mono text-xs">{s.key}</code></td>
                  <td className="capitalize text-muted">{s.category}</td>
                  <td className="text-muted">{s.position}</td>
                  <td><RowActions>
                    <Button size="sm" variant="ghost" onClick={() => setStatus(s)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting({ kind: "statuses", id: s.id, label: s.label })}>Delete</Button>
                  </RowActions></td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card title="Priorities" actions={<Button size="sm" onClick={() => setPriority("new")}>Add priority</Button>}>
            <Table headers={["Priority", "Key", "Rank", ""]}>
              {settings.data?.priorities.map((p) => (
                <tr key={p.id}>
                  <td><PriorityBadge priority={p.key} settings={settings.data} /> {p.is_default && <Badge>Default</Badge>}</td>
                  <td><code className="font-mono text-xs">{p.key}</code></td>
                  <td className="text-muted">{p.rank}</td>
                  <td><RowActions>
                    <Button size="sm" variant="ghost" onClick={() => setPriority(p)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting({ kind: "priorities", id: p.id, label: p.label })}>Delete</Button>
                  </RowActions></td>
                </tr>
              ))}
            </Table>
          </Card>
        </div>
      </Loadable>
      {status && <StatusDialog status={status === "new" ? undefined : status} onClose={() => setStatus(null)} onSaved={refresh} />}
      {priority && <PriorityDialog priority={priority === "new" ? undefined : priority} onClose={() => setPriority(null)} onSaved={refresh} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete “${deleting?.label}”?`}
        description="You can’t delete one that cases or SLA policies still use. Move those cases first."
        onConfirm={async () => { await http.delete(`${org(orgId)}/${deleting!.kind}/${deleting!.id}`); await refresh(); }}
      />
    </>
  );
}

function StatusDialog({ status, onClose, onSaved }: { status?: CaseStatus; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const [label, setLabel] = useState(status?.label ?? "");
  const [key, setKey] = useState(status?.key ?? "");
  const [category, setCategory] = useState<StatusCategory>(status?.category ?? "open");
  const [position, setPosition] = useState(status?.position ?? 10);
  const [isDefault, setIsDefault] = useState(status?.is_default ?? false);
  const { busy, run } = useAction();
  return (
    <Dialog open onClose={onClose} title={status ? "Edit status" : "Add status"} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !label.trim() || !key} onClick={() => run(async () => {
        const body = { label: label.trim(), key, category, position, is_default: isDefault };
        if (status) await http.patch(`${org(orgId)}/statuses/${status.id}`, body);
        else await http.post(`${org(orgId)}/statuses`, body);
        onSaved(); onClose();
      }, "Status saved")}>Save</Button>
    </>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Label"><Input value={label} onChange={(e) => { setLabel(e.target.value); if (!status) setKey(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")); }} autoFocus /></Field>
        <Field label="Key" hint="Used by the API and workflows."><Input value={key} onChange={(e) => setKey(e.target.value)} disabled={Boolean(status)} /></Field>
        <Field label="Category">
          <Select value={category} onChange={(e) => setCategory(e.target.value as StatusCategory)}>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label} — {c.hint}</option>)}
          </Select>
        </Field>
        <Field label="Order"><Input type="number" value={position} onChange={(e) => setPosition(Number(e.target.value))} /></Field>
        <Checkbox className="sm:col-span-2" label="Default for new cases" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
      </div>
    </Dialog>
  );
}

function PriorityDialog({ priority, onClose, onSaved }: { priority?: CasePriority; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const [label, setLabel] = useState(priority?.label ?? "");
  const [key, setKey] = useState(priority?.key ?? "");
  const [rank, setRank] = useState(priority?.rank ?? 2);
  const [isDefault, setIsDefault] = useState(priority?.is_default ?? false);
  const { busy, run } = useAction();
  return (
    <Dialog open onClose={onClose} title={priority ? "Edit priority" : "Add priority"} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !label.trim() || !key} onClick={() => run(async () => {
        const body = { label: label.trim(), key, rank, is_default: isDefault };
        if (priority) await http.patch(`${org(orgId)}/priorities/${priority.id}`, body);
        else await http.post(`${org(orgId)}/priorities`, body);
        onSaved(); onClose();
      }, "Priority saved")}>Save</Button>
    </>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Label"><Input value={label} onChange={(e) => { setLabel(e.target.value); if (!priority) setKey(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")); }} autoFocus /></Field>
        <Field label="Key"><Input value={key} onChange={(e) => setKey(e.target.value)} disabled={Boolean(priority)} /></Field>
        <Field label="Rank" hint="Higher is more urgent."><Input type="number" value={rank} onChange={(e) => setRank(Number(e.target.value))} /></Field>
        <Checkbox className="sm:col-span-2" label="Default for new cases" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
      </div>
    </Dialog>
  );
}
