import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactList } from "./contact-list";

export const metadata: Metadata = { title: "Contacts" };

export default function Page() {
  return (
    <Suspense>
      <ContactList />
    </Suspense>
  );
}
