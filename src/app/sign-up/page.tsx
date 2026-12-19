import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account" };

export default function Page() {
  return (
    <AuthLayout
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className="text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
      <p className="mt-4 text-center text-xs text-muted">
        By creating an account, you agree to the{" "}
        <Link href="/legal/terms" className="text-accent hover:underline">Terms of Service</Link> and acknowledge the{" "}
        <Link href="/legal/privacy" className="text-accent hover:underline">Privacy Policy</Link>.
      </p>
    </AuthLayout>
  );
}
