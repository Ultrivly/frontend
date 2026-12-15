import { Suspense } from "react";
import { ContactPage } from "./contact-page";

export default function Page() {
  return (
    <Suspense>
      <ContactPage />
    </Suspense>
  );
}
