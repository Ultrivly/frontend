import type { Metadata } from "next";
import { Suspense } from "react";
import { Queues } from "./queues";

export const metadata: Metadata = { title: "Queues" };

export default function Page() {
  return (
    <Suspense>
      <Queues />
    </Suspense>
  );
}
