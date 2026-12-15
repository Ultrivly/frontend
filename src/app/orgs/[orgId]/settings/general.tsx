"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutate } from "swr";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Button, Card, Checkbox, Field, Input, KeyValue, PageHeader } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { Organization } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "./shared";

export function General() {
  const { orgId, can } = useOrg();
  const path = org(orgId);
  const o = useApi<Organization>(path, "organization");
  return (
    <>
      <PageHeader title="General" />
      <Loadable error={o.error} loading={!o.data}>
        {o.data && <GeneralForm key={o.data.name + o.data.require_mfa + o.data.deleted_at} o={o.data} canDelete={can("organization.delete")} />}
      </Loadable>
    </>
  );
}

function GeneralForm({ o, canDelete }: { o: Organization; canDelete: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(o.name);
  const [requireMfa, setRequireMfa] = useState(o.require_mfa);
  const [deleting, setDeleting] = useState(false);
  const { busy, run } = useAction();
  const path = org(o.id);
  const refresh = () => Promise.all([mutate(path), mutate("/api/v1/me")]);

  return (
    <div className="flex flex-col gap-6">
      {o.deleted_at && (
        <Alert tone="warning">
          <div className="flex items-center justify-between gap-4">
            <span>This organization is scheduled for deletion and will be removed permanently after {o.purge_after ? dateTime(o.purge_after) : "the retention period"}.</span>
            <Button size="sm" disabled={busy} onClick={() => run(async () => { await http.post(`${path}/restore`); await refresh(); }, "Organization restored")}>
              Restore
            </Button>
          </div>
        </Alert>
      )}
      <Card title="Organization">
        <form
          className="flex max-w-md flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await http.patch(path, { name: name.trim(), require_mfa: requireMfa });
              await refresh();
            }, "Settings saved");
          }}
        >
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Checkbox
            label="Require two-step verification"
            hint="Members must verify with an authenticator app or passkey before they can use this organization."
            checked={requireMfa}
            onChange={(e) => setRequireMfa(e.target.checked)}
          />
          <div>
            <Button type="submit" disabled={busy || (name === o.name && requireMfa === o.require_mfa)}>Save</Button>
          </div>
        </form>
      </Card>
      <Card title="Details">
        <KeyValue
          items={[
            ["Organization ID", <code key="s" className="font-mono">{o.slug}</code>],
            ["Help center", <a key="h" href={`/help/${o.slug}`} target="_blank" className="text-accent hover:underline">/help/{o.slug}</a>],
            ["Created", dateTime(o.created_at)],
          ]}
        />
      </Card>
      {canDelete && !o.deleted_at && (
        <Card title="Delete organization" description="Everything in it is hidden right away and removed permanently after the retention period. You can restore it until then.">
          <Button variant="danger" onClick={() => setDeleting(true)}>Delete organization</Button>
        </Card>
      )}
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete ${o.name}?`}
        description="All members lose access immediately."
        confirmText={o.slug}
        onConfirm={async (typed) => {
          await http.post(`${path}/delete`, { confirm: typed });
          await refresh();
          router.refresh();
        }}
      />
    </div>
  );
}
