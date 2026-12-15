"use client";

import useSWR, { type SWRConfiguration } from "swr";
import useSWRInfinite from "swr/infinite";
import { ApiError, http, org, withQuery } from "./client";
import type {
  Case,
  CaseFilterValue,
  CaseSettings,
  Contact,
  Me,
  Member,
  Page,
  Role,
  Team,
  Workspace,
} from "./types";

/**
 * GET a path and, optionally, pick one key out of the response envelope
 * (most endpoints answer { "things": [...] }). Pass null to skip fetching.
 * The SWR key is the path, so mutate(path) refreshes it anywhere.
 */
export function useApi<T>(path: string | null, pick?: string, config?: SWRConfiguration) {
  return useSWR<T, ApiError>(
    path,
    async (p: string) => {
      const body = await http.get<Record<string, unknown>>(p);
      return (pick ? body[pick] : body) as T;
    },
    config,
  );
}

/**
 * Cursor-paged list endpoints, 50 at a time, with "load more".
 * `sendLimit: false` leaves ?limit off, for the jobs endpoint, whose
 * flattened query struct can't parse numbers (the server default applies).
 */
export function usePaged<T>(
  path: string | null,
  query?: Record<string, string | number | boolean | string[] | undefined>,
  { sendLimit = true }: { sendLimit?: boolean } = {},
) {
  const result = useSWRInfinite<Page<T>, ApiError>(
    (_index, previous: Page<T> | null) => {
      if (!path) return null;
      if (previous && !previous.next_cursor) return null;
      return withQuery(path, { ...query, limit: sendLimit ? 50 : undefined, cursor: previous?.next_cursor ?? undefined });
    },
    (key: string) => http.get<Page<T>>(key),
    { revalidateFirstPage: true },
  );
  const rows = result.data?.flatMap((p) => p.data) ?? [];
  const hasMore = Boolean(result.data?.at(-1)?.next_cursor);
  const loadingMore = result.isValidating && result.size > (result.data?.length ?? 0);
  return {
    ...result,
    rows,
    hasMore,
    loadingMore,
    loading: !result.data && !result.error,
    loadMore: () => result.setSize(result.size + 1),
  };
}

export function useMe() {
  return useApi<Me>("/api/v1/me", undefined, { shouldRetryOnError: false });
}

export function useCaseSettings(orgId: string) {
  return useApi<CaseSettings>(`${org(orgId)}/case-settings`);
}

export function useMembers(orgId: string) {
  return useApi<Member[]>(`${org(orgId)}/members`, "members");
}

export function useWorkspaces(orgId: string) {
  return useApi<Workspace[]>(`${org(orgId)}/workspaces`, "workspaces");
}

export function useTeams(orgId: string) {
  return useApi<Team[]>(`${org(orgId)}/teams`, "teams");
}

export function useRoles(orgId: string, enabled = true) {
  return useApi<Role[]>(enabled ? `${org(orgId)}/roles` : null, "roles", { shouldRetryOnError: false });
}

/** Cases matching the filter, newest first. */
export function useCases(orgId: string, filter: CaseFilterValue | null) {
  // An empty status list means "no matching statuses", not "any status".
  const none = filter?.status && filter.status.length === 0;
  return usePaged<Case>(filter && !none ? `${org(orgId)}/cases` : null, (filter ?? undefined) as Record<string, string | boolean | string[] | undefined> | undefined);
}

/**
 * Contact records for the given IDs. Case lists return only the requester's
 * contact ID, so this fetches each distinct contact once.
 */
export function useContacts(orgId: string, ids: string[]) {
  const unique = [...new Set(ids)].sort();
  return useSWR<Map<string, Contact>, ApiError>(
    unique.length ? ["contacts", orgId, unique.join(",")] : null,
    async () => {
      const results = await Promise.allSettled(
        unique.map((id) => http.get<{ contact: Contact }>(`${org(orgId)}/contacts/${id}`)),
      );
      const map = new Map<string, Contact>();
      for (const r of results) if (r.status === "fulfilled") map.set(r.value.contact.id, r.value.contact);
      return map;
    },
    { keepPreviousData: true },
  );
}
