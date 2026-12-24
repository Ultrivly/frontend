"use client";

import type { ReactNode } from "react";
import { Alert, Spinner } from "@/components/ui";
import type { ApiError } from "@/lib/api/client";

/** Loading, permission and error states shared by every settings page. */
export function Loadable({ error, loading, children }: { error?: ApiError; loading: boolean; children: ReactNode }) {
  if (error?.status === 403)
    return <Alert tone="info">You don’t have permission to manage this. Ask an admin of your organization.</Alert>;
  if (error) return <Alert>{error.message}</Alert>;
  if (loading) return <Spinner />;
  return <>{children}</>;
}

export function RowActions({ children }: { children: ReactNode }) {
  return <div className="row-actions -mx-2.5 flex flex-wrap gap-1 whitespace-nowrap sm:mx-0 sm:flex-nowrap sm:justify-end">{children}</div>;
}
