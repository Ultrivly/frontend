"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, Checkbox, Dialog, Field, Input, PageHeader, SecretValue, Select, TagInput, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useWorkspaces } from "@/lib/api/hooks";
import type { Channel } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

const KINDS = { email: "Email", chat: "Chat widget", social: "Social" } as const;

function origin() {
  return typeof window === "undefined" ? "" : window.location.origin;
}

export function Channels() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/channels`;
  const channels = useApi<Channel[]>(path, "channels");
  const workspaces = useWorkspaces(orgId).data;
  const [editing, setEditing] = useState<Channel | "new" | null>(null);
  const [setup, setSetup] = useState<{ channel: Channel; secret: string } | null>(null);
  const [rotating, setRotating] = useState<Channel | null>(null);
  const [deleting, setDeleting] = useState<Channel | null>(null);
  const [embed, setEmbed] = useState<Channel | null>(null);

  return (
    <>
      <PageHeader title="Channels" description="Where cases come from: inbound email, the website chat widget, and social messaging relays." actions={<Button onClick={() => setEditing("new")}>Add channel</Button>} />
      <Loadable error={channels.error} loading={!channels.data}>
        <Table headers={["Channel", "Type", "Workspace", "Address / origins", "Status", ""]}>
          {channels.data?.map((c) => (
            <tr key={c.id}>
              <td className="font-medium">{c.name}</td>
              <td className="text-muted">{KINDS[c.kind]}</td>
              <td className="text-muted">{workspaces?.find((w) => w.id === c.workspace_id)?.name}</td>
              <td className="max-w-56 truncate text-muted">{c.kind === "email" ? c.address : c.kind === "chat" ? c.allowed_origins.join(", ") : "—"}</td>
              <td>{c.enabled ? <Badge tone="success">On</Badge> : <Badge>Off</Badge>}</td>
              <td><RowActions>
                {c.kind === "chat" && <Button size="sm" variant="ghost" onClick={() => setEmbed(c)}>Embed</Button>}
                {c.kind !== "chat" && <Button size="sm" variant="ghost" onClick={() => setSetup({ channel: c, secret: "" })}>Setup</Button>}
                <Button size="sm" variant="ghost" onClick={() => setEditing(c)}>Edit</Button>
                {c.kind !== "chat" && <Button size="sm" variant="ghost" onClick={() => setRotating(c)}>New secret</Button>}
                <Button size="sm" variant="ghost" onClick={() => setDeleting(c)}>Delete</Button>
              </RowActions></td>
            </tr>
          ))}
          {channels.data?.length === 0 && <tr><td colSpan={6} className="text-muted">No channels yet. Cases can still be created by agents and the API.</td></tr>}
        </Table>
      </Loadable>
      {editing && (
        <ChannelDialog
          channel={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(channel, secret) => {
            channels.mutate();
            if (secret) setSetup({ channel, secret });
            if (secret && channel.kind === "chat") { setSetup(null); setEmbed(channel); }
          }}
        />
      )}
      {setup && <SetupDialog channel={setup.channel} secret={setup.secret} onClose={() => setSetup(null)} />}
      {embed && <EmbedDialog channel={embed} onClose={() => setEmbed(null)} />}
      <ConfirmDialog
        open={Boolean(rotating)}
        onClose={() => setRotating(null)}
        tone="primary"
        confirmLabel="Create new secret"
        title={`Replace the signing secret for ${rotating?.name}?`}
        description="The old secret stops working immediately. Update your relay with the new one right away."
        onConfirm={async () => {
          const { secret } = await http.post<{ secret: string }>(`${path}/${rotating!.id}/rotate-secret`);
          setSetup({ channel: rotating!, secret });
        }}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="New messages to it are rejected. Existing cases stay."
        onConfirm={async () => { await http.delete(`${path}/${deleting!.id}`); await channels.mutate(); }}
      />
    </>
  );
}

function ChannelDialog({ channel, onClose, onSaved }: { channel?: Channel; onClose: () => void; onSaved: (c: Channel, secret?: string) => void }) {
  const { orgId } = useOrg();
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const [kind, setKind] = useState<Channel["kind"]>(channel?.kind ?? "email");
  const [name, setName] = useState(channel?.name ?? "");
  const [workspaceId, setWorkspaceId] = useState(channel?.workspace_id ?? "");
  const [address, setAddress] = useState(channel?.address ?? "");
  const [origins, setOrigins] = useState<string[]>(channel?.allowed_origins ?? []);
  const [enabled, setEnabled] = useState(channel?.enabled ?? true);
  const { busy, run } = useAction();
  const ws = workspaceId || workspaces?.[0]?.id || "";
  return (
    <Dialog open onClose={onClose} title={channel ? "Edit channel" : "Add channel"} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !name.trim()} onClick={() => run(async () => {
        const body = { workspace_id: ws, kind, name: name.trim(), address: kind === "email" ? address.trim() : null, allowed_origins: kind === "chat" ? origins : [], enabled };
        if (channel) {
          const r = await http.patch<{ channel: Channel }>(`${org(orgId)}/channels/${channel.id}`, body);
          onSaved(r.channel);
        } else {
          const r = await http.post<{ channel: Channel; secret: string }>(`${org(orgId)}/channels`, body);
          onSaved(r.channel, r.secret);
        }
        onClose();
      }, "Channel saved")}>Save</Button>
    </>}>
      <div className="flex flex-col gap-4">
        {!channel && (
          <Field label="Type">
            <Select value={kind} onChange={(e) => setKind(e.target.value as Channel["kind"])}>
              {Object.entries(KINDS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder={kind === "email" ? "Support inbox" : kind === "chat" ? "Website chat" : "Instagram"} /></Field>
        {!channel && workspaces && workspaces.length > 1 && (
          <Field label="Workspace">
            <Select value={ws} onChange={(e) => setWorkspaceId(e.target.value)}>
              {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </Field>
        )}
        {kind === "email" && <Field label="Email address" hint="The address customers write to, such as help@acme.com."><Input type="email" value={address} onChange={(e) => setAddress(e.target.value)} required /></Field>}
        {kind === "chat" && (
          <Field label="Websites allowed to embed it" hint="Full origins, such as https://www.acme.com. Add this app’s own address to try the test page.">
            <TagInput value={origins} onChange={setOrigins} placeholder="https://www.example.com" />
          </Field>
        )}
        <Checkbox label="Enabled" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
      </div>
    </Dialog>
  );
}

function SetupDialog({ channel, secret, onClose }: { channel: Channel; secret: string; onClose: () => void }) {
  const url = `${origin()}/api/v1/inbound/${channel.id}/${channel.kind === "email" ? "email" : "social"}`;
  return (
    <Dialog open wide onClose={onClose} title={`Connect ${channel.name}`} footer={<Button onClick={onClose}>Done</Button>}>
      <div className="flex flex-col gap-4">
        <p>
          {channel.kind === "email"
            ? <>Point <strong>{channel.address}</strong> at an email provider or relay that can POST each message as signed JSON to this URL. See the email guide for the message format.</>
            : <>Have your messaging relay POST each message as signed JSON to this URL.</>}
        </p>
        <SecretValue value={url} label="Inbound URL" />
        {secret ? (
          <>
            <SecretValue value={secret} label="Signing secret" />
            <Alert tone="warning">Copy the secret now. It won’t be shown again. Sign each request with HMAC-SHA256 of “timestamp.body” and send it as the Ultrivly-Signature header.</Alert>
          </>
        ) : (
          <p className="text-muted">The signing secret was shown when the channel was created. If you’ve lost it, create a new one.</p>
        )}
      </div>
    </Dialog>
  );
}

function EmbedDialog({ channel, onClose }: { channel: Channel; onClose: () => void }) {
  const snippet = `<script src="${origin()}/ultrivly-chat.js" data-channel="${channel.id}" data-api="${origin()}" defer></script>`;
  return (
    <Dialog open wide onClose={onClose} title={`Add ${channel.name} to your website`} footer={<Button onClick={onClose}>Done</Button>}>
      <div className="flex flex-col gap-4">
        <p>Paste this before the closing <code className="font-mono">&lt;/body&gt;</code> tag on every page that should show the chat button.</p>
        <SecretValue value={snippet} label="Embed code" />
        {channel.allowed_origins.length === 0 ? (
          <Alert tone="warning">No websites are allowed yet. Edit the channel and add your site’s origin, or the widget can’t connect.</Alert>
        ) : (
          <p className="text-muted">Allowed on: {channel.allowed_origins.join(", ")}</p>
        )}
        <a href={`/chat/${channel.id}`} target="_blank" className="text-accent hover:underline">Open a test page</a>
      </div>
    </Dialog>
  );
}
