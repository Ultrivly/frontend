"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CaseTable } from "@/components/cases/case-table";
import { Alert, Spinner } from "@/components/ui";
import { org } from "@/lib/api/client";
import { useApi, usePaged } from "@/lib/api/hooks";
import type { Case, Queue } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";

export function QueuePage() {
  const { queueId } = useParams<{ queueId: string }>();
  const { orgId } = useOrg();
  const queues = useApi<Queue[]>(`${org(orgId)}/queues`, "queues");
  const queue = queues.data?.find((q) => q.id === queueId);
  const cases = usePaged<Case>(`${org(orgId)}/queues/${queueId}/cases`);

  if (queues.error) return <div className="p-4 sm:p-6"><Alert>{queues.error.message}</Alert></div>;
  if (!queues.data) return <div className="p-4 sm:p-6"><Spinner /></div>;
  if (!queue) return <div className="p-4 sm:p-6"><Alert>This queue doesn’t exist.</Alert></div>;

  return (
    <div className="px-4 py-5 sm:px-6">
      <header className="mb-5 flex items-center justify-between gap-4">
        <h1 className="min-w-0 break-words text-lg font-semibold tracking-tight">{queue.name}</h1>
        <Link href={`/orgs/${orgId}/settings/queues`} className="shrink-0 text-muted hover:text-foreground">
          Edit queues
        </Link>
      </header>
      <CaseTable
        rows={cases.rows}
        loading={cases.loading}
        error={cases.error}
        hasMore={cases.hasMore}
        loadingMore={cases.loadingMore}
        onLoadMore={cases.loadMore}
        empty={{ title: "This queue is empty", body: "Cases that match the queue’s rules appear here." }}
      />
    </div>
  );
}
