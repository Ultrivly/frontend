"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/case-badges";
import { Alert, Button, EmptyState, PageHeader, Spinner } from "@/components/ui";
import { usePaged } from "@/lib/api/hooks";
import type { PortalCase } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useSession } from "@/lib/session";

export function PortalList() {
  useSession();
  const cases = usePaged<PortalCase>("/api/v1/portal/cases");
  return (
    <>
      <PageHeader title="Your requests" description="Requests you’ve sent to support teams that use Ultrivly." />
      {cases.error ? <Alert>{cases.error.message}</Alert> : cases.loading ? <Spinner /> : cases.rows.length === 0 ? (
        <EmptyState title="No requests yet">To open one, use the “Contact support” link on the help site of the company you need help from.</EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {cases.rows.map((c) => (
            <li key={c.id}>
              <Link href={`/portal/cases/${c.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-hover">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.subject}</p>
                  <p className="text-xs text-muted">{c.organization} · #{c.number} · updated {timeAgo(c.updated_at)}</p>
                </div>
                <StatusBadge status={c.status} category={c.status_category} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {cases.hasMore && <div className="mt-4 flex justify-center"><Button variant="secondary" onClick={cases.loadMore}>Load more</Button></div>}
    </>
  );
}
