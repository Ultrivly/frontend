"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { mutate } from "swr";
import { ApiError, http } from "@/lib/api/client";
import type { Organization } from "@/lib/api/types";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input } from "@/components/ui";

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function NewOrg() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [workspace, setWorkspace] = useState("Support");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await http.post<{ organization: Organization }>("/api/v1/orgs", {
        name,
        slug,
        workspace_name: workspace,
        workspace_slug: slugify(workspace) || "support",
      });
      await mutate("/api/v1/me");
      router.replace(`/orgs/${result.organization.id}/cases`);
    } catch (e) {
      setError(e instanceof ApiError ? e : errorMessage(e));
      setBusy(false);
    }
  }

  const fieldError = (f: string) => (error instanceof ApiError && error.field === f ? error.message : null);
  const general =
    error instanceof ApiError
      ? error.field
        ? null
        : error.status === 409
          ? "That organization ID is taken. Choose another."
          : error.message
      : error;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Create an organization</h1>
        <p className="mt-1 text-muted">You’ll be its admin. You can invite your team next.</p>
      </div>
      {general && <Alert>{general}</Alert>}
      <Field label="Organization name" error={fieldError("name")}>
        <Input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugEdited) setSlug(slugify(e.target.value));
          }}
          autoFocus
          required
        />
      </Field>
      <Field
        label="Organization ID"
        hint="Lowercase letters, numbers and dashes. Used for SSO sign-in and your help center address."
        error={fieldError("slug")}
      >
        <Input
          value={slug}
          onChange={(e) => {
            setSlugEdited(true);
            setSlug(slugify(e.target.value));
          }}
          required
        />
      </Field>
      <Field label="First workspace" hint="Workspaces separate teams or brands. You can add more later." error={fieldError("workspace_name")}>
        <Input value={workspace} onChange={(e) => setWorkspace(e.target.value)} required />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Creating…" : "Create organization"}
      </Button>
    </form>
  );
}
