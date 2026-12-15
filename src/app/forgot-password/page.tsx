import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { ForgotPassword } from "./forgot-password";

export const metadata: Metadata = { title: "Reset your password" };

export default function Page() {
  return (
    <AuthLayout
      footer={
        <Link href="/sign-in" className="text-accent hover:underline">
          Back to sign in
        </Link>
      }
    >
      <ForgotPassword />
    </AuthLayout>
  );
}
