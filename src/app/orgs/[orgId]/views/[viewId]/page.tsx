import { Suspense } from "react";
import { ViewPage } from "./view-page";

export default function Page() {
  return (
    <Suspense>
      <ViewPage />
    </Suspense>
  );
}
