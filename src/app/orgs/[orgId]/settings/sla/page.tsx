import type { Metadata } from "next";
import { Suspense } from "react";
import { Sla } from "./sla";

export const metadata: Metadata = { title: "SLA policies" };

export default function Page() {
  return (
    <Suspense>
      <Sla />
    </Suspense>
  );
}
