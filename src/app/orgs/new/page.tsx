import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth-layout";
import { NewOrg } from "./new-org";

export const metadata: Metadata = { title: "New organization" };

export default function Page() {
  return (
    <AuthLayout>
      <NewOrg />
    </AuthLayout>
  );
}
