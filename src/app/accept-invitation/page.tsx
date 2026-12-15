import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth-layout";
import { AcceptInvitation } from "./accept-invitation";

export const metadata: Metadata = { title: "Accept invitation" };

export default function Page() {
  return (
    <AuthLayout>
      <AcceptInvitation />
    </AuthLayout>
  );
}
