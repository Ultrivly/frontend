"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Button, Dialog, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useCaseSettings, useWorkspaces } from "@/lib/api/hooks";
import type { SlaPolicy } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

function minutes(m: number | null) {
  if (m === null) return "—";
  if (m < 60) return `${m} min`;
  if (m % 1440 === 0) return `${m / 1440} day${m === 1440 ? "" : "s"}`;
  if (m % 60 === 0) return `${m / 60} h`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function Sla() {
  const { orgId } = useOrg();
  const policies = useApi<SlaPolicy[]>(`${org(orgId)}/sla-policies`, "sla_policies");
  const settings = useCaseSettings(orgId).data;
  const workspaces = useWorkspaces(orgId).data;
  const [editing, setEditing] = useState<SlaPolicy | "new" | null>(null);
  const [deleting, setDeleting] = useState<SlaPolicy | null>(null);
  return (
    <>
      <PageHeader title="SLA policies" description="Response and resolution targets per priority. A workspace policy overrides the organization-wide one." actions={<Button onClick={() => setEditing("new")}>Add policy</Button>} />
      <div className="mb-4"><Alert tone="info">Targets count calendar time, including nights and weekends. Business hours aren’t supported yet.</Alert></div>
      <Loadable error={policies.error} loading={!policies.data}>
        <Table headers={["Priority", "Applies to", "First response", "Resolution", ""]}>
          {policies.data?.map((p) => (
            <tr key={p.id}>
              <td className="font-medium">{settings?.priorities.find((x) => x.id === p.priority_id)?.label ?? "Priority"}</td>
              <td className="text-muted">{p.workspace_id ? workspaces?.find((w) => w.id === p.workspace_id)?.name : "All workspaces"}</td>
              <td>{minutes(p.first_response_minutes)}</td>
              <td>{minutes(p.resolution_minutes)}</td>
              <td><RowActions>
                <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(p)}>Delete</Button>
              </RowActions></td>
            </tr>
          ))}
          {policies.data?.length === 0 && <tr><td colSpan={5} className="text-muted">No SLA policies.</td></tr>}
        </Table>
      </Loadable>
      {editing && <PolicyDialog policy={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => policies.mutate()} />}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete this policy?" description="New cases at this priority won’t get due times. Existing due times stay."
        onConfirm={async () => { await http.delete(`${org(orgId)}/sla-policies/${deleting!.id}`); await policies.mutate(); }} />
    </>
  );
}

function DurationInput({ value, onChange, label }: { value: number | null; onChange: (v: number | null) => void; label: string }) {
  const unit = value !== null && value % 1440 === 0 ? 1440 : value !== null && value % 60 === 0 ? 60 : 1;
  const [u, setU] = useState(unit);
  return (
    <Field label={label} hint="Leave empty for no target.">
      <div className="flex gap-2">
        <Input type="number" min={1} value={value === null ? "" : value / u} onChange={(e) => onChange(e.target.value === "" ? null : Math.round(Number(e.target.value) * u))} className="w-24" />
        <Select value={u} onChange={(e) => { const nu = Number(e.target.value); if (value !== null) onChange(Math.round((value / u) * nu)); setU(nu); }}>
          <option value={1}>minutes</option><option value={60}>hours</option><option value={1440}>days</option>
        </Select>
      </div>
    </Field>
  );
}

function PolicyDialog({ policy, onClose, onSaved }: { policy?: SlaPolicy; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const [priorityId, setPriorityId] = useState(policy?.priority_id ?? "");
  const [workspaceId, setWorkspaceId] = useState(policy?.workspace_id ?? "");
  const [first, setFirst] = useState<number | null>(policy?.first_response_minutes ?? 60);
  const [resolution, setResolution] = useState<number | null>(policy?.resolution_minutes ?? 1440);
  const { busy, run } = useAction();
  const pid = priorityId || settings?.priorities[0]?.id || "";
  return (
    <Dialog open onClose={onClose} title={policy ? "Edit SLA policy" : "Add SLA policy"} description="Saving a policy for a priority and workspace that already has one replaces it." footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !pid} onClick={() => run(async () => {
        await http.put(`${org(orgId)}/sla-policies`, { priority_id: pid, workspace_id: workspaceId || null, first_response_minutes: first, resolution_minutes: resolution });
        onSaved(); onClose();
      }, "Policy saved")}>Save</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <Field label="Priority">
          <Select value={pid} onChange={(e) => setPriorityId(e.target.value)} disabled={Boolean(policy)}>
            {settings?.priorities.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Select>
        </Field>
        <Field label="Applies to">
          <Select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} disabled={Boolean(policy)}>
            <option value="">All workspaces</option>
            {workspaces?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </Field>
        <DurationInput label="First response within" value={first} onChange={setFirst} />
        <DurationInput label="Resolve within" value={resolution} onChange={setResolution} />
      </div>
    </Dialog>
  );
}
