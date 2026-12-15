import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomFields } from "./custom-fields";

export const metadata: Metadata = { title: "Custom fields" };

export default function Page() {
  return (
    <Suspense>
      <CustomFields />
    </Suspense>
  );
}
