"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, Checkbox, Dialog, Field, Input, PageHeader, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useWorkspaces } from "@/lib/api/hooks";
import type { Workspace } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { slugify } from "@/app/orgs/new/new-org";
import { Loadable, RowActions } from "../shared";

export function Workspaces() {
  const { orgId } = useOrg();
  const ws = useWorkspaces(orgId);
  const [editing, setEditing] = useState<Workspace | "new" | null>(null);
  const [deleting, setDeleting] = useState<Workspace | null>(null);
  const { run } = useAction();
  const base = `${org(orgId)}/workspaces`;

  return (
    <>
      <PageHeader
        title="Workspaces"
        description="Separate brands, products or regions. Each has its own channels, teams and requester portal."
        actions={<Button onClick={() => setEditing("new")}>New workspace</Button>}
      />
      <Loadable error={ws.error} loading={!ws.data}>
        <Table headers={["Name", "ID", "Requester portal", "Created", ""]}>
          {ws.data?.map((w) => (
            <tr key={w.id}>
              <td className="font-medium">
                {w.name} {w.deleted_at && <Badge tone="warning">Deleted · purged {w.purge_after ? dateTime(w.purge_after) : "soon"}</Badge>}
              </td>
              <td><code className="font-mono text-xs">{w.slug}</code></td>
              <td>{w.portal_enabled ? <a href={`/portal/new/${w.id}`} className="text-accent hover:underline" target="_blank">On</a> : <span className="text-muted">Off</span>}</td>
              <td className="text-muted">{dateTime(w.created_at)}</td>
              <td>
                <RowActions>
                  {w.deleted_at ? (
                    <Button size="sm" variant="secondary" onClick={() => run(async () => { await http.post(`${base}/${w.id}/restore`); await ws.mutate(); }, "Workspace restored")}>Restore</Button>
                  ) : (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(w)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleting(w)}>Delete</Button>
                    </>
                  )}
                </RowActions>
              </td>
            </tr>
          ))}
        </Table>
      </Loadable>
      {editing && <WorkspaceDialog workspace={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => ws.mutate()} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Its cases, channels and teams are hidden right away and removed permanently after the retention period. You can restore it until then."
        confirmText={deleting?.slug}
        onConfirm={async (typed) => {
          await http.post(`${base}/${deleting!.id}/delete`, { confirm: typed });
          await ws.mutate();
        }}
      />
    </>
  );
}

function WorkspaceDialog({ workspace, onClose, onSaved }: { workspace?: Workspace; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const [name, setName] = useState(workspace?.name ?? "");
  const [slug, setSlug] = useState(workspace?.slug ?? "");
  const [portal, setPortal] = useState(workspace?.portal_enabled ?? false);
  const { busy, run } = useAction();
  const base = `${org(orgId)}/workspaces`;
  return (
    <Dialog
      open
      onClose={onClose}
      title={workspace ? "Edit workspace" : "New workspace"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={busy || !name.trim() || (!workspace && !slug)}
            onClick={() =>
              run(async () => {
                if (workspace) await http.patch(`${base}/${workspace.id}`, { name: name.trim(), portal_enabled: portal });
                else {
                  const r = await http.post<{ workspace: Workspace }>(base, { name: name.trim(), slug });
                  if (portal) await http.patch(`${base}/${r.workspace.id}`, { portal_enabled: true });
                }
                onSaved();
                onClose();
              }, "Workspace saved")
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => { setName(e.target.value); if (!workspace) setSlug(slugify(e.target.value)); }} autoFocus />
        </Field>
        {!workspace && (
          <Field label="ID" hint="Can’t be changed later.">
            <Input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
          </Field>
        )}
        <Checkbox
          label="Requester portal"
          hint="Lets signed-in customers submit and follow their requests on the web."
          checked={portal}
          onChange={(e) => setPortal(e.target.checked)}
        />
      </div>
    </Dialog>
  );
}
