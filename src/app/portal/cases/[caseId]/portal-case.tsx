"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { StatusBadge } from "@/components/case-badges";
import { useAction } from "@/components/feedback";
import { Markdown } from "@/components/markdown";
import { Alert, Button, Spinner, Textarea, cx } from "@/components/ui";
import { http } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { Message, PortalCase } from "@/lib/api/types";
import { dateTime, timeAgo } from "@/lib/format";

export function PortalCaseView() {
  const { caseId } = useParams<{ caseId: string }>();
  const path = `/api/v1/portal/cases/${caseId}`;
  const data = useApi<{ case: PortalCase; messages: Message[] }>(path);
  const [body, setBody] = useState("");
  const { busy, run } = useAction();

  if (data.error) return <Alert>{data.error.status === 404 ? "This request doesn’t exist, or isn’t yours." : data.error.message}</Alert>;
  if (!data.data) return <Spinner />;
  const { case: c, messages } = data.data;
  const closed = c.status_category === "closed";

  return (
    <>
      <Link href="/portal" className="text-muted hover:text-foreground">← Your requests</Link>
      <div className="mb-6 mt-3">
        <h1 className="break-words text-xl font-semibold tracking-tight">{c.subject}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
          <span>{c.organization} · #{c.number}</span>
          <StatusBadge status={c.status} category={c.status_category} />
        </p>
      </div>
      <ol className="flex flex-col gap-4">
        <li className="rounded-lg border border-border bg-surface p-4">
          <p className="mb-2 text-xs text-muted">You wrote · {dateTime(c.created_at)}</p>
          <p className="whitespace-pre-wrap break-words">{c.description || <span className="text-muted">No description</span>}</p>
        </li>
        {messages.map((m) => {
          const mine = m.author_kind === "contact";
          return (
            <li key={m.id} className={cx("rounded-lg border p-4", mine ? "border-border bg-surface" : "border-accent/20 bg-accent-soft/40")}>
              <p className="mb-2 flex justify-between text-xs text-muted">
                <span className="font-medium text-foreground">{mine ? "You" : (m.author_name ?? "Support")}</span>
                <time dateTime={m.created_at} title={dateTime(m.created_at)}>{timeAgo(m.created_at)}</time>
              </p>
              {m.body_format === "markdown" ? <Markdown>{m.body}</Markdown> : <p className="whitespace-pre-wrap break-words">{m.body}</p>}
            </li>
          );
        })}
      </ol>
      {closed ? (
        <p className="mt-6 text-muted">This request is closed. Open a new one if you need more help.</p>
      ) : (
        <form className="mt-6 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); run(async () => { await http.post(`${path}/messages`, { body }); setBody(""); await data.mutate(); }, "Reply sent"); }}>
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Write a reply" aria-label="Reply" required />
          <div><Button type="submit" disabled={busy || !body.trim()}>{busy ? "Sending…" : "Send reply"}</Button></div>
        </form>
      )}
    </>
  );
}
