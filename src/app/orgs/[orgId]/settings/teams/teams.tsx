"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, CheckboxGroup, Dialog, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useTeams, useWorkspaces } from "@/lib/api/hooks";
import type { Department, Team } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

export function useDepartments() {
  const { orgId } = useOrg();
  return useApi<Department[]>(`${org(orgId)}/departments`, "departments");
}

export function Teams() {
  const { orgId, members } = useOrg();
  const teams = useTeams(orgId);
  const workspaces = useWorkspaces(orgId).data;
  const departments = useDepartments().data;
  const [editing, setEditing] = useState<Team | "new" | null>(null);
  const [deleting, setDeleting] = useState<Team | null>(null);
  return (
    <>
      <PageHeader title="Teams" description="Groups of agents that cases can be routed to." actions={<Button onClick={() => setEditing("new")}>New team</Button>} />
      <Loadable error={teams.error} loading={!teams.data}>
        <Table headers={["Team", "Workspace", "Department", "Members", ""]}>
          {teams.data?.map((t) => (
            <tr key={t.id}>
              <td className="font-medium">{t.name} {t.archived_at && <Badge>Archived</Badge>}</td>
              <td className="text-muted">{workspaces?.find((w) => w.id === t.workspace_id)?.name}</td>
              <td className="text-muted">{departments?.find((d) => d.id === t.department_id)?.name ?? "—"}</td>
              <td className="text-muted">{t.member_user_ids.map((id) => members?.find((m) => m.user_id === id)?.display_name).filter(Boolean).join(", ") || "—"}</td>
              <td>
                <RowActions>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(t)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(t)}>Delete</Button>
                </RowActions>
              </td>
            </tr>
          ))}
        </Table>
      </Loadable>
      {editing && <TeamDialog team={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => teams.mutate()} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Cases owned by the team become unowned. To keep its history, archive it instead."
        onConfirm={async () => {
          await http.delete(`${org(orgId)}/teams/${deleting!.id}`);
          await teams.mutate();
        }}
      />
    </>
  );
}

function TeamDialog({ team, onClose, onSaved }: { team?: Team; onClose: () => void; onSaved: () => void }) {
  const { orgId, members } = useOrg();
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const departments = useDepartments().data;
  const [name, setName] = useState(team?.name ?? "");
  const [workspaceId, setWorkspaceId] = useState(team?.workspace_id ?? "");
  const [departmentId, setDepartmentId] = useState(team?.department_id ?? "");
  const [archived, setArchived] = useState(Boolean(team?.archived_at));
  const [memberIds, setMemberIds] = useState<string[]>(team?.member_user_ids ?? []);
  const { busy, run } = useAction();
  const ws = workspaceId || workspaces?.[0]?.id || "";
  const base = `${org(orgId)}/teams`;
  return (
    <Dialog
      open
      onClose={onClose}
      title={team ? "Edit team" : "New team"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={busy || !name.trim() || !ws}
            onClick={() =>
              run(async () => {
                let id = team?.id;
                if (team) await http.patch(`${base}/${team.id}`, { name: name.trim(), department_id: departmentId || null, archived });
                else id = (await http.post<{ team: Team }>(base, { workspace_id: ws, name: name.trim(), department_id: departmentId || null })).team.id;
                const before = new Set(team?.member_user_ids ?? []);
                for (const uid of memberIds) if (!before.has(uid)) await http.put(`${base}/${id}/members/${uid}`);
                for (const uid of before) if (!memberIds.includes(uid)) await http.delete(`${base}/${id}/members/${uid}`);
                onSaved();
                onClose();
              }, "Team saved")
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        <Field label="Workspace" hint={team ? "A team can’t move to another workspace." : undefined}>
          <Select value={ws} onChange={(e) => setWorkspaceId(e.target.value)} disabled={Boolean(team)}>
            {workspaces?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </Field>
        <Field label="Department">
          <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">None</option>
            {departments?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <div>
          <p className="mb-2 font-medium">Members</p>
          <CheckboxGroup options={(members ?? []).filter((m) => m.status === "active").map((m) => ({ value: m.user_id, label: m.display_name }))} value={memberIds} onChange={setMemberIds} />
        </div>
        {team && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="size-4" />
            Archived (hidden from assignment, history kept)
          </label>
        )}
      </div>
    </Dialog>
  );
}
