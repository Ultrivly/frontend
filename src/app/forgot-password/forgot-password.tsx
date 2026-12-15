"use client";

import { useState, type FormEvent } from "react";
import { http } from "@/lib/api/client";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input } from "@/components/ui";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await http.post("/api/v1/auth/forgot-password", { email });
      setSent(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Check your email</h1>
        <p className="text-muted">
          If an account uses <span className="font-medium text-foreground">{email}</span>, we’ve sent it a link to reset
          the password. The link works once and expires after a short time.
        </p>
      </div>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-1 text-muted">Enter your email and we’ll send you a reset link.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      <Field label="Email">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
