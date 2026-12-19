import Link from "next/link";
import { LegalNav } from "./legal-nav";

export default function Layout({ children }: LayoutProps<"/legal">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="font-semibold tracking-tight">Ultrivly</Link>
          <Link href="/legal" className="text-muted hover:text-foreground">Legal</Link>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 md:flex-row">
        <aside className="md:w-52 md:shrink-0">
          <LegalNav />
        </aside>
        <main className="min-w-0 max-w-2xl flex-1">{children}</main>
      </div>
    </div>
  );
}
