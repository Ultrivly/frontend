import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth-layout";
import { ResetPassword } from "./reset-password";

export const metadata: Metadata = { title: "Choose a new password" };

export default function Page() {
  return (
    <AuthLayout>
      <ResetPassword />
    </AuthLayout>
  );
}
