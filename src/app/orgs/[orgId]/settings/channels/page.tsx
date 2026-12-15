import type { Metadata } from "next";
import { Suspense } from "react";
import { Channels } from "./channels";

export const metadata: Metadata = { title: "Channels" };

export default function Page() {
  return (
    <Suspense>
      <Channels />
    </Suspense>
  );
}
