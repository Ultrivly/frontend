"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CustomFieldInputs, RequesterPicker, useCustomFields, type RequesterValue } from "@/components/cases/fields";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input, PageHeader, Select, TagInput, Textarea } from "@/components/ui";
import { ApiError, http, org } from "@/lib/api/client";
import { useCaseSettings, useTeams, useWorkspaces } from "@/lib/api/hooks";
import type { Case } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";

export function NewCase() {
  const { orgId, members } = useOrg();
  const router = useRouter();
  const params = useSearchParams();
  const settings = useCaseSettings(orgId).data;
  const workspaces = useWorkspaces(orgId).data?.filter((w) => !w.deleted_at);
  const teams = useTeams(orgId).data?.filter((t) => !t.archived_at);
  const fields = useCustomFields().data ?? [];

  const [pickedWorkspace, setWorkspaceId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [requester, setRequester] = useState<RequesterValue | null>(null);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [teamId, setTeamId] = useState("");
  const [assignee, setAssignee] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [custom, setCustom] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workspaceId = pickedWorkspace || workspaces?.[0]?.id || "";

  // Starting a case from a contact's page fills in the requester.
  const contactId = params.get("contact");
  useEffect(() => {
    if (!contactId) return;
    http.get<{ contact: import("@/lib/api/types").Contact }>(`${org(orgId)}/contacts/${contactId}`).then(
      ({ contact }) => setRequester({ contact }),
      () => {},
    );
  }, [contactId, orgId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!requester) {
      setError("Choose a requester, or enter their email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { case: created } = await http.post<{ case: Case }>(`${org(orgId)}/cases`, {
        workspace_id: workspaceId,
        subject,
        description,
        requester: "contact" in requester ? { contact_id: requester.contact.id } : { email: requester.email, name: requester.name || null },
        status: status || null,
        priority: priority || null,
        team_id: teamId || null,
        assignee_user_id: assignee || null,
        tags,
        category: category || null,
        custom_fields: custom,
      });
      router.replace(`/orgs/${orgId}/cases/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError && err.field ? `${err.field}: ${err.message}` : errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
      <PageHeader
        title="New case"
        back={<Link href={`/orgs/${orgId}/cases`} className="text-muted hover:text-foreground">← Cases</Link>}
      />
      <form onSubmit={submit} className="flex flex-col gap-5">
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {workspaces && workspaces.length > 1 && (
            <Field label="Workspace" className="sm:col-span-2">
              <Select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Requester" className="sm:col-span-2">
            <RequesterPicker value={requester} onChange={setRequester} />
          </Field>
          <Field label="Subject" className="sm:col-span-2">
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} required autoFocus />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={6} />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Default</option>
              {settings?.statuses.map((s) => <option key={s.id} value={s.key}>{s.label}</option>)}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="">Default</option>
              {settings?.priorities.map((p) => <option key={p.id} value={p.key}>{p.label}</option>)}
            </Select>
          </Field>
          <Field label="Team">
            <Select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">None</option>
              {teams?.filter((t) => t.workspace_id === workspaceId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Assignee">
            <Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {members?.filter((m) => m.status === "active").map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
            </Select>
          </Field>
          <Field label="Category">
            <Input value={category} onChange={(e) => setCategory(e.target.value)} />
          </Field>
          <Field label="Tags">
            <TagInput value={tags} onChange={setTags} placeholder="Type and press Enter" />
          </Field>
          <CustomFieldInputs fields={fields} value={custom} onChange={setCustom} />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={busy || !workspaceId}>{busy ? "Creating…" : "Create case"}</Button>
          <Link href={`/orgs/${orgId}/cases`} className="inline-flex h-9 pointer-coarse:h-10 items-center px-3.5 text-muted hover:text-foreground">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
