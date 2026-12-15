"use client";

import { useRouter } from "next/navigation";
import { mutate } from "swr";
import { MfaStep } from "../mfa-step";

export function SsoMfa() {
  const router = useRouter();
  return (
    <MfaStep
      challenge={null}
      onDone={async () => {
        await mutate(() => true, undefined, { revalidate: false });
        router.replace("/");
      }}
      onBack={() => router.replace("/sign-in")}
    />
  );
}
