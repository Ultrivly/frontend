import type { Metadata } from "next";
import { Suspense } from "react";
import { NewCase } from "./new-case";

export const metadata: Metadata = { title: "New case" };

export default function Page() {
  return (
    <Suspense>
      <NewCase />
    </Suspense>
  );
}
