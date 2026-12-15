import type { Metadata } from "next";
import { Suspense } from "react";
import { Teams } from "./teams";

export const metadata: Metadata = { title: "Teams" };

export default function Page() {
  return (
    <Suspense>
      <Teams />
    </Suspense>
  );
}
