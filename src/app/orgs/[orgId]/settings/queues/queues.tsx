"use client";

import Link from "next/link";
import { useState } from "react";
import { mutate } from "swr";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Button, Checkbox, CheckboxGroup, Dialog, Field, Input, PageHeader, Select, TagInput, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useCaseSettings, useTeams, useWorkspaces } from "@/lib/api/hooks";
import type { Queue } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

export function Queues() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/queues`;
  const queues = useApi<Queue[]>(path, "queues");
  const workspaces = useWorkspaces(orgId).data;
  const teams = useTeams(orgId).data;
  const [editing, setEditing] = useState<Queue | "new" | null>(null);
  const [deleting, setDeleting] = useState<Queue | null>(null);
  const describe = (q: Queue) => {
    const c = q.criteria;
    const parts = [
      c.statuses?.length && `status ${c.statuses.join(" or ")}`,
      c.priorities?.length && `priority ${c.priorities.join(" or ")}`,
      c.team_id && `team ${teams?.find((t) => t.id === c.team_id)?.name ?? ""}`,
      c.unassigned && "unassigned",
      c.tags?.length && `tagged ${c.tags.join(", ")}`,
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : "All cases";
  };
  return (
    <>
      <PageHeader title="Queues" description="Shared lists of cases that match rules, shown in everyone’s sidebar." actions={<Button onClick={() => setEditing("new")}>New queue</Button>} />
      <Loadable error={queues.error} loading={!queues.data}>
        <Table headers={["Queue", "Workspace", "Matches", ""]}>
          {[...(queues.data ?? [])].sort((a, b) => a.position - b.position).map((q) => (
            <tr key={q.id}>
              <td><Link href={`/orgs/${orgId}/queues/${q.id}`} className="font-medium hover:underline">{q.name}</Link></td>
              <td className="text-muted">{workspaces?.find((w) => w.id === q.workspace_id)?.name}</td>
              <td className="text-muted">{describe(q)}</td>
              <td><RowActions>
                <Button size="sm" variant="ghost" onClick={() => setEditing(q)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(q)}>Delete</Button>
              </RowActions></td>
            </tr>
          ))}
          {queues.data?.length === 0 && <tr><td colSpan={4} className="text-muted">No queues yet.</td></tr>}
        </Table>
      </Loadable>
      {editing && <QueueDialog queue={editing === "new" ? undefined : editing} count={queues.data?.length ?? 0} onClose={() => setEditing(null)} onSaved={() => mutate(path)} />}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title={`Delete ${deleting?.name}?`} description="The cases in it aren’t affected."
        onConfirm={async () => { await http.delete(`${path}/${deleting!.id}`); await mutate(path); }} />
    </>
  );
}

function QueueDialog({ queue, count, onClose, onSaved }: { queue?: Queue; count: number; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const teams = useTeams(orgId).data?.filter((t) => !t.archived_at);
  const [name, setName] = useState(queue?.name ?? "");
  const [workspaceId, setWorkspaceId] = useState(queue?.workspace_id ?? "");
  const [statuses, setStatuses] = useState<string[]>(queue?.criteria.statuses ?? []);
  const [priorities, setPriorities] = useState<string[]>(queue?.criteria.priorities ?? []);
  const [teamId, setTeamId] = useState(queue?.criteria.team_id ?? "");
  const [unassigned, setUnassigned] = useState(Boolean(queue?.criteria.unassigned));
  const [tags, setTags] = useState<string[]>(queue?.criteria.tags ?? []);
  const [position, setPosition] = useState(queue?.position ?? count);
  const { busy, run } = useAction();
  const ws = workspaceId || workspaces?.[0]?.id || "";
  return (
    <Dialog open wide onClose={onClose} title={queue ? "Edit queue" : "New queue"} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !name.trim() || !ws} onClick={() => run(async () => {
        const body = {
          workspace_id: ws, name: name.trim(), position,
          team_id: teamId || null,
          criteria: { statuses, priorities, team_id: teamId || null, unassigned: unassigned || null, tags },
        };
        if (queue) await http.patch(`${org(orgId)}/queues/${queue.id}`, body);
        else await http.post(`${org(orgId)}/queues`, body);
        onSaved(); onClose();
      }, "Queue saved")}>Save</Button>
    </>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        <Field label="Workspace">
          <Select value={ws} onChange={(e) => setWorkspaceId(e.target.value)}>
            {workspaces?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </Field>
        <Field label="Team">
          <Select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">Any team</option>
            {teams?.filter((t) => t.workspace_id === ws).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
        <Field label="Order in sidebar"><Input type="number" value={position} onChange={(e) => setPosition(Number(e.target.value))} /></Field>
        <div className="sm:col-span-2"><p className="mb-2 font-medium">Statuses <span className="font-normal text-muted">(any, if none picked)</span></p>
          <CheckboxGroup columns={3} options={(settings?.statuses ?? []).map((s) => ({ value: s.key, label: s.label }))} value={statuses} onChange={setStatuses} /></div>
        <div className="sm:col-span-2"><p className="mb-2 font-medium">Priorities</p>
          <CheckboxGroup columns={4} options={(settings?.priorities ?? []).map((p) => ({ value: p.key, label: p.label }))} value={priorities} onChange={setPriorities} /></div>
        <Field label="Tags" hint="Cases with all of these tags." className="sm:col-span-2"><TagInput value={tags} onChange={setTags} /></Field>
        <Checkbox className="sm:col-span-2" label="Only unassigned cases" checked={unassigned} onChange={(e) => setUnassigned(e.target.checked)} />
      </div>
    </Dialog>
  );
}
