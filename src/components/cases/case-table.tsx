"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { PriorityBadge, StatusBadge } from "@/components/case-badges";
import { Alert, Badge, Button, EmptyState, Spinner } from "@/components/ui";
import type { ApiError } from "@/lib/api/client";
import { useCaseSettings, useContacts } from "@/lib/api/hooks";
import type { Case } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useMemberName, useOrg } from "@/lib/org-context";

export function CaseTable({
  rows,
  loading,
  error,
  hasMore,
  loadingMore,
  onLoadMore,
  empty,
}: {
  rows: Case[];
  loading: boolean;
  error?: ApiError;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  empty: { title: string; body?: string };
}) {
  const { orgId } = useOrg();
  const router = useRouter();
  const settings = useCaseSettings(orgId).data;
  const contacts = useContacts(
    orgId,
    useMemo(() => rows.map((c) => c.requester_contact_id), [rows]),
  ).data;
  const memberName = useMemberName();

  if (error) return <Alert>{error.message}</Alert>;
  if (loading)
    return (
      <div className="py-12 text-center">
        <Spinner label="Loading cases" />
      </div>
    );
  if (rows.length === 0) return <EmptyState title={empty.title}>{empty.body}</EmptyState>;

  return (
    <>
      {/* Below lg, seven columns don't fit: show each case as a two-line row instead. */}
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface lg:hidden">
        {rows.map((c) => {
          const requester = contacts?.get(c.requester_contact_id);
          return (
            <li key={c.id}>
              <Link href={`/orgs/${orgId}/cases/${c.id}`} className="flex flex-col gap-1.5 px-4 py-3 hover:bg-hover active:bg-hover">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="line-clamp-2 min-w-0 break-words font-medium">{c.subject}</span>
                  <time dateTime={c.updated_at} className="shrink-0 text-xs text-muted">
                    {timeAgo(c.updated_at)}
                  </time>
                </span>
                <span className="truncate text-xs text-muted">
                  <span className="font-mono">#{c.number}</span> · {requester ? requester.display_name || requester.email : "…"} ·{" "}
                  {c.assignee_user_id ? memberName(c.assignee_user_id) : "Unassigned"}
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <StatusBadge status={c.status} category={c.status_category} settings={settings} />
                  <PriorityBadge priority={c.priority} settings={settings} />
                  {c.sla_breached_at && <Badge tone="danger">SLA breached</Badge>}
                  {c.tags.slice(0, 3).map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface lg:block">
        <table className="w-full min-w-[56rem] table-fixed border-collapse text-left">
          <thead className="text-xs text-muted">
            <tr className="border-b border-border">
              <th scope="col" className="w-14 px-3 py-2 font-medium">#</th>
              <th scope="col" className="px-3 py-2 font-medium">Subject</th>
              <th scope="col" className="w-44 px-3 py-2 font-medium">Requester</th>
              <th scope="col" className="w-28 px-3 py-2 font-medium">Status</th>
              <th scope="col" className="w-28 px-3 py-2 font-medium">Priority</th>
              <th scope="col" className="w-36 px-3 py-2 font-medium">Assignee</th>
              <th scope="col" className="w-28 px-3 py-2 text-right font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const href = `/orgs/${orgId}/cases/${c.id}`;
              const requester = contacts?.get(c.requester_contact_id);
              return (
                <tr
                  key={c.id}
                  onClick={(e) => {
                    if (!(e.target as HTMLElement).closest("a")) router.push(href);
                  }}
                  className="cursor-pointer border-b border-border last:border-b-0 hover:bg-hover"
                >
                  <td className="px-3 py-2.5 font-mono text-xs text-muted tabular-nums">{c.number}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2 overflow-hidden">
                      <Link href={href} className="min-w-0 truncate font-medium hover:underline">
                        {c.subject}
                      </Link>
                      {c.sla_breached_at && <Badge tone="danger">SLA breached</Badge>}
                      {c.tags.slice(0, 3).map((t) => (
                        <Badge key={t}>{t}</Badge>
                      ))}
                    </div>
                  </td>
                  <td className="truncate px-3 py-2.5">
                    {requester ? requester.display_name || requester.email : <span className="text-muted">…</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={c.status} category={c.status_category} settings={settings} />
                  </td>
                  <td className="px-3 py-2.5">
                    <PriorityBadge priority={c.priority} settings={settings} />
                  </td>
                  <td className="truncate px-3 py-2.5">
                    {c.assignee_user_id ? memberName(c.assignee_user_id) : <span className="text-muted">Unassigned</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-muted tabular-nums">
                    <time dateTime={c.updated_at} title={new Date(c.updated_at).toLocaleString()}>
                      {timeAgo(c.updated_at)}
                    </time>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" disabled={loadingMore} onClick={onLoadMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </>
  );
}
