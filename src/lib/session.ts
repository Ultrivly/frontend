"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "./api/hooks";

const LAST_ORG = "ultrivly:last-org";

export function rememberOrg(orgId: string) {
  try {
    localStorage.setItem(LAST_ORG, orgId);
  } catch {}
}

export function lastOrg(): string | null {
  try {
    return localStorage.getItem(LAST_ORG);
  } catch {
    return null;
  }
}

/** The signed-in user. Sends the browser to sign-in if the session has ended. */
export function useSession() {
  const me = useMe();
  const router = useRouter();
  const expired = me.error?.status === 401;
  useEffect(() => {
    if (expired) {
      const next = window.location.pathname + window.location.search;
      router.replace(`/sign-in?next=${encodeURIComponent(next)}`);
    }
  }, [expired, router]);
  return me;
}
