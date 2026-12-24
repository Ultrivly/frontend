"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { mutate } from "swr";
import { ApiError, http } from "@/lib/api/client";
import type { SignInResult } from "@/lib/api/types";
import { safeNext } from "@/components/auth-layout";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input } from "@/components/ui";
import { MfaStep } from "./mfa-step";

/** Messages for the ?error= codes the backend's SSO redirects carry. */
const SSO_ERRORS: Record<string, string> = {
  sso_cancelled: "Sign-in was cancelled at your identity provider.",
  sso_state_invalid: "That sign-in link expired or was opened in a different browser. Try again.",
  sso_unavailable: "Single sign-on isn’t set up for that organization.",
  sso_provider_error: "Your identity provider returned an error. Try again, or contact your admin.",
  sso_required: "Your organization requires you to sign in with single sign-on.",
  mfa_required: "Two-step verification is required.",
};

// Shown only when the backend has Google sign-in configured.
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === "true";

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const initialError = params.get("error");

  const [step, setStep] = useState<"password" | "mfa" | "sso">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [challenge, setChallenge] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    initialError ? (SSO_ERRORS[initialError] ?? "Sign-in failed. Try again.") : null,
  );
  const [busy, setBusy] = useState(false);

  async function finish() {
    await mutate(() => true, undefined, { revalidate: false });
    router.replace(next);
  }

  async function submitPassword(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await http.post<SignInResult>("/api/v1/auth/sign-in", { email, password });
      if (result.status === "mfa_required") {
        setChallenge(result.challenge);
        setStep("mfa");
        setBusy(false);
        return;
      }
      await finish();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setError("That email and password don’t match an account.");
      else if (e instanceof ApiError && e.code === "sso_required") {
        setError(SSO_ERRORS.sso_required);
        setStep("sso");
      } else setError(errorMessage(e));
      setBusy(false);
    }
  }

  if (step === "mfa") {
    return <MfaStep challenge={challenge} onDone={finish} onBack={() => setStep("password")} />;
  }

  if (step === "sso") {
    return (
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const q = new URLSearchParams({ org: orgSlug.trim(), redirect_to: next });
          // A backend route (proxied under /auth), so a full navigation.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign(`/auth/oidc/start?${q}`);
        }}
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Sign in with SSO</h1>
          <p className="mt-1 text-muted">Enter your organization’s Ultrivly ID. Your admin can tell you what it is.</p>
        </div>
        {error && <Alert>{error}</Alert>}
        <Field label="Organization ID" hint="For example: acme">
          <Input value={orgSlug} onChange={(e) => setOrgSlug(e.target.value)} autoFocus required />
        </Field>
        <Button type="submit">Continue</Button>
        <Button variant="ghost" onClick={() => setStep("password")}>
          Back
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={submitPassword} className="flex flex-col gap-5">
        <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
        {error && <Alert>{error}</Alert>}
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </Field>
        <Field
          label={
            <span className="flex justify-between">
              Password
              <Link href="/forgot-password" className="font-normal text-accent hover:underline">
                Forgot password?
              </Link>
            </span>
          }
        >
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      {GOOGLE && (
        <a
          href={`/auth/oidc/start?provider=google&redirect_to=${encodeURIComponent(next)}`}
          className="inline-flex h-9 pointer-coarse:h-10 items-center justify-center rounded-md border border-border bg-surface font-medium hover:bg-hover"
        >
          Continue with Google
        </a>
      )}
      <Button variant="secondary" onClick={() => { setError(null); setStep("sso"); }}>
        Sign in with SSO
      </Button>
    </div>
  );
}
