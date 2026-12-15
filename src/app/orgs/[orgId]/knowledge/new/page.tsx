import type { Metadata } from "next";
import { Suspense } from "react";
import { ArticleEditor } from "../article-editor";

export const metadata: Metadata = { title: "New article" };

export default function Page() {
  return (
    <Suspense>
      <ArticleEditor />
    </Suspense>
  );
}
