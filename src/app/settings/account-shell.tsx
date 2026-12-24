"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/components/ui";
import { SignOutButton } from "@/components/sign-out-button";
import { lastOrg, useSession } from "@/lib/session";

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data } = useSession();
  const orgs = data?.user.organizations ?? [];
  const back = orgs.find((o) => o.id === lastOrg()) ?? orgs[0];
  const nav = [
    { href: "/settings", label: "Profile" },
    { href: "/settings/security", label: "Security" },
  ];
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-5 sm:px-6 md:flex-row md:gap-10 md:py-8">
      <aside className="shrink-0 md:w-44">
        <Link href={back ? `/orgs/${back.id}/cases` : "/portal"} className="mb-4 block text-muted md:mb-6 hover:text-foreground">
          ← {back ? back.name : "My requests"}
        </Link>
        <p className="mb-2 px-2.5 text-xs font-medium text-muted">Your account</p>
        <nav aria-label="Your account" className="flex flex-wrap gap-0.5 md:flex-col">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={cx(
                "rounded-md px-2.5 py-1.5 pointer-coarse:py-2.5",
                pathname === item.href ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/portal" className="rounded-md px-2.5 py-1.5 pointer-coarse:py-2.5 text-muted hover:bg-hover hover:text-foreground">
            My support requests
          </Link>
        </nav>
        <SignOutButton className="mt-1 justify-start px-2.5 md:mt-6 md:w-full" />
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
