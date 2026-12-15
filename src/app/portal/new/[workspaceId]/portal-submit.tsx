"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, http } from "@/lib/api/client";
import type { PortalCase } from "@/lib/api/types";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { useSession } from "@/lib/session";

export function PortalSubmit() {
  useSession();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <PageHeader title="Contact support" description="Describe what you need. You’ll get replies by email and can follow the request here." />
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            const r = await http.post<{ case: PortalCase }>(`/api/v1/portal/workspaces/${workspaceId}/cases`, { subject, description });
            router.replace(`/portal/cases/${r.case.id}`);
          } catch (err) {
            setError(err instanceof ApiError && err.status === 404 ? "This support portal isn’t available. Check the link you were given." : errorMessage(err));
            setBusy(false);
          }
        }}
      >
        {error && <Alert>{error}</Alert>}
        <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} required autoFocus /></Field>
        <Field label="Details"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={8} /></Field>
        <div><Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send request"}</Button></div>
      </form>
    </>
  );
}
