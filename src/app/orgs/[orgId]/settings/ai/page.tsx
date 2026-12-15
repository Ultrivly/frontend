import type { Metadata } from "next";
import { Suspense } from "react";
import { AiSettingsPage } from "./ai";

export const metadata: Metadata = { title: "AI assist" };

export default function Page() {
  return (
    <Suspense>
      <AiSettingsPage />
    </Suspense>
  );
}
