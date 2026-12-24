"use client";

import { useState } from "react";
import { Button, EmptyState, Input, PageHeader, Select, Table } from "@/components/ui";
import { org } from "@/lib/api/client";
import { usePaged } from "@/lib/api/hooks";
import type { AuditEntry } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useMemberName, useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

export function Audit() {
  const { orgId, members } = useOrg();
  const memberName = useMemberName();
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const [target, setTarget] = useState("");
  const log = usePaged<AuditEntry>(`${org(orgId)}/audit-events`, { action: action || undefined, actor_id: actor || undefined, target_id: target || undefined });
  const who = (e: AuditEntry) => (e.actor_kind === "user" ? memberName(e.actor_id) : e.actor_kind === "api_credential" ? "API key" : e.actor_kind);
  return (
    <>
      <PageHeader title="Audit log" description="Security-relevant and administrative changes, newest first." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input placeholder="Action, e.g. member.removed" value={action} onChange={(e) => setAction(e.target.value.trim())} className="w-full sm:w-64" aria-label="Action" />
        <Select value={actor} onChange={(e) => setActor(e.target.value)} aria-label="Actor">
          <option value="">Anyone</option>
          {members?.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
        </Select>
        <Input placeholder="Target ID" value={target} onChange={(e) => setTarget(e.target.value.trim())} className="w-full font-mono sm:w-80 text-xs" aria-label="Target ID" />
      </div>
      <Loadable error={log.error} loading={log.loading}>
        {log.rows.length === 0 ? <EmptyState title="No matching events" /> : (
          <>
            <Table headers={["When", "Who", "Action", "Target", "Details"]}>
              {log.rows.map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="whitespace-nowrap text-muted">{dateTime(e.occurred_at)}</td>
                  <td>{who(e)}</td>
                  <td><code className="font-mono text-xs">{e.action}</code></td>
                  <td className="text-muted">{e.target_type}{e.target_id && <button className="ml-1 font-mono text-xs hover:text-foreground" onClick={() => setTarget(e.target_id!)} title="Filter by this target">{e.target_id.slice(0, 8)}…</button>}</td>
                  <td className="max-w-72">{Object.keys(e.metadata ?? {}).length > 0 && <code className="block break-all font-mono text-xs text-muted">{JSON.stringify(e.metadata)}</code>}</td>
                </tr>
              ))}
            </Table>
            {log.hasMore && <div className="mt-4 flex justify-center"><Button variant="secondary" disabled={log.loadingMore} onClick={log.loadMore}>Load more</Button></div>}
          </>
        )}
      </Loadable>
    </>
  );
}
