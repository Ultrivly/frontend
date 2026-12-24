"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { mutate } from "swr";
import { CaseTable } from "@/components/cases/case-table";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, Checkbox, Dialog, Field, Input, Spinner } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, usePaged } from "@/lib/api/hooks";
import type { Case, SavedView } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { filterToParams } from "../../cases/case-list";

export function ViewPage() {
  const { viewId } = useParams<{ viewId: string }>();
  const { orgId, me } = useOrg();
  const router = useRouter();
  const views = useApi<SavedView[]>(`${org(orgId)}/views`, "views");
  const view = views.data?.find((v) => v.id === viewId);
  const cases = usePaged<Case>(`${org(orgId)}/views/${viewId}/cases`);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const mine = view && me && view.user_id === me.user.id;

  if (views.error) return <div className="p-4 sm:p-6"><Alert>{views.error.message}</Alert></div>;
  if (!views.data) return <div className="p-4 sm:p-6"><Spinner /></div>;
  if (!view) return <div className="p-4 sm:p-6"><Alert>This view doesn’t exist, or isn’t shared with you.</Alert></div>;

  return (
    <div className="px-4 py-5 sm:px-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="min-w-0 break-words text-lg font-semibold tracking-tight">{view.name}</h1>
          {view.shared && <Badge tone="accent">Shared</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/orgs/${orgId}/cases?${filterToParams(view.filter).toString()}&view=all`}
            className="inline-flex h-9 pointer-coarse:h-10 items-center rounded-md border border-border bg-surface px-3.5 font-medium hover:bg-hover"
          >
            Open in case list
          </Link>
          {mine && (
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
              <Button variant="ghost" onClick={() => setDeleting(true)}>Delete</Button>
            </>
          )}
        </div>
      </header>
      <CaseTable
        rows={cases.rows}
        loading={cases.loading}
        error={cases.error}
        hasMore={cases.hasMore}
        loadingMore={cases.loadingMore}
        onLoadMore={cases.loadMore}
        empty={{ title: "No cases match this view" }}
      />
      {editing && <EditView view={view} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete “${view.name}”?`}
        description={view.shared ? "It disappears for everyone it’s shared with." : undefined}
        onConfirm={async () => {
          await http.delete(`${org(orgId)}/views/${view.id}`);
          await mutate(`${org(orgId)}/views`);
          router.replace(`/orgs/${orgId}/cases`);
        }}
      />
    </div>
  );
}

function EditView({ view, onClose }: { view: SavedView; onClose: () => void }) {
  const { orgId } = useOrg();
  const [name, setName] = useState(view.name);
  const [shared, setShared] = useState(view.shared);
  const { busy, run } = useAction();
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit view"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={busy || !name.trim()}
            onClick={() =>
              run(async () => {
                await http.patch(`${org(orgId)}/views/${view.id}`, { name: name.trim(), filter: view.filter, shared });
                await mutate(`${org(orgId)}/views`);
                onClose();
              }, "View updated")
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Checkbox label="Share with everyone in the organization" checked={shared} onChange={(e) => setShared(e.target.checked)} />
        <p className="text-muted">To change the filters, open the view in the case list, adjust them, and save a new view.</p>
      </div>
    </Dialog>
  );
}
