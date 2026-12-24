"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, CheckboxGroup, Dialog, Field, Input, PageHeader, SecretValue, Select, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { ApiCredential } from "@/lib/api/types";
import { dateTime, timeAgo } from "@/lib/format";
import { useMemberName, useOrg } from "@/lib/org-context";
import { PERMISSION_LABELS, usePermissionCatalogue } from "../roles/roles";
import { Loadable, RowActions } from "../shared";

export function ApiKeys() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/api-credentials`;
  const keys = useApi<ApiCredential[]>(path, "api_credentials");
  const memberName = useMemberName();
  const [creating, setCreating] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<ApiCredential | null>(null);
  return (
    <>
      <PageHeader title="API keys" description="Keys for scripts and integrations. Each key has only the permissions you give it, never more than your own." actions={<Button onClick={() => setCreating(true)}>Create key</Button>} />
      <Loadable error={keys.error} loading={!keys.data}>
        <Table headers={["Name", "Key", "Permissions", "Created", "Last used", ""]}>
          {keys.data?.map((k) => {
            const expired = k.expires_at && new Date(k.expires_at) < new Date();
            return (
              <tr key={k.id} className={k.revoked_at ? "opacity-60" : undefined}>
                <td className="font-medium">{k.name} {k.revoked_at ? <Badge>Revoked</Badge> : expired ? <Badge tone="warning">Expired</Badge> : null}</td>
                <td><code className="font-mono text-xs">{k.token_prefix}…</code></td>
                <td className="text-muted">{k.permissions.length}</td>
                <td className="text-muted">{dateTime(k.created_at)}{k.created_by && <> by {memberName(k.created_by)}</>}{k.expires_at && <><br />expires {dateTime(k.expires_at)}</>}</td>
                <td className="text-muted">{k.last_used_at ? timeAgo(k.last_used_at) : "Never"}</td>
                <td><RowActions>{!k.revoked_at && <Button size="sm" variant="ghost" onClick={() => setRevoking(k)}>Revoke</Button>}</RowActions></td>
              </tr>
            );
          })}
          {keys.data?.length === 0 && <tr><td colSpan={6} className="text-muted">No keys yet.</td></tr>}
        </Table>
      </Loadable>
      {creating && <CreateKey onClose={() => setCreating(false)} onCreated={(t) => { setToken(t); keys.mutate(); }} />}
      <Dialog open={Boolean(token)} onClose={() => setToken(null)} title="Your new API key" footer={<Button onClick={() => setToken(null)}>Done</Button>}>
        {token && <div className="flex flex-col gap-3">
          <SecretValue value={token} label="API key" />
          <Alert tone="warning">Copy it now. It won’t be shown again. Send it as <code className="font-mono">Authorization: Bearer …</code>.</Alert>
        </div>}
      </Dialog>
      <ConfirmDialog open={Boolean(revoking)} onClose={() => setRevoking(null)} title={`Revoke ${revoking?.name}?`} description="Anything using it stops working immediately." confirmLabel="Revoke"
        onConfirm={async () => { await http.post(`${path}/${revoking!.id}/revoke`); await keys.mutate(); }} />
    </>
  );
}

function CreateKey({ onClose, onCreated }: { onClose: () => void; onCreated: (token: string) => void }) {
  const { orgId } = useOrg();
  const catalogue = (usePermissionCatalogue().data ?? []).filter((p) => p !== "admin");
  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState<string[]>(["cases.read"]);
  const [expires, setExpires] = useState("90");
  const { busy, run } = useAction();
  return (
    <Dialog open wide onClose={onClose} title="Create API key" footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !name.trim() || permissions.length === 0} onClick={() => run(async () => {
        const r = await http.post<{ token: string }>(`${org(orgId)}/api-credentials`, { name: name.trim(), permissions, expires_in_days: expires ? Number(expires) : null });
        onCreated(r.token); onClose();
      })}>Create key</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="CRM sync" autoFocus /></Field>
          <Field label="Expires">
            <Select value={expires} onChange={(e) => setExpires(e.target.value)}>
              <option value="30">In 30 days</option><option value="90">In 90 days</option><option value="365">In a year</option><option value="">Never</option>
            </Select>
          </Field>
        </div>
        <CheckboxGroup options={catalogue.map((p) => ({ value: p, label: PERMISSION_LABELS[p] ?? p, hint: <code className="font-mono">{p}</code> }))} value={permissions} onChange={setPermissions} />
      </div>
    </Dialog>
  );
}
