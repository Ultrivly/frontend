import { Suspense } from "react";
import { CaseView } from "./case-view";

export default function CasePage() {
  return (
    <Suspense>
      <CaseView />
    </Suspense>
  );
}
