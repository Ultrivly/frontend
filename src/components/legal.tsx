import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

/** One legal document: title, effective date, a short summary and its sections. */
export function LegalDoc({ title, summary, children }: { title: string; summary: ReactNode; children: ReactNode }) {
  return (
    <article className="legal-doc">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-muted">Effective {LEGAL.effectiveDate}</p>
      <div className="mt-6 rounded-lg border border-border bg-surface p-4 leading-6">{summary}</div>
      <div className="mt-8 flex flex-col gap-8 leading-6 [&_a]:text-accent [&_a:hover]:underline [&_h3]:mt-4 [&_h3]:font-medium [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}

/** A numbered section with an anchor, so other pages can link straight to it. */
export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="text-lg font-semibold tracking-tight">
        <a href={`#${id}`} className="!text-foreground !no-underline">{title}</a>
      </h2>
      {children}
    </section>
  );
}

/** Links to every legal page, for page footers outside the /legal section. */
export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={`flex flex-wrap justify-center gap-x-4 gap-y-1 px-4 text-xs text-muted pointer-coarse:gap-y-3 ${className}`}>
      {LEGAL_PAGES.map((p) => (
        <Link key={p.href} href={p.href} className="hover:text-foreground hover:underline">
          {p.title}
        </Link>
      ))}
    </nav>
  );
}
