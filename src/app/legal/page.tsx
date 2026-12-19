import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

export const metadata: Metadata = { title: "Legal" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Legal</h1>
      <p className="mt-2 leading-6 text-muted">
        The terms and policies for the hosted Ultrivly service, operated by {LEGAL.company}. If your organization runs
        Ultrivly on its own servers (self-hosted), that organization decides how your data is handled, and its own
        policies apply in place of these.
      </p>
      <ul className="mt-8 flex flex-col gap-3">
        {LEGAL_PAGES.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="block rounded-lg border border-border bg-surface p-4 hover:bg-hover">
              <span className="font-medium">{p.title}</span>
              <span className="mt-1 block text-muted">{p.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-muted">
        Questions about these documents: <a className="text-accent hover:underline" href={`mailto:${LEGAL.legalEmail}`}>{LEGAL.legalEmail}</a>
      </p>
    </>
  );
}
