import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth-layout";
import { VerifyEmail } from "./verify-email";

export const metadata: Metadata = { title: "Verify email" };

export default function Page() {
  return (
    <AuthLayout>
      <VerifyEmail />
    </AuthLayout>
  );
}
