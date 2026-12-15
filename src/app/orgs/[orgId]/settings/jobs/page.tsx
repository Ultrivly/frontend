import type { Metadata } from "next";
import { Suspense } from "react";
import { Jobs } from "./jobs";

export const metadata: Metadata = { title: "Background jobs" };

export default function Page() {
  return (
    <Suspense>
      <Jobs />
    </Suspense>
  );
}
