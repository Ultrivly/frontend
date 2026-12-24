"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, Card, Dialog, Field, Input, PageHeader, SecretValue, Switch, Textarea } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { PluginInstall, PluginManifest } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

export function Plugins() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/plugins`;
  const installs = useApi<PluginInstall[]>(path, "plugins");
  const catalogue = useApi<PluginManifest[]>("/api/v1/plugins", "plugins").data;
  const [installing, setInstalling] = useState<PluginManifest | "webhook" | null>(null);
  const [credentials, setCredentials] = useState<{ api_token: string | null; signing_secret: string } | null>(null);
  const [removing, setRemoving] = useState<PluginInstall | null>(null);
  const { run } = useAction();
  return (
    <>
      <PageHeader title="Plugins" description="Extend Ultrivly with built-in integrations or your own HTTPS service. Plugin actions can run as workflow steps." actions={<Button onClick={() => setInstalling("webhook")}>Install from URL</Button>} />
      <Loadable error={installs.error} loading={!installs.data}>
        <div className="flex flex-col gap-6">
          <section>
            <h2 className="mb-3 font-semibold">Installed</h2>
            {installs.data?.length === 0 ? <p className="text-muted">Nothing installed yet.</p> : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {installs.data?.map((p) => (
                  <Card key={p.id} title={<span className="flex items-center gap-2">{p.name} <Badge>{p.kind === "builtin" ? "Built in" : `v${p.manifest.version}`}</Badge></span>}
                    description={p.base_url ?? p.plugin_key}
                    actions={<Switch label={`${p.name} enabled`} checked={p.enabled} onChange={(v) => run(async () => { await http.patch(`${path}/${p.id}`, { enabled: v }); await installs.mutate(); }, v ? "Plugin enabled" : "Plugin disabled")} />}>
                    <div className="flex flex-col gap-1 text-muted">
                      {p.permissions.length > 0 && <p>Permissions: {p.permissions.join(", ")}</p>}
                      {p.manifest.events.length > 0 && <p>Receives: {p.manifest.events.join(", ")}</p>}
                      {p.manifest.actions.length > 0 && <p>Actions: {p.manifest.actions.map((a) => a.name).join(", ")}</p>}
                    </div>
                    <Button size="sm" variant="ghost" className="mt-3 px-0 text-danger hover:bg-transparent" onClick={() => setRemoving(p)}>Uninstall</Button>
                  </Card>
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="mb-3 font-semibold">Available</h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {catalogue?.map((m) => (
                <Card key={m.key} title={m.name} actions={<Button size="sm" onClick={() => setInstalling(m)}>Install</Button>}>
                  <p className="text-muted">{m.actions.map((a) => a.name).join(", ") || "No actions"}</p>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </Loadable>
      {installing && <InstallDialog target={installing} onClose={() => setInstalling(null)} onInstalled={(c) => { installs.mutate(); if (c) setCredentials(c); }} />}
      <Dialog open={Boolean(credentials)} onClose={() => setCredentials(null)} title="Plugin credentials" footer={<Button onClick={() => setCredentials(null)}>Done</Button>}>
        {credentials && <div className="flex flex-col gap-3">
          <Alert tone="warning">Store these in your plugin now. They won’t be shown again.</Alert>
          {credentials.api_token && <SecretValue value={credentials.api_token} label="API token" />}
          <SecretValue value={credentials.signing_secret} label="Signing secret" />
        </div>}
      </Dialog>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title={`Uninstall ${removing?.name}?`} description="Its API token is revoked and workflows that use its actions will fail."
        confirmLabel="Uninstall" onConfirm={async () => { await http.delete(`${path}/${removing!.id}`); await installs.mutate(); }} />
    </>
  );
}

function InstallDialog({ target, onClose, onInstalled }: { target: PluginManifest | "webhook"; onClose: () => void; onInstalled: (c?: { api_token: string | null; signing_secret: string }) => void }) {
  const { orgId } = useOrg();
  const [baseUrl, setBaseUrl] = useState("https://");
  const [slackUrl, setSlackUrl] = useState("");
  const [config, setConfig] = useState("{}");
  const { busy, run } = useAction();
  const builtin = target !== "webhook";
  const isSlack = builtin && target.key === "slack_notify";
  return (
    <Dialog open onClose={onClose} title={builtin ? `Install ${target.name}` : "Install a plugin from a URL"}
      description={builtin ? undefined : "Ultrivly reads the plugin’s manifest from {URL}/manifest and asks for the permissions it lists. You must already hold them."}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button disabled={busy} onClick={() => run(async () => {
          if (builtin) {
            const cfg = isSlack ? { webhook_url: slackUrl.trim() } : JSON.parse(config);
            await http.post(`${org(orgId)}/plugins`, { kind: "builtin", plugin_key: target.key, config: cfg });
            onInstalled();
          } else {
            const r = await http.post<{ api_token: string | null; signing_secret: string }>(`${org(orgId)}/plugins`, { kind: "webhook", base_url: baseUrl.trim() });
            onInstalled(r);
          }
          onClose();
        }, "Plugin installed")}>Install</Button>
      </>}>
      {builtin ? (
        isSlack ? (
          <Field label="Slack incoming webhook URL" hint="Create one in Slack under Apps → Incoming Webhooks."><Input value={slackUrl} onChange={(e) => setSlackUrl(e.target.value)} placeholder="https://hooks.slack.com/services/…" autoFocus /></Field>
        ) : (
          <Field label="Configuration (JSON)"><Textarea value={config} onChange={(e) => setConfig(e.target.value)} className="font-mono text-xs" /></Field>
        )
      ) : (
        <Field label="Plugin URL"><Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} autoFocus /></Field>
      )}
    </Dialog>
  );
}
