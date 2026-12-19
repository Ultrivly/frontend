"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";
import { LEGAL_PAGES } from "@/lib/legal";

export function LegalNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Legal documents" className="flex flex-col gap-0.5 md:sticky md:top-24">
      {LEGAL_PAGES.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          aria-current={pathname === p.href ? "page" : undefined}
          className={cx(
            "rounded-md px-2.5 py-1.5",
            pathname === p.href ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-foreground",
          )}
        >
          {p.title}
        </Link>
      ))}
    </nav>
  );
}
