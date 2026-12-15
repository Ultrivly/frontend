"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, CheckboxGroup, Dialog, Field, Input, PageHeader, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useRoles } from "@/lib/api/hooks";
import type { Role } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

/** Plain-language descriptions for the backend's permission names. */
export const PERMISSION_LABELS: Record<string, string> = {
  "cases.read": "View cases",
  "cases.create": "Create cases",
  "cases.edit": "Edit cases and reply",
  "cases.assign": "Assign cases",
  "cases.merge": "Link and merge cases",
  "cases.resolve": "Resolve and close cases",
  "cases.delete": "Delete cases",
  "cases.view_internal_notes": "See internal notes",
  "users.manage": "Manage members and invitations",
  "teams.manage": "Manage teams, departments and queues",
  "workspaces.manage": "Manage workspaces and channels",
  "roles.manage": "Manage roles",
  "knowledge.read_private": "Read internal articles",
  "knowledge.edit": "Write and edit articles",
  "knowledge.publish": "Publish articles",
  "knowledge.delete": "Delete articles",
  "workflows.manage": "Build workflows",
  "workflows.publish": "Publish workflows",
  "integrations.manage": "Manage integrations",
  "api_credentials.manage": "Manage API keys",
  "webhooks.manage": "Manage webhooks",
  "plugins.manage": "Manage plugins",
  "reports.view": "View reports",
  "data.export": "Export data",
  "audit.view": "View the audit log",
  "security.manage": "Manage security and SSO",
  "organization.delete": "Delete the organization",
  "organization.manage": "Manage organization settings",
  admin: "Everything (admin)",
};

export function usePermissionCatalogue() {
  return useApi<string[]>("/api/v1/permissions", "permissions");
}

export function Roles() {
  const { orgId } = useOrg();
  const roles = useRoles(orgId);
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  return (
    <>
      <PageHeader title="Roles" description="A role is a set of permissions. Give members roles across the organization or in one workspace." actions={<Button onClick={() => setEditing("new")}>New role</Button>} />
      <Loadable error={roles.error} loading={!roles.data}>
        <Table headers={["Role", "Permissions", ""]}>
          {roles.data?.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap font-medium">{r.name} {r.is_builtin && <Badge>Built in</Badge>}</td>
              <td className="text-muted">
                {r.permissions.includes("admin") ? "Everything" : `${r.permissions.length} permission${r.permissions.length === 1 ? "" : "s"}`}
              </td>
              <td>
                <RowActions>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>{r.is_builtin ? "View" : "Edit"}</Button>
                  {!r.is_builtin && <Button size="sm" variant="ghost" onClick={() => setDeleting(r)}>Delete</Button>}
                </RowActions>
              </td>
            </tr>
          ))}
        </Table>
      </Loadable>
      {editing && <RoleDialog role={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => roles.mutate()} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete the ${deleting?.name} role?`}
        description="Members with only this role lose access."
        onConfirm={async () => {
          await http.delete(`${org(orgId)}/roles/${deleting!.id}`);
          await roles.mutate();
        }}
      />
    </>
  );
}

function RoleDialog({ role, onClose, onSaved }: { role?: Role; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const catalogue = usePermissionCatalogue().data ?? Object.keys(PERMISSION_LABELS);
  const [name, setName] = useState(role?.name ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? ["cases.read"]);
  const { busy, run } = useAction();
  const readOnly = role?.is_builtin;
  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={readOnly ? role!.name : role ? "Edit role" : "New role"}
      description={readOnly ? "Built-in roles can’t be changed. Create a new role to customize permissions." : undefined}
      footer={
        readOnly ? (
          <Button onClick={onClose}>Close</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button
              disabled={busy || !name.trim()}
              onClick={() =>
                run(async () => {
                  const body = { name: name.trim(), permissions };
                  if (role) await http.patch(`${org(orgId)}/roles/${role.id}`, body);
                  else await http.post(`${org(orgId)}/roles`, body);
                  onSaved();
                  onClose();
                }, "Role saved")
              }
            >
              Save
            </Button>
          </>
        )
      }
    >
      <fieldset disabled={readOnly} className="flex flex-col gap-4">
        {!readOnly && (
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
        )}
        <CheckboxGroup
          options={catalogue.map((p) => ({ value: p, label: PERMISSION_LABELS[p] ?? p, hint: <code className="font-mono">{p}</code> }))}
          value={permissions}
          onChange={setPermissions}
        />
      </fieldset>
    </Dialog>
  );
}
