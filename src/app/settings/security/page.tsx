import type { Metadata } from "next";
import { Suspense } from "react";
import { SecuritySettings } from "./security";

export const metadata: Metadata = { title: "Security" };

export default function Page() {
  return (
    <Suspense>
      <SecuritySettings />
    </Suspense>
  );
}
