"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, Card, Checkbox, Dialog, Field, Input, PageHeader, SecretValue, Select, Switch, TagInput, Textarea } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useRoles } from "@/lib/api/hooks";
import type { SsoConnection } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

export function Sso() {
  const { orgId, org: current } = useOrg();
  const path = `${org(orgId)}/sso-connections`;
  const conns = useApi<SsoConnection[]>(path, "connections");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SsoConnection | null>(null);
  const [metadataFor, setMetadataFor] = useState<SsoConnection | null>(null);
  const [deleting, setDeleting] = useState<SsoConnection | null>(null);
  const { run } = useAction();
  const toggle = (c: SsoConnection, patch: Partial<SsoConnection>) => run(async () => { await http.patch(`${path}/${c.id}`, patch); await conns.mutate(); }, "Saved");
  return (
    <>
      <PageHeader title="Single sign-on" description={<>Let members sign in through your identity provider (Okta, Entra ID, Google Workspace and others) with OIDC or SAML. They choose “Sign in with SSO” and enter <code className="font-mono">{current?.slug}</code>.</>} actions={<Button onClick={() => setCreating(true)}>Add connection</Button>} />
      <Loadable error={conns.error} loading={!conns.data}>
        <div className="flex flex-col gap-4">
          {conns.data?.length === 0 && <p className="text-muted">No connections yet.</p>}
          {conns.data?.map((c) => (
            <Card key={c.id} title={<span className="flex items-center gap-2">{c.name} <Badge>{c.protocol.toUpperCase()}</Badge> {c.enforced && <Badge tone="warning">Required</Badge>}</span>}
              actions={<Switch label="Enabled" checked={c.enabled} onChange={(v) => toggle(c, { enabled: v })} />}>
              <div className="flex flex-col gap-3">
                {c.issuer_url && <p className="text-muted">Issuer: {c.issuer_url}</p>}
                <p className="text-muted">Email domains: {c.email_domains.join(", ") || "any"}</p>
                {c.saml && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <SecretValue value={c.saml.entity_id} label="Entity ID (audience)" />
                    <SecretValue value={c.saml.acs_url} label="ACS URL" />
                    <a href={`/auth/saml/${c.id}/metadata`} target="_blank" className="text-accent hover:underline">Download service provider metadata</a>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(c)}>Edit</Button>
                  {c.protocol === "saml" && <Button size="sm" variant="secondary" onClick={() => setMetadataFor(c)}>Replace IdP metadata</Button>}
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(c)}>Delete</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Loadable>
      {creating && <CreateDialog onClose={() => setCreating(false)} onSaved={() => conns.mutate()} />}
      {editing && <EditDialog c={editing} onClose={() => setEditing(null)} onSaved={() => conns.mutate()} />}
      {metadataFor && <MetadataDialog c={metadataFor} onClose={() => setMetadataFor(null)} />}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title={`Delete ${deleting?.name}?`} description="Members who only sign in through it will need another way in, such as a password reset."
        onConfirm={async () => { await http.delete(`${path}/${deleting!.id}`); await conns.mutate(); }} />
    </>
  );
}

function PolicyFields({ domains, setDomains, jit, setJit, roleId, setRoleId, enforced, setEnforced }: {
  domains: string[]; setDomains: (v: string[]) => void; jit: boolean; setJit: (v: boolean) => void;
  roleId: string; setRoleId: (v: string) => void; enforced: boolean; setEnforced: (v: boolean) => void;
}) {
  const { orgId } = useOrg();
  const roles = useRoles(orgId).data;
  return (
    <>
      <Field label="Email domains" hint="Only these domains may sign in through this connection."><TagInput value={domains} onChange={setDomains} placeholder="acme.com" /></Field>
      <Checkbox label="Create accounts on first sign-in" hint="Anyone your provider lets through joins with the default role." checked={jit} onChange={(e) => setJit(e.target.checked)} />
      {jit && (
        <Field label="Default role">
          <Select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            <option value="">Choose…</option>
            {roles?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        </Field>
      )}
      <Checkbox label="Require SSO" hint="Members must sign in through this connection to use the organization. Keep a way in before turning this on." checked={enforced} onChange={(e) => setEnforced(e.target.checked)} />
    </>
  );
}

function CreateDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const [protocol, setProtocol] = useState<"oidc" | "saml">("oidc");
  const [name, setName] = useState("");
  const [issuer, setIssuer] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [xml, setXml] = useState("");
  const [domains, setDomains] = useState<string[]>([]);
  const [jit, setJit] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [enforced, setEnforced] = useState(false);
  const { busy, run } = useAction();
  return (
    <Dialog open wide onClose={onClose} title="Add SSO connection" footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !name.trim()} onClick={() => run(async () => {
        await http.post(`${org(orgId)}/sso-connections`, {
          protocol, name: name.trim(),
          issuer_url: protocol === "oidc" ? issuer.trim() : null, client_id: protocol === "oidc" ? clientId.trim() : null,
          client_secret: protocol === "oidc" ? clientSecret : null, idp_metadata_xml: protocol === "saml" ? xml : null,
          email_domains: domains, jit_provisioning: jit, default_role_id: roleId || null, enforced,
        });
        onSaved(); onClose();
      }, "Connection added")}>Add connection</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <Field label="Protocol">
          <Select value={protocol} onChange={(e) => setProtocol(e.target.value as "oidc" | "saml")}>
            <option value="oidc">OpenID Connect</option><option value="saml">SAML 2.0</option>
          </Select>
        </Field>
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Okta" autoFocus /></Field>
        {protocol === "oidc" ? (
          <>
            <Field label="Issuer URL"><Input value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="https://acme.okta.com" /></Field>
            <Field label="Client ID"><Input value={clientId} onChange={(e) => setClientId(e.target.value)} /></Field>
            <Field label="Client secret"><Input type="password" value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} autoComplete="off" /></Field>
            <p className="text-muted">Redirect URI to register with your provider: <code className="font-mono">{typeof window !== "undefined" && window.location.origin}/auth/oidc/callback</code></p>
          </>
        ) : (
          <Field label="Identity provider metadata (XML)"><Textarea value={xml} onChange={(e) => setXml(e.target.value)} rows={6} className="font-mono text-xs" /></Field>
        )}
        <PolicyFields {...{ domains, setDomains, jit, setJit, roleId, setRoleId, enforced, setEnforced }} />
      </div>
    </Dialog>
  );
}

