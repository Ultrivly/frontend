"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Alert, Badge, Button, Dialog, EmptyState, Field, Input, PageHeader, Select, Spinner, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, usePaged } from "@/lib/api/hooks";
import type { Article, KbCategory } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useOrg } from "@/lib/org-context";

export const STATE_TONE = { draft: "neutral", published: "success", archived: "warning" } as const;

export function useCategories() {
  const { orgId } = useOrg();
  return useApi<KbCategory[]>(`${org(orgId)}/kb/categories`, "categories");
}

export function KnowledgeList() {
  const { orgId, org: current } = useOrg();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [visibility, setVisibility] = useState("");
  const [category, setCategory] = useState("");
  const [managing, setManaging] = useState(false);
  const categories = useCategories();
  const articles = usePaged<Article>(`${org(orgId)}/kb/articles`, {
    q: q || undefined,
    state: state || undefined,
    visibility: visibility || undefined,
    category_id: category || undefined,
  });

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const categoryName = (id: string | null) => categories.data?.find((c) => c.id === id)?.name ?? "—";

  return (
    <div className="px-4 py-5 sm:px-6">
      <PageHeader
        title="Knowledge base"
        description={
          current && (
            <>
              Published public articles appear in your{" "}
              <a href={`/help/${current.slug}`} target="_blank" className="text-accent hover:underline">
                help center
              </a>
              .
            </>
          )
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => setManaging(true)}>Categories</Button>
            <Link href={`/orgs/${orgId}/knowledge/new`} className="inline-flex h-9 pointer-coarse:h-10 items-center rounded-md bg-accent px-3.5 font-medium text-white hover:brightness-110">
              New article
            </Link>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input type="search" placeholder="Search articles" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full sm:w-64" aria-label="Search articles" />
        <Select value={state} onChange={(e) => setState(e.target.value)} aria-label="State">
          <option value="">Any state</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Select value={visibility} onChange={(e) => setVisibility(e.target.value)} aria-label="Visibility">
          <option value="">Public and internal</option>
          <option value="public">Public</option>
          <option value="internal">Internal</option>
        </Select>
        <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>
      {articles.error ? (
        <Alert>{articles.error.message}</Alert>
      ) : articles.loading ? (
        <Spinner />
      ) : articles.rows.length === 0 ? (
        <EmptyState title="No articles" action={<Link href={`/orgs/${orgId}/knowledge/new`} className="text-accent hover:underline">Write the first one</Link>}>
          Articles help customers answer their own questions, and help agents answer consistently.
        </EmptyState>
      ) : (
        <>
          <Table headers={["Title", "Category", "Visibility", "State", "Updated"]}>
            {articles.rows.map((a) => (
              <tr key={a.id} className="hover:bg-hover">
                <td>
                  <Link href={`/orgs/${orgId}/knowledge/${a.id}`} className="font-medium hover:underline">{a.title}</Link>
                </td>
                <td className="text-muted">{categoryName(a.category_id)}</td>
                <td>{a.visibility === "public" ? "Public" : <Badge>Internal</Badge>}</td>
                <td><Badge tone={STATE_TONE[a.state]}>{a.state}</Badge></td>
                <td className="text-muted">{timeAgo(a.updated_at)}</td>
              </tr>
            ))}
          </Table>
          {articles.hasMore && (
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" disabled={articles.loadingMore} onClick={articles.loadMore}>Load more</Button>
            </div>
          )}
        </>
      )}
      {managing && <CategoriesDialog onClose={() => setManaging(false)} />}
    </div>
  );
}

function CategoriesDialog({ onClose }: { onClose: () => void }) {
  const { orgId } = useOrg();
  const categories = useCategories();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string; position: number } | null>(null);
  const [deleting, setDeleting] = useState<KbCategory | null>(null);
  const { busy, run } = useAction();
  const base = `${org(orgId)}/kb/categories`;
  const sorted = [...(categories.data ?? [])].sort((a, b) => a.position - b.position);

  return (
    <Dialog open onClose={onClose} title="Categories" description="Group articles in the help center. Lower positions come first." footer={<Button onClick={onClose}>Done</Button>}>
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col divide-y divide-border">
          {sorted.map((c) =>
            editing?.id === c.id ? (
              <li key={c.id} className="flex gap-2 py-2">
                <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-0 flex-1" />
                <Input type="number" value={editing.position} onChange={(e) => setEditing({ ...editing, position: Number(e.target.value) })} className="w-20" aria-label="Position" />
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await http.patch(`${base}/${c.id}`, { name: editing.name, position: editing.position });
                      await categories.mutate();
                      setEditing(null);
                    })
                  }
                >
                  Save
                </Button>
              </li>
            ) : (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span className="min-w-0 break-words">{c.name} <span className="text-xs text-muted">#{c.position}</span></span>
                <span className="flex shrink-0 gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing({ id: c.id, name: c.name, position: c.position })}>Rename</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(c)}>Delete</Button>
                </span>
              </li>
            ),
          )}
          {sorted.length === 0 && <li className="py-2 text-muted">No categories yet.</li>}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await http.post(base, { name: name.trim(), position: sorted.length });
              setName("");
              await categories.mutate();
            });
          }}
        >
          <Field label="New category" className="flex-1">
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Button type="submit" disabled={busy} className="self-end">Add</Button>
        </form>
      </div>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete “${deleting?.name}”?`}
        description="Articles in it stay, without a category."
        onConfirm={async () => {
          await http.delete(`${base}/${deleting!.id}`);
          await categories.mutate();
        }}
      />
    </Dialog>
  );
}
