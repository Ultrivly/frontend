"use client";

import { useState } from "react";
import { mutate } from "swr";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, Card, Dialog, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useMembers, useRoles, useWorkspaces } from "@/lib/api/hooks";
import type { Invitation, Member } from "@/lib/api/types";
import { dateTime, timeAgo } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

export function Members() {
  const { orgId, me } = useOrg();
  const members = useMembers(orgId);
  const roles = useRoles(orgId).data;
  const workspaces = useWorkspaces(orgId).data;
  const invitations = useApi<Invitation[]>(`${org(orgId)}/invitations`, "invitations");
  const [inviting, setInviting] = useState(false);
  const [rolesFor, setRolesFor] = useState<Member | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [revoking, setRevoking] = useState<Invitation | null>(null);
  const { run } = useAction();
  const base = `${org(orgId)}/members`;
  const wsName = (id: string | null) => (id ? (workspaces?.find((w) => w.id === id)?.name ?? "a workspace") : null);
  const roleName = (id: string) => roles?.find((r) => r.id === id)?.name ?? "Role";

  return (
    <>
      <PageHeader title="Members" description="People who can sign in to this organization." actions={<Button onClick={() => setInviting(true)}>Invite people</Button>} />
      <Loadable error={members.error} loading={!members.data}>
        <div className="flex flex-col gap-8">
          <Table headers={["Name", "Roles", "Status", "Joined", ""]}>
            {members.data?.map((m) => (
              <tr key={m.membership_id}>
                <td>
                  <p className="font-medium">{m.display_name} {m.user_id === me?.user.id && <span className="text-muted">(you)</span>}</p>
                  <p className="text-xs text-muted">{m.email}</p>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {m.roles.map((r) => (
                      <Badge key={r.role_id + (r.workspace_id ?? "")} tone="accent">
                        {r.role_name}
                        {r.workspace_id && <span className="font-normal"> · {wsName(r.workspace_id)}</span>}
                      </Badge>
                    ))}
                    {m.roles.length === 0 && <span className="text-muted">No roles</span>}
                  </div>
                </td>
                <td>{m.status === "active" ? <Badge tone="success">Active</Badge> : <Badge tone="warning">Suspended</Badge>}</td>
                <td className="text-muted">{dateTime(m.created_at)}</td>
                <td>
                  <RowActions>
                    <Button size="sm" variant="ghost" onClick={() => setRolesFor(m)}>Roles</Button>
                    {m.user_id !== me?.user.id && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            run(async () => {
                              await http.patch(`${base}/${m.membership_id}`, { status: m.status === "active" ? "suspended" : "active" });
                              await members.mutate();
                            }, m.status === "active" ? "Member suspended" : "Member reactivated")
                          }
                        >
                          {m.status === "active" ? "Suspend" : "Reactivate"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRemoving(m)}>Remove</Button>
                      </>
                    )}
                  </RowActions>
                </td>
              </tr>
            ))}
          </Table>

          <Card title="Pending invitations">
            <Loadable error={invitations.error} loading={!invitations.data}>
              {invitations.data?.length === 0 ? (
                <p className="text-muted">No pending invitations.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {invitations.data?.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                      <div className="min-w-0 break-words">
                        <p className="font-medium">{i.email}</p>
                        <p className="text-xs text-muted">
                          {roleName(i.role_id)}
                          {i.workspace_id && <> in {wsName(i.workspace_id)}</>} · sent {timeAgo(i.created_at)} · expires {dateTime(i.expires_at)}
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => setRevoking(i)}>Revoke</Button>
                    </li>
                  ))}
                </ul>
              )}
            </Loadable>
          </Card>
        </div>
      </Loadable>

      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      {rolesFor && <RolesDialog member={members.data?.find((m) => m.membership_id === rolesFor.membership_id) ?? rolesFor} onClose={() => setRolesFor(null)} />}
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.display_name}?`}
        description="They lose access to this organization right away. Cases assigned to them stay assigned until you change them."
        confirmLabel="Remove"
        onConfirm={async () => {
          await http.delete(`${base}/${removing!.membership_id}`);
          await members.mutate();
        }}
      />
      <ConfirmDialog
        open={Boolean(revoking)}
        onClose={() => setRevoking(null)}
        title={`Revoke the invitation for ${revoking?.email}?`}
        description="The link in their email stops working."
        confirmLabel="Revoke"
        onConfirm={async () => {
          await http.delete(`${org(orgId)}/invitations/${revoking!.id}`);
          await mutate(`${org(orgId)}/invitations`);
        }}
      />
    </>
  );
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const { orgId } = useOrg();
  const roles = useRoles(orgId).data;
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const [emails, setEmails] = useState("");
  const [roleId, setRoleId] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const { busy, run } = useAction();
  const role = roleId || roles?.find((r) => r.key === "agent")?.id || roles?.[0]?.id || "";
  return (
    <Dialog
      open
      onClose={onClose}
      title="Invite people"
      description="Each person gets an email with a link to join. Links expire after a few days."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={busy || !emails.trim() || !role}
            onClick={() =>
              run(async () => {
                const list = emails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
                for (const email of list) {
                  await http.post(`${org(orgId)}/invitations`, { email, role_id: role, workspace_id: workspaceId || null });
                }
                await mutate(`${org(orgId)}/invitations`);
                onClose();
              }, "Invitations sent")
            }
          >
            Send invitations
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Email addresses" hint="Separate several with commas or spaces.">
          <Input value={emails} onChange={(e) => setEmails(e.target.value)} autoFocus />
        </Field>
        <Field label="Role">
          <Select value={role} onChange={(e) => setRoleId(e.target.value)}>
            {roles?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        </Field>
        <Field label="Applies to" hint="Limit the role to one workspace, or grant it across the organization.">
          <Select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
            <option value="">All workspaces</option>
            {workspaces?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </Field>
      </div>
    </Dialog>
  );
}

function RolesDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { orgId, me } = useOrg();
  const roles = useRoles(orgId).data;
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const [roleId, setRoleId] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const { busy, run } = useAction();
  const base = `${org(orgId)}/members/${member.membership_id}/roles`;
  const refresh = () => mutate(`${org(orgId)}/members`);
  return (
    <Dialog open onClose={onClose} title={`Roles for ${member.display_name}`} footer={<Button onClick={onClose}>Done</Button>}>
      <div className="flex flex-col gap-4">
        <ul className="divide-y divide-border">
          {member.roles.map((r) => (
            <li key={r.role_id + (r.workspace_id ?? "")} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-words">
                {r.role_name}{" "}
                <span className="text-muted">{r.workspace_id ? `in ${workspaces?.find((w) => w.id === r.workspace_id)?.name ?? "a workspace"}` : "everywhere"}</span>
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  // Removing your own role can take away the access you need to undo it.
                  if (member.user_id === me?.user.id && !window.confirm(`Remove your own ${r.role_name} role? You may lose access to these settings.`)) return;
                  run(async () => { await http.post(`${base}/remove`, { role_id: r.role_id, workspace_id: r.workspace_id }); await refresh(); }, "Role removed");
                }}
              >
                Remove
              </Button>
            </li>
          ))}
          {member.roles.length === 0 && <li className="py-2 text-muted">No roles. They can sign in but can’t see anything.</li>}
        </ul>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-2">
          <Field label="Add role" className="min-w-0 sm:flex-1">
            <Select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              <option value="">Choose…</option>
              {roles?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </Field>
          <Field label="In" className="min-w-0 sm:flex-1">
            <Select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
              <option value="">All workspaces</option>
              {workspaces?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </Field>
          <Button
            disabled={busy || !roleId}
            onClick={() => run(async () => { await http.post(base, { role_id: roleId, workspace_id: workspaceId || null }); setRoleId(""); await refresh(); }, "Role added")}
          >
            Add
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
