import type { Metadata } from "next";
import { Suspense } from "react";
import { Roles } from "./roles";

export const metadata: Metadata = { title: "Roles" };

export default function Page() {
  return (
    <Suspense>
      <Roles />
    </Suspense>
  );
}
