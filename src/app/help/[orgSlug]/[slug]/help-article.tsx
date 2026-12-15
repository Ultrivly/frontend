"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Markdown } from "@/components/markdown";
import { Alert, Spinner } from "@/components/ui";
import { useApi } from "@/lib/api/hooks";
import type { PublicArticle } from "@/lib/api/types";
import { dateTime } from "@/lib/format";

export function HelpArticle() {
  const { orgSlug, slug } = useParams<{ orgSlug: string; slug: string }>();
  const article = useApi<PublicArticle>(`/api/v1/help/${encodeURIComponent(orgSlug)}/articles/${encodeURIComponent(slug)}`, "article");
  useEffect(() => {
    if (article.data) document.title = `${article.data.title} · Help center`;
  }, [article.data]);
  return (
    <>
      <Link href={`/help/${orgSlug}`} className="text-muted hover:text-foreground">← All articles</Link>
      {article.error ? (
        <div className="mt-6"><Alert>{article.error.status === 404 ? "This article doesn’t exist or isn’t published." : article.error.message}</Alert></div>
      ) : !article.data ? (
        <div className="mt-6"><Spinner /></div>
      ) : (
        <article className="mt-6">
          <h1 className="text-2xl font-semibold tracking-tight">{article.data.title}</h1>
          <p className="mt-1 text-xs text-muted">Updated {dateTime(article.data.updated_at)}</p>
          <div className="mt-6 text-[15px]"><Markdown>{article.data.body}</Markdown></div>
        </article>
      )}
    </>
  );
}
