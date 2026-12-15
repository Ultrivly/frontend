"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction } from "@/components/feedback";
import { Badge, Button, Dialog, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useWorkspaces } from "@/lib/api/hooks";
import type { Trigger, Workflow } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

export const TRIGGERS: Record<Trigger, string> = {
  case_created: "A case is created",
  case_updated: "A case is updated",
  case_status_changed: "A case’s status changes",
  case_assigned: "A case is assigned",
  case_message_added: "A message is added",
  case_sla_breached: "A case breaches its SLA",
};

export function Workflows() {
  const { orgId } = useOrg();
  const workflows = useApi<Workflow[]>(`${org(orgId)}/workflows`, "workflows");
  const workspaces = useWorkspaces(orgId).data;
  const [creating, setCreating] = useState(false);
  return (
    <>
      <PageHeader title="Workflows" description="Automatic rules: when something happens to a case and conditions match, run actions. Changes take effect when you publish." actions={<Button onClick={() => setCreating(true)}>New workflow</Button>} />
      <Loadable error={workflows.error} loading={!workflows.data}>
        <Table headers={["Workflow", "When", "Scope", "Status", "Updated"]}>
          {workflows.data?.map((w) => (
            <tr key={w.id}>
              <td><Link href={`/orgs/${orgId}/settings/workflows/${w.id}`} className="font-medium hover:underline">{w.name}</Link></td>
              <td className="text-muted">{TRIGGERS[w.definition.trigger]}</td>
              <td className="text-muted">{w.workspace_id ? workspaces?.find((x) => x.id === w.workspace_id)?.name : "All workspaces"}</td>
              <td>{w.enabled ? <Badge tone="success">Live</Badge> : w.published_version_id ? <Badge tone="warning">Disabled</Badge> : <Badge>Draft</Badge>}</td>
              <td className="text-muted">{timeAgo(w.updated_at)}</td>
            </tr>
          ))}
          {workflows.data?.length === 0 && <tr><td colSpan={5} className="text-muted">No workflows yet.</td></tr>}
        </Table>
      </Loadable>
      {creating && <CreateDialog onClose={() => setCreating(false)} />}
    </>
  );
}

function CreateDialog({ onClose }: { onClose: () => void }) {
  const { orgId } = useOrg();
  const router = useRouter();
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState<Trigger>("case_created");
  const [workspaceId, setWorkspaceId] = useState("");
  const { busy, run } = useAction();
  return (
    <Dialog open onClose={onClose} title="New workflow" footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !name.trim()} onClick={() => run(async () => {
        const r = await http.post<{ workflow: Workflow }>(`${org(orgId)}/workflows`, {
          name: name.trim(), workspace_id: workspaceId || null,
          definition: { trigger, conditions: [], actions: [{ type: "add_tags", tags: ["auto"] }] },
        });
        router.push(`/orgs/${orgId}/settings/workflows/${r.workflow.id}`);
      })}>Create</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Escalate urgent cases" autoFocus /></Field>
        <Field label="When">
          <Select value={trigger} onChange={(e) => setTrigger(e.target.value as Trigger)}>
            {Object.entries(TRIGGERS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        {workspaces && workspaces.length > 1 && (
          <Field label="Applies to">
            <Select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
              <option value="">All workspaces</option>
              {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </Field>
        )}
      </div>
    </Dialog>
  );
}
