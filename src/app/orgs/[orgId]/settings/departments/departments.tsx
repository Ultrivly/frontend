"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Button, Input, PageHeader, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import type { Department } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { useDepartments } from "../teams/teams";
import { Loadable, RowActions } from "../shared";

export function Departments() {
  const { orgId } = useOrg();
  const departments = useDepartments();
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<Department | null>(null);
  const { busy, run } = useAction();
  const base = `${org(orgId)}/departments`;
  return (
    <>
      <PageHeader title="Departments" description="Group teams for reporting, for example Support, Billing or IT." />
      <form
        className="mb-4 flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => { await http.post(base, { name: name.trim() }); setName(""); await departments.mutate(); }, "Department added");
        }}
      >
        <Input placeholder="New department name" value={name} onChange={(e) => setName(e.target.value)} required className="flex-1" aria-label="New department name" />
        <Button type="submit" disabled={busy}>Add</Button>
      </form>
      <Loadable error={departments.error} loading={!departments.data}>
        <Table headers={["Name", "Created", ""]}>
          {departments.data?.map((d) => (
            <tr key={d.id}>
              <td>
                {renaming?.id === d.id ? (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { await http.patch(`${base}/${d.id}`, { name: renaming.name }); setRenaming(null); await departments.mutate(); }); }}>
                    <Input value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} autoFocus />
                    <Button type="submit" size="sm">Save</Button>
                  </form>
                ) : (
                  <span className="font-medium">{d.name}</span>
                )}
              </td>
              <td className="text-muted">{dateTime(d.created_at)}</td>
              <td>
                <RowActions>
                  <Button size="sm" variant="ghost" onClick={() => setRenaming({ id: d.id, name: d.name })}>Rename</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(d)}>Delete</Button>
                </RowActions>
              </td>
            </tr>
          ))}
        </Table>
      </Loadable>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Teams in it stay, without a department."
        onConfirm={async () => { await http.delete(`${base}/${deleting!.id}`); await departments.mutate(); }}
      />
    </>
  );
}