function EditDialog({ c, onClose, onSaved }: { c: SsoConnection; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const [domains, setDomains] = useState(c.email_domains);
  const [jit, setJit] = useState(c.jit_provisioning);
  const [roleId, setRoleId] = useState(c.default_role_id ?? "");
  const [enforced, setEnforced] = useState(c.enforced);
  const [secret, setSecret] = useState("");
  const { busy, run } = useAction();
  return (
    <Dialog open wide onClose={onClose} title={`Edit ${c.name}`} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy} onClick={() => run(async () => {
        await http.patch(`${org(orgId)}/sso-connections/${c.id}`, { email_domains: domains, jit_provisioning: jit, default_role_id: roleId || null, enforced, client_secret: secret || undefined });
        onSaved(); onClose();
      }, "Connection saved")}>Save</Button>
    </>}>
      <div className="flex flex-col gap-4">
        {c.protocol === "oidc" && <Field label="New client secret" hint="Leave empty to keep the current one."><Input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" /></Field>}
        <PolicyFields {...{ domains, setDomains, jit, setJit, roleId, setRoleId, enforced, setEnforced }} />
      </div>
    </Dialog>
  );
}

function MetadataDialog({ c, onClose }: { c: SsoConnection; onClose: () => void }) {
  const { orgId } = useOrg();
  const [xml, setXml] = useState("");
  const { busy, run } = useAction();
  return (
    <Dialog open wide onClose={onClose} title="Replace identity provider metadata" description="Use this when your provider rotates its signing certificate." footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !xml.trim()} onClick={() => run(async () => { await http.put(`${org(orgId)}/sso-connections/${c.id}/saml-metadata`, { idp_metadata_xml: xml }); onClose(); }, "Metadata replaced")}>Save</Button>
    </>}>
      <Textarea value={xml} onChange={(e) => setXml(e.target.value)} rows={10} className="w-full font-mono text-xs" aria-label="Metadata XML" />
    </Dialog>
  );
}
