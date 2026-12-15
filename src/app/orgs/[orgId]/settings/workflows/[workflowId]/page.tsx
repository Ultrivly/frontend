import { Suspense } from "react";
import { WorkflowEditor } from "../workflow-editor";

export default function Page() {
  return (
    <Suspense>
      <WorkflowEditor />
    </Suspense>
  );
}
