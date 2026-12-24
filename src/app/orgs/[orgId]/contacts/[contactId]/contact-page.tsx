"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CaseTable } from "@/components/cases/case-table";
import { useAction } from "@/components/feedback";
import { Alert, Button, Card, KeyValue, PageHeader, Spinner } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, usePaged } from "@/lib/api/hooks";
import type { Case, Contact, Export } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";
import { ContactDialog } from "../contact-list";

export function ContactPage() {
  const { contactId } = useParams<{ contactId: string }>();
  const { orgId, can } = useOrg();
  const path = `${org(orgId)}/contacts/${contactId}`;
  const contact = useApi<Contact>(path, "contact");
  const cases = usePaged<Case>(`${org(orgId)}/cases`, { requester_contact_id: contactId });
  const [editing, setEditing] = useState(false);
  const { busy, run } = useAction();

  if (contact.error) return <div className="p-4 sm:p-6"><Alert>{contact.error.status === 404 ? "This contact doesn’t exist." : contact.error.message}</Alert></div>;
  if (!contact.data) return <div className="p-4 sm:p-6"><Spinner /></div>;
  const c = contact.data;

  return (
    <div className="px-4 py-5 sm:px-6">
      <PageHeader
        back={<Link href={`/orgs/${orgId}/contacts`} className="text-muted hover:text-foreground">← Contacts</Link>}
        title={c.display_name || c.email || "Unnamed contact"}
        actions={
          <>
            <Link
              href={`/orgs/${orgId}/cases/new?contact=${c.id}`}
              className="inline-flex h-9 pointer-coarse:h-10 items-center rounded-md bg-accent px-3.5 font-medium text-white hover:brightness-110"
            >
              New case
            </Link>
            <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
            {can("data.export") && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  run(
                    () => http.post<{ export: Export }>(`${org(orgId)}/exports`, { contact_id: c.id }),
                    "Export started. Download it from Settings → Data exports when it’s ready.",
                  )
                }
              >
                Export their data
              </Button>
            )}
          </>
        }
      />
      <Card className="mb-6">
        <KeyValue
          items={[
            ["Email", c.email ?? "—"],
            ["Account", c.user_id ? "Has an Ultrivly account (can use the portal)" : "No account"],
            ["Added", dateTime(c.created_at)],
            ["Updated", dateTime(c.updated_at)],
          ]}
        />
      </Card>
      <h2 className="mb-3 font-semibold">Cases</h2>
      <CaseTable
        rows={cases.rows}
        loading={cases.loading}
        error={cases.error}
        hasMore={cases.hasMore}
        loadingMore={cases.loadingMore}
        onLoadMore={cases.loadMore}
        empty={{ title: "No cases from this contact" }}
      />
      {editing && <ContactDialog contact={c} onClose={() => setEditing(false)} onSaved={(updated) => contact.mutate(updated, { revalidate: false })} />}
    </div>
  );
}
