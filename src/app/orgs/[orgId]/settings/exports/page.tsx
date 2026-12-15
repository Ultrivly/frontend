import type { Metadata } from "next";
import { Suspense } from "react";
import { Exports } from "./exports";

export const metadata: Metadata = { title: "Data exports" };

export default function Page() {
  return (
    <Suspense>
      <Exports />
    </Suspense>
  );
}
