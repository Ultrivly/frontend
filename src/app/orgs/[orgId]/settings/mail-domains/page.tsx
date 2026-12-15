import type { Metadata } from "next";
import { Suspense } from "react";
import { MailDomains } from "./mail-domains";

export const metadata: Metadata = { title: "Email domains" };

export default function Page() {
  return (
    <Suspense>
      <MailDomains />
    </Suspense>
  );
}
