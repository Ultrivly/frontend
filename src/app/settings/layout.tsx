import { Suspense } from "react";
import { AccountShell } from "./account-shell";

export default function Layout({ children }: LayoutProps<"/settings">) {
  return (
    <Suspense>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
