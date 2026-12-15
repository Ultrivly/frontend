"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback";
import { Badge, Button, EmptyState, PageHeader, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { usePaged } from "@/lib/api/hooks";
import type { Export } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

function size(n: number | null) {
  if (n === null) return "—";
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function Exports() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/exports`;
  const list = usePaged<Export>(path);
  const [confirming, setConfirming] = useState(false);
  const pending = list.rows.some((e) => e.status !== "ready" && e.status !== "failed");
  return (
    <>
      <PageHeader title="Data exports" description="Download everything in this organization, or one contact’s data (start that from their contact page). Archives expire after a while." actions={<Button onClick={() => setConfirming(true)}>Export everything</Button>} />
      <Loadable error={list.error} loading={list.loading}>
        {list.rows.length === 0 ? <EmptyState title="No exports yet" /> : (
          <Table headers={["Requested", "Scope", "Status", "Size", ""]}>
            {list.rows.map((e) => (
              <tr key={e.id}>
                <td className="text-muted">{dateTime(e.created_at)}</td>
                <td>{e.contact_id ? "One contact" : "Whole organization"}</td>
                <td>
                  <Badge tone={e.status === "ready" ? "success" : e.status === "failed" ? "danger" : "neutral"}>{e.status}</Badge>
                  {e.error && <p className="text-xs text-danger">{e.error}</p>}
                </td>
                <td className="text-muted">{size(e.size_bytes)}</td>
                <td className="text-right">
                  {e.status === "ready" && (!e.expires_at || new Date(e.expires_at) > new Date()) ? (
                    <a href={`${path}/${e.id}/download`} className="text-accent hover:underline">Download</a>
                  ) : e.expires_at && new Date(e.expires_at) < new Date() ? <span className="text-muted">Expired</span> : null}
                </td>
              </tr>
            ))}
          </Table>
        )}
        {pending && <p className="mt-3 text-muted"><Button size="sm" variant="ghost" onClick={() => list.mutate()}>Refresh</Button> An export is still being prepared.</p>}
      </Loadable>
      <ConfirmDialog open={confirming} onClose={() => setConfirming(false)} tone="primary" confirmLabel="Start export" title="Export the whole organization?" description="The archive includes every case, message, contact and attachment. Store it securely."
        onConfirm={async () => { await http.post(path, { contact_id: null }); await list.mutate(); }} />
    </>
  );
}
