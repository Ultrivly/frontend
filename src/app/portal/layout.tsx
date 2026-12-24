import Link from "next/link";
import { Suspense } from "react";
import { LegalLinks } from "@/components/legal";
import { SignOutButton } from "@/components/sign-out-button";

export default function Layout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/portal" className="font-semibold tracking-tight">Support requests</Link>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-muted hover:text-foreground">Account</Link>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <Suspense>{children}</Suspense>
      </main>
      <footer className="mt-auto border-t border-border py-6">
        <LegalLinks />
      </footer>
    </div>
  );
}
