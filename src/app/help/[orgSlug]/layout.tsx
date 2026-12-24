import Link from "next/link";
import { Suspense } from "react";
import { LegalLinks } from "@/components/legal";

export default async function Layout({ children, params }: LayoutProps<"/help/[orgSlug]">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense>
        <HelpHeader params={params} />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <Suspense>{children}</Suspense>
      </main>
      <footer className="mt-auto border-t border-border py-6">
        <LegalLinks />
      </footer>
    </div>
  );
}

async function HelpHeader({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
        <Link href={`/help/${orgSlug}`} className="font-semibold tracking-tight">Help center</Link>
        <Link href="/portal" className="text-muted hover:text-foreground">Your requests</Link>
      </div>
    </header>
  );
}
