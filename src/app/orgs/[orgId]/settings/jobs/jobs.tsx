"use client";

import { useState } from "react";
import { useAction } from "@/components/feedback";
import { Badge, Button, EmptyState, Input, PageHeader, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { usePaged } from "@/lib/api/hooks";
import type { Job } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

const TONE = { queued: "neutral", running: "accent", succeeded: "success", dead: "danger" } as const;

export function Jobs() {
  const { orgId } = useOrg();
  const [state, setState] = useState("dead");
  const [kind, setKind] = useState("");
  const jobs = usePaged<Job>(`${org(orgId)}/jobs`, { state: state || undefined, kind: kind || undefined }, { sendLimit: false });
  const { busy, run } = useAction();
  return (
    <>
      <PageHeader title="Background jobs" description="Email sending, webhooks, workflows and exports run in the background. Jobs that keep failing end up dead and can be retried." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={state} onChange={(e) => setState(e.target.value)} aria-label="State">
          <option value="">Any state</option><option value="queued">Queued</option><option value="running">Running</option><option value="succeeded">Succeeded</option><option value="dead">Dead</option>
        </Select>
        <Input placeholder="Kind, e.g. email" value={kind} onChange={(e) => setKind(e.target.value.trim())} className="w-56 max-w-full flex-1 sm:flex-none" aria-label="Kind" />
      </div>
      <Loadable error={jobs.error} loading={jobs.loading}>
        {jobs.rows.length === 0 ? <EmptyState title={state === "dead" ? "No dead jobs" : "No jobs"}>{state === "dead" && "Everything that failed has been retried or succeeded."}</EmptyState> : (
          <>
            <Table headers={["Kind", "State", "Attempts", "Created", "Error", ""]}>
              {jobs.rows.map((j) => (
                <tr key={j.id} className="align-top">
                  <td><code className="font-mono text-xs">{j.kind}</code></td>
                  <td><Badge tone={TONE[j.state as keyof typeof TONE] ?? "neutral"}>{j.state}</Badge></td>
                  <td className="text-muted">{j.attempts}/{j.max_attempts}</td>
                  <td className="whitespace-nowrap text-muted">{dateTime(j.created_at)}</td>
                  <td className="max-w-80 break-words text-xs text-danger">{j.last_error}</td>
                  <td className="text-right">{j.state === "dead" && <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(async () => { await http.post(`${org(orgId)}/jobs/${j.id}/retry`); await jobs.mutate(); }, "Job queued again")}>Retry</Button>}</td>
                </tr>
              ))}
            </Table>
            {jobs.hasMore && <div className="mt-4 flex justify-center"><Button variant="secondary" onClick={jobs.loadMore}>Load more</Button></div>}
          </>
        )}
      </Loadable>
    </>
  );
}
