import type { Metadata } from "next";
import { Suspense } from "react";
import { Departments } from "./departments";

export const metadata: Metadata = { title: "Departments" };

export default function Page() {
  return (
    <Suspense>
      <Departments />
    </Suspense>
  );
}
