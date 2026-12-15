"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { http } from "@/lib/api/client";
import { tokenFromHash } from "@/components/auth-layout";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input } from "@/components/ui";

export function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don’t match.");
      return;
    }
    const token = tokenFromHash();
    if (!token) {
      setError("This link is missing its token. Open the link from the email again.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await http.post("/api/v1/auth/reset-password", { token, password });
      setDone(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Password changed</h1>
        <p className="text-muted">Sign in with your new password. Your other sessions were signed out.</p>
        <Link href="/sign-in" className="text-accent hover:underline">
          Sign in
        </Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Choose a new password</h1>
      {error && <Alert>{error}</Alert>}
      <Field label="New password" hint="At least 12 characters.">
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={12} autoFocus required />
      </Field>
      <Field label="Confirm new password">
        <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}
