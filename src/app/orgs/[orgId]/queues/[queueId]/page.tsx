import { Suspense } from "react";
import { QueuePage } from "./queue-page";

export default function Page() {
  return (
    <Suspense>
      <QueuePage />
    </Suspense>
  );
}
