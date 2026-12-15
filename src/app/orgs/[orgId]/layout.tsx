import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { AppShell } from "./app-shell";

export default function OrgLayout({ children }: LayoutProps<"/orgs/[orgId]">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <Spinner />
        </main>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
