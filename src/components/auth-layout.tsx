"use client";

import Link from "next/link";
import { Suspense, useSyncExternalStore, type ReactNode } from "react";
import { LegalLinks } from "@/components/legal";

/** Centered single-column frame for sign-in and other account pages. */
export function AuthLayout({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-base font-semibold tracking-tight">
          Ultrivly
        </Link>
        <Suspense>{children}</Suspense>
        {footer && <div className="mt-8 text-center text-muted">{footer}</div>}
        <LegalLinks className="mt-10" />
      </div>
    </main>
  );
}

/** Reads a token from the URL fragment (#token=…), which emails link to so it never reaches server logs. */
export function tokenFromHash() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.hash.slice(1)).get("token");
}

const noSubscribe = () => () => {};

/**
 * The #token=… value, or `undefined` while rendering on the server (the
 * fragment only exists in the browser). With `rememberAs`, the token is also
 * looked up in sessionStorage, so it survives a detour through sign-in.
 */
export function useHashToken(rememberAs?: string) {
  return useSyncExternalStore(
    noSubscribe,
    () => tokenFromHash() ?? (rememberAs ? sessionStorage.getItem(rememberAs) : null),
    () => undefined,
  );
}

/** Only follow ?next= to a path on this site, never to another origin. */
export function safeNext(value: string | null | undefined) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/";
}
