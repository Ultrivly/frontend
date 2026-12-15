import type { Metadata } from "next";
import { Suspense } from "react";
import { Sso } from "./sso";

export const metadata: Metadata = { title: "Single sign-on" };

export default function Page() {
  return (
    <Suspense>
      <Sso />
    </Suspense>
  );
}
