"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAction } from "@/components/feedback";
import { Alert, Button, Dialog, EmptyState, Field, Input, PageHeader, Spinner, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { usePaged } from "@/lib/api/hooks";
import type { Contact } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useOrg } from "@/lib/org-context";

export function ContactList() {
  const { orgId } = useOrg();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const contacts = usePaged<Contact>(`${org(orgId)}/contacts`, { q: q || undefined });

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="px-4 py-5 sm:px-6">
      <PageHeader
        title="Contacts"
        description="Everyone who has contacted you, or that you’ve added."
        actions={
          <>
            <Input type="search" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="w-52 flex-1 sm:w-64 sm:flex-none" aria-label="Search contacts" />
            <Button onClick={() => setCreating(true)}>Add contact</Button>
          </>
        }
      />
      {contacts.error ? (
        <Alert>{contacts.error.message}</Alert>
      ) : contacts.loading ? (
        <Spinner />
      ) : contacts.rows.length === 0 ? (
        <EmptyState title={q ? "No contacts match" : "No contacts yet"}>Contacts are created automatically when someone writes in.</EmptyState>
      ) : (
        <>
          <Table headers={["Name", "Email", "Account", "Added"]}>
            {contacts.rows.map((c) => (
              <tr key={c.id} className="hover:bg-hover">
                <td>
                  <Link href={`/orgs/${orgId}/contacts/${c.id}`} className="font-medium hover:underline">
                    {c.display_name || c.email || "Unnamed"}
                  </Link>
                </td>
                <td className="text-muted">{c.email ?? "—"}</td>
                <td className="text-muted">{c.user_id ? "Has an account" : "—"}</td>
                <td className="text-muted">{dateTime(c.created_at)}</td>
              </tr>
            ))}
          </Table>
          {contacts.hasMore && (
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" disabled={contacts.loadingMore} onClick={contacts.loadMore}>Load more</Button>
            </div>
          )}
        </>
      )}
      {creating && <ContactDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

export function ContactDialog({ contact, onClose, onSaved }: { contact?: Contact; onClose: () => void; onSaved?: (c: Contact) => void }) {
  const { orgId } = useOrg();
  const router = useRouter();
  const [name, setName] = useState(contact?.display_name ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");
  const { busy, run } = useAction();
  return (
    <Dialog
      open
      onClose={onClose}
      title={contact ? "Edit contact" : "Add contact"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={busy || (!name.trim() && !email.trim())}
            onClick={() =>
              run(async () => {
                const body = { display_name: name.trim() || null, email: email.trim() || null };
                const r = contact
                  ? await http.patch<{ contact: Contact }>(`${org(orgId)}/contacts/${contact.id}`, body)
                  : await http.post<{ contact: Contact }>(`${org(orgId)}/contacts`, body);
                onClose();
                if (onSaved) onSaved(r.contact);
                else router.push(`/orgs/${orgId}/contacts/${r.contact.id}`);
              }, contact ? "Contact updated" : "Contact added")
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
