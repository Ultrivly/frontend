"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, Checkbox, CheckboxGroup, Dialog, Field, Input, PageHeader, SecretValue, Spinner, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, usePaged } from "@/lib/api/hooks";
import { WEBHOOK_EVENTS, type Webhook, type WebhookDelivery } from "@/lib/api/types";
import { dateTime, timeAgo } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

export function Webhooks() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/webhooks`;
  const hooks = useApi<Webhook[]>(path, "webhooks");
  const [editing, setEditing] = useState<Webhook | "new" | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [rotating, setRotating] = useState<Webhook | null>(null);
  const [deleting, setDeleting] = useState<Webhook | null>(null);
  const [log, setLog] = useState<Webhook | null>(null);
  return (
    <>
      <PageHeader title="Webhooks" description="Ultrivly POSTs signed events to your HTTPS endpoints as things happen." actions={<Button onClick={() => setEditing("new")}>Add endpoint</Button>} />
      <Loadable error={hooks.error} loading={!hooks.data}>
        <Table headers={["Endpoint", "Events", "Status", ""]}>
          {hooks.data?.map((h) => (
            <tr key={h.id}>
              <td><p className="max-w-80 truncate font-medium">{h.url}</p>{h.description && <p className="text-xs text-muted">{h.description}</p>}</td>
              <td className="text-muted">{h.events.includes("*") ? "All events" : `${h.events.length} event${h.events.length === 1 ? "" : "s"}`}</td>
              <td>{h.enabled ? <Badge tone="success">On</Badge> : <Badge>Off</Badge>}</td>
              <td><RowActions>
                <Button size="sm" variant="ghost" onClick={() => setLog(h)}>Deliveries</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(h)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => setRotating(h)}>New secret</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(h)}>Delete</Button>
              </RowActions></td>
            </tr>
          ))}
          {hooks.data?.length === 0 && <tr><td colSpan={4} className="text-muted">No endpoints yet.</td></tr>}
        </Table>
      </Loadable>
      {editing && <WebhookDialog hook={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={(s) => { hooks.mutate(); if (s) setSecret(s); }} />}
      <SecretDialog secret={secret} onClose={() => setSecret(null)} />
      {log && <DeliveriesDialog hook={log} onClose={() => setLog(null)} />}
      <ConfirmDialog open={Boolean(rotating)} onClose={() => setRotating(null)} tone="primary" confirmLabel="Create new secret" title="Replace the signing secret?" description="The old secret stops working right away. Update your endpoint before the next event."
        onConfirm={async () => { const r = await http.post<{ secret: string }>(`${path}/${rotating!.id}/rotate-secret`); setSecret(r.secret); }} />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete this endpoint?" description={deleting?.url}
        onConfirm={async () => { await http.delete(`${path}/${deleting!.id}`); await hooks.mutate(); }} />
    </>
  );
}

function SecretDialog({ secret, onClose }: { secret: string | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(secret)} onClose={onClose} title="Signing secret" footer={<Button onClick={onClose}>Done</Button>}>
      {secret && <div className="flex flex-col gap-3">
        <SecretValue value={secret} label="Secret" />
        <Alert tone="warning">Copy it now. It won’t be shown again. Verify each delivery’s Ultrivly-Signature header with it.</Alert>
      </div>}
    </Dialog>
  );
}

function WebhookDialog({ hook, onClose, onSaved }: { hook?: Webhook; onClose: () => void; onSaved: (secret?: string) => void }) {
  const { orgId } = useOrg();
  const [url, setUrl] = useState(hook?.url ?? "https://");
  const [description, setDescription] = useState(hook?.description ?? "");
  const [all, setAll] = useState(hook ? hook.events.includes("*") : true);
  const [events, setEvents] = useState<string[]>(hook?.events.filter((e) => e !== "*") ?? []);
  const [enabled, setEnabled] = useState(hook?.enabled ?? true);
  const { busy, run } = useAction();
  return (
    <Dialog open wide onClose={onClose} title={hook ? "Edit endpoint" : "Add endpoint"} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !url.startsWith("https://") || (!all && events.length === 0)} onClick={() => run(async () => {
        const body = { url: url.trim(), description, events: all ? ["*"] : events, enabled };
        if (hook) { await http.patch(`${org(orgId)}/webhooks/${hook.id}`, body); onSaved(); }
        else { const r = await http.post<{ secret: string }>(`${org(orgId)}/webhooks`, body); onSaved(r.secret); }
        onClose();
      }, "Endpoint saved")}>Save</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <Field label="URL" hint="Must be a public HTTPS address."><Input value={url} onChange={(e) => setUrl(e.target.value)} autoFocus /></Field>
        <Field label="Description"><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Checkbox label="Send all events" checked={all} onChange={(e) => setAll(e.target.checked)} />
        {!all && <CheckboxGroup options={WEBHOOK_EVENTS.map((e) => ({ value: e, label: <code className="font-mono">{e}</code> }))} value={events} onChange={setEvents} />}
        <Checkbox label="Enabled" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
      </div>
    </Dialog>
  );
}

function DeliveriesDialog({ hook, onClose }: { hook: Webhook; onClose: () => void }) {
  const { orgId } = useOrg();
  const deliveries = usePaged<WebhookDelivery>(`${org(orgId)}/webhooks/${hook.id}/deliveries`);
  const { busy, run } = useAction();
  return (
    <Dialog open wide onClose={onClose} title="Recent deliveries" description={`${hook.url} · kept for 30 days`} footer={<Button onClick={onClose}>Close</Button>}>
      {deliveries.error ? <Alert>{deliveries.error.message}</Alert> : deliveries.loading ? <Spinner /> : deliveries.rows.length === 0 ? <p className="text-muted">No deliveries yet.</p> : (
        <ul className="divide-y divide-border">
          {deliveries.rows.map((d) => (
            <li key={d.id} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p><code className="font-mono">{d.event_kind}</code> <Badge tone={d.status === "delivered" ? "success" : d.status === "failed" || d.status === "dead" ? "danger" : "neutral"}>{d.status}</Badge></p>
                <p className="text-xs text-muted">{dateTime(d.created_at)} · {d.attempts} attempt{d.attempts === 1 ? "" : "s"}{d.response_status ? ` · HTTP ${d.response_status}` : ""}{d.delivered_at ? ` · delivered ${timeAgo(d.delivered_at)}` : ""}</p>
                {d.last_error && <p className="truncate text-xs text-danger">{d.last_error}</p>}
              </div>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(async () => { await http.post(`${org(orgId)}/webhook-deliveries/${d.id}/redeliver`); await deliveries.mutate(); }, "Queued for redelivery")}>Redeliver</Button>
            </li>
          ))}
          {deliveries.hasMore && <li className="pt-2"><Button size="sm" variant="secondary" onClick={deliveries.loadMore}>Load more</Button></li>}
        </ul>
      )}
    </Dialog>
  );
}
