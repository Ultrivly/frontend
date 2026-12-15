"use client";

import { useState, type FormEvent } from "react";
import { ApiError, http } from "@/lib/api/client";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input } from "@/components/ui";

export function SignUpForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ApiError | string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await http.post("/api/v1/auth/sign-up", { display_name: name, email, password });
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiError ? e : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Check your email</h1>
        <p className="text-muted">
          We sent a link to <span className="font-medium text-foreground">{email}</span>. Open it to verify your address,
          then sign in.
        </p>
      </div>
    );
  }

  const fieldError = (f: string) => (error instanceof ApiError && error.field === f ? error.message : null);
  const general = error instanceof ApiError ? (error.field ? null : error.message) : error;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Create an account</h1>
      {general && <Alert>{general}</Alert>}
      <Field label="Your name" error={fieldError("display_name")}>
        <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus required />
      </Field>
      <Field label="Work email" error={fieldError("email")}>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </Field>
      <Field label="Password" hint="At least 12 characters." error={fieldError("password")}>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={12}
          required
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
