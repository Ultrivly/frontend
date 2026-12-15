"use client";

import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Badge, Button, Card, Input, PageHeader, SecretValue } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { MailDomain } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

export function MailDomains() {
  const { orgId } = useOrg();
  const path = `${org(orgId)}/mail-domains`;
  const domains = useApi<MailDomain[]>(path, "mail_domains");
  const [domain, setDomain] = useState("");
  const [removing, setRemoving] = useState<MailDomain | null>(null);
  const { busy, run } = useAction();
  return (
    <>
      <PageHeader title="Email domains" description="Send replies from your own address (such as help@acme.com) instead of the default sender. Verify the domain by publishing a DKIM record." />
      <form className="mb-6 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { await http.post(path, { domain: domain.trim() }); setDomain(""); await domains.mutate(); }, "Domain added. Publish the DNS record below, then verify."); }}>
        <Input placeholder="acme.com" value={domain} onChange={(e) => setDomain(e.target.value)} required className="flex-1" aria-label="Domain" />
        <Button type="submit" disabled={busy}>Add domain</Button>
      </form>
      <Loadable error={domains.error} loading={!domains.data}>
        <div className="flex flex-col gap-4">
          {domains.data?.length === 0 && <p className="text-muted">No domains yet. Replies go out from the default sender, with your channel address as Reply-To.</p>}
          {domains.data?.map((d) => (
            <Card
              key={d.id}
              title={<span className="flex items-center gap-2">{d.domain} {d.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Not verified</Badge>}</span>}
              description={d.last_checked_at ? `Last checked ${timeAgo(d.last_checked_at)}` : "Not checked yet"}
              actions={<div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(async () => {
                  const r = await http.post<{ mail_domain: MailDomain }>(`${path}/${d.id}/verify`);
                  await domains.mutate();
                  if (!r.mail_domain.verified) throw new Error("The DNS record wasn’t found or doesn’t match yet. DNS changes can take a while to spread.");
                }, "Domain verified")}>Check now</Button>
                <Button size="sm" variant="ghost" onClick={() => setRemoving(d)}>Remove</Button>
              </div>}
            >
              <p className="mb-3">Publish this TXT record in the DNS for {d.domain}:</p>
              <div className="flex flex-col gap-3">
                <SecretValue value={d.dns_record.name} label="Name" />
                <SecretValue value={d.dns_record.type} label="Type" />
                <SecretValue value={d.dns_record.value} label="Value" />
              </div>
            </Card>
          ))}
        </div>
      </Loadable>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title={`Remove ${removing?.domain}?`} description="Replies go back to using the default sender right away."
        confirmLabel="Remove" onConfirm={async () => { await http.delete(`${path}/${removing!.id}`); await domains.mutate(); }} />
    </>
  );
}
