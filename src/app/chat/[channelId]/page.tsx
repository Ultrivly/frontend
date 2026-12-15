import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatTest } from "./chat-test";

export const metadata: Metadata = { title: "Chat widget test" };

export default function Page() {
  return (
    <Suspense>
      <ChatTest />
    </Suspense>
  );
}
