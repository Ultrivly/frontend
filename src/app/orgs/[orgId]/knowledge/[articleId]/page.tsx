import { Suspense } from "react";
import { ArticleEditor } from "../article-editor";

export default function Page() {
  return (
    <Suspense>
      <ArticleEditor />
    </Suspense>
  );
}
