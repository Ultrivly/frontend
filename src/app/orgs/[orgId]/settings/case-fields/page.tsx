import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseFields } from "./case-fields";

export const metadata: Metadata = { title: "Statuses & priorities" };

export default function Page() {
  return (
    <Suspense>
      <CaseFields />
    </Suspense>
  );
}
