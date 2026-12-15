"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, EmptyState, Input, Spinner } from "@/components/ui";
import { usePaged } from "@/lib/api/hooks";
import type { PublicArticle } from "@/lib/api/types";

export function HelpHome() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const articles = usePaged<PublicArticle>(`/api/v1/help/${encodeURIComponent(orgSlug)}/articles`, { q: q || undefined });
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">How can we help?</h1>
      <Input type="search" placeholder="Search articles" value={search} onChange={(e) => setSearch(e.target.value)} className="mt-4 h-11 w-full text-base" aria-label="Search articles" />
      <div className="mt-8">
        {articles.error ? (
          <Alert>{articles.error.status === 404 ? "This help center doesn’t exist." : articles.error.message}</Alert>
        ) : articles.loading ? <Spinner /> : articles.rows.length === 0 ? (
          <EmptyState title={q ? "No articles match" : "No articles yet"} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {articles.rows.map((a) => (
              <li key={a.id}>
                <Link href={`/help/${orgSlug}/${a.slug}`} className="block px-4 py-3 hover:bg-hover">
                  <p className="font-medium">{a.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-muted">{a.body.replace(/[#*_`>\[\]()]/g, "").slice(0, 160)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {articles.hasMore && <div className="mt-4 flex justify-center"><Button variant="secondary" onClick={articles.loadMore}>More articles</Button></div>}
      </div>
    </>
  );
}
