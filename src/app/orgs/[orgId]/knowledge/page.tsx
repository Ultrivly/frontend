import type { Metadata } from "next";
import { Suspense } from "react";
import { KnowledgeList } from "./knowledge-list";

export const metadata: Metadata = { title: "Knowledge base" };

export default function Page() {
  return (
    <Suspense>
      <KnowledgeList />
    </Suspense>
  );
}
