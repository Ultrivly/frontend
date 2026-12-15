"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { mutate } from "swr";
import { http } from "@/lib/api/client";
import { useHashToken } from "@/components/auth-layout";
import { errorMessage } from "@/components/feedback";
import { Alert, Spinner } from "@/components/ui";

export function VerifyEmail() {
  const token = useHashToken();
  const [result, setResult] = useState<"working" | "done" | string>("working");
  const started = useRef(false);
  const state = token === null ? "This link is missing its token. Open the link from the email again." : result;

  useEffect(() => {
    if (started.current || !token) return;
    started.current = true;
    http
      .post("/api/v1/auth/verify-email", { token })
      .then(() => {
        setResult("done");
        mutate("/api/v1/me");
      })
      .catch((e) => setResult(errorMessage(e)));
  }, [token]);

  if (state === "working") return <Spinner label="Verifying your email" />;
  if (state === "done")
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Email verified</h1>
        <p className="text-muted">Thanks. Your address is confirmed.</p>
        <Link href="/" className="text-accent hover:underline">
          Continue to Ultrivly
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold tracking-tight">Couldn’t verify your email</h1>
      <Alert>{state}</Alert>
      <p className="text-muted">The link may have expired. Sign in and request a new one from your account settings.</p>
    </div>
  );
}
