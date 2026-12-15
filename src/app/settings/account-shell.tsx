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
    <div className="mx-auto flex w-full max-w-4xl gap-10 px-6 py-8">
      <aside className="w-44 shrink-0">
        <Link href={back ? `/orgs/${back.id}/cases` : "/portal"} className="mb-6 block text-muted hover:text-foreground">
          ← {back ? back.name : "My requests"}
        </Link>
        <p className="mb-2 px-2.5 text-xs font-medium text-muted">Your account</p>
        <nav className="flex flex-col gap-0.5">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={cx(
                "rounded-md px-2.5 py-1.5",
                pathname === item.href ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/portal" className="rounded-md px-2.5 py-1.5 text-muted hover:bg-hover hover:text-foreground">
            My support requests
          </Link>
        </nav>
        <SignOutButton className="mt-6 w-full justify-start px-2.5" />
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
