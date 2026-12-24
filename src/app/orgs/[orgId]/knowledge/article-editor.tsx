"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, useAction } from "@/components/feedback";
import { Markdown } from "@/components/markdown";
import { Alert, Badge, Button, Field, Input, PageHeader, Select, Spinner, Tabs, Textarea } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { Article } from "@/lib/api/types";
import { dateTime } from "@/lib/format";
import { useMemberName, useOrg } from "@/lib/org-context";
import { slugify } from "@/app/orgs/new/new-org";
import { STATE_TONE, useCategories } from "./knowledge-list";

export function ArticleEditor() {
  const { articleId } = useParams<{ articleId?: string }>();
  const { orgId } = useOrg();
  const article = useApi<Article>(articleId ? `${org(orgId)}/kb/articles/${articleId}` : null, "article");
  if (articleId && article.error) return <div className="p-4 sm:p-6"><Alert>{article.error.status === 404 ? "This article doesn’t exist." : article.error.message}</Alert></div>;
  if (articleId && !article.data) return <div className="p-4 sm:p-6"><Spinner /></div>;
  return <Editor key={article.data?.updated_at ?? "new"} article={article.data} onSaved={(a) => article.mutate(a, { revalidate: false })} />;
}

function Editor({ article, onSaved }: { article?: Article; onSaved: (a: Article) => void }) {
  const { orgId, org: current, can } = useOrg();
  const router = useRouter();
  const categories = useCategories().data;
  const memberName = useMemberName();
  const [title, setTitle] = useState(article?.title ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(article));
  const [body, setBody] = useState(article?.body ?? "");
  const [visibility, setVisibility] = useState<"public" | "internal">(article?.visibility ?? "public");
  const [categoryId, setCategoryId] = useState(article?.category_id ?? "");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [deleting, setDeleting] = useState(false);
  const { busy, run } = useAction();
  const base = `${org(orgId)}/kb/articles`;

  const dirty =
    !article ||
    title !== article.title ||
    slug !== article.slug ||
    body !== article.body ||
    visibility !== article.visibility ||
    (categoryId || null) !== article.category_id;

  const save = () =>
    run(async () => {
      const input = { title, slug, body, visibility, category_id: categoryId || null };
      if (article) {
        const r = await http.patch<{ article: Article }>(`${base}/${article.id}`, input);
        onSaved(r.article);
      } else {
        const r = await http.post<{ article: Article }>(base, input);
        router.replace(`/orgs/${orgId}/knowledge/${r.article.id}`);
      }
    }, "Article saved");

  const setState = (state: Article["state"]) =>
    run(async () => {
      const r = await http.post<{ article: Article }>(`${base}/${article!.id}/state`, { state });
      onSaved(r.article);
    }, state === "published" ? "Article published" : state === "archived" ? "Article archived" : "Moved back to draft");

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
      <PageHeader
        back={<Link href={`/orgs/${orgId}/knowledge`} className="text-muted hover:text-foreground">← Knowledge base</Link>}
        title={
          <span className="flex items-center gap-2">
            {article ? "Edit article" : "New article"}
            {article && <Badge tone={STATE_TONE[article.state]}>{article.state}</Badge>}
          </span>
        }
        description={
          article && (
            <>
              Last updated {dateTime(article.updated_at)}
              {article.updated_by && <> by {memberName(article.updated_by)}</>}
              {article.state === "published" && article.visibility === "public" && current && (
                <>
                  {" · "}
                  <a href={`/help/${current.slug}/${article.slug}`} target="_blank" className="text-accent hover:underline">View in help center</a>
                </>
              )}
            </>
          )
        }
        actions={
          <>
            {article && can("knowledge.publish") && article.state !== "published" && (
              <Button variant="secondary" disabled={busy || dirty} title={dirty ? "Save your changes first" : undefined} onClick={() => setState("published")}>Publish</Button>
            )}
            {article && can("knowledge.publish") && article.state === "published" && (
              <Button variant="secondary" disabled={busy} onClick={() => setState("draft")}>Unpublish</Button>
            )}
            {article && article.state !== "archived" && (
              <Button variant="ghost" disabled={busy} onClick={() => setState("archived")}>Archive</Button>
            )}
            <Button disabled={busy || !dirty || !title.trim()} onClick={save}>{busy ? "Saving…" : "Save"}</Button>
          </>
        }
      />
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_14rem]">
          <Field label="Title">
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugEdited) setSlug(slugify(e.target.value));
              }}
              autoFocus={!article}
            />
          </Field>
          <Field label="URL slug">
            <Input value={slug} onChange={(e) => { setSlugEdited(true); setSlug(slugify(e.target.value)); }} />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Visibility" hint={visibility === "public" ? "Shown in the help center once published." : "Only signed-in agents can read it."}>
            <Select value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)}>
              <option value="public">Public</option>
              <option value="internal">Internal</option>
            </Select>
          </Field>
          <Field label="Category">
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">None</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <Tabs value={mode} onChange={setMode} tabs={[{ value: "write", label: "Write" }, { value: "preview", label: "Preview" }]} />
            <span className="text-xs text-muted">Markdown supported</span>
          </div>
          {mode === "write" ? (
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={20} className="w-full font-mono text-[13px]" aria-label="Article body" />
          ) : (
            <div className="min-h-64 rounded-md border border-border bg-surface p-4 sm:p-5">
              {body.trim() ? <Markdown>{body}</Markdown> : <p className="text-muted">Nothing to preview yet.</p>}
            </div>
          )}
        </div>
        {article && can("knowledge.delete") && (
          <div>
            <Button variant="ghost" className="px-0 text-danger hover:bg-transparent" onClick={() => setDeleting(true)}>Delete article</Button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete “${article?.title}”?`}
        description="This can’t be undone. To hide it but keep it, archive it instead."
        onConfirm={async () => {
          await http.delete(`${base}/${article!.id}`);
          router.replace(`/orgs/${orgId}/knowledge`);
        }}
      />
    </div>
  );
}
