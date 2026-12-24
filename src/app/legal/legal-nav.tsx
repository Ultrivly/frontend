"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";
import { LEGAL_PAGES } from "@/lib/legal";

export function LegalNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Legal documents" className="-mx-4 flex gap-0.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 md:sticky md:top-24 md:mx-0 md:flex-col md:px-0">
      {LEGAL_PAGES.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          aria-current={pathname === p.href ? "page" : undefined}
          className={cx(
            "shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 pointer-coarse:py-2.5 md:whitespace-normal",
            pathname === p.href ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-foreground",
          )}
        >
          {p.title}
        </Link>
      ))}
    </nav>
  );
}
