import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth-layout";
import { SsoMfa } from "./sso-mfa";

export const metadata: Metadata = { title: "Two-step verification" };

/** Where the backend sends people after an SSO sign-in that still needs a second step. */
export default function Page() {
  return (
    <AuthLayout>
      <SsoMfa />
    </AuthLayout>
  );
}
