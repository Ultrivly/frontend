import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileSettings } from "./profile";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <Suspense>
      <ProfileSettings />
    </Suspense>
  );
}
