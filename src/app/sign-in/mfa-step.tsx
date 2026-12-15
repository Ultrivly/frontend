"use client";

import { useState, type FormEvent } from "react";
import { ApiError, http } from "@/lib/api/client";
import type { PasskeyCeremony } from "@/lib/api/types";
import { getPasskey, passkeyErrorMessage, passkeysSupported } from "@/lib/webauthn";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Field, Input } from "@/components/ui";

/**
 * Second sign-in step. `challenge` comes from the sign-in response; after an
 * SSO sign-in it's null and the backend reads it from its MFA cookie instead.
 */
export function MfaStep({
  challenge,
  onDone,
  onBack,
}: {
  challenge: string | null;
  onDone: () => Promise<void> | void;
  onBack?: () => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await http.post("/api/v1/auth/mfa", { challenge, code: code.trim() });
      await onDone();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status < 500 && e.status !== 429
          ? e.code === "mfa_challenge_expired"
            ? "This sign-in attempt has expired. Go back and sign in again."
            : "That code didn’t work. Check your authenticator app and try again."
          : errorMessage(e),
      );
      setBusy(false);
    }
  }

  async function usePasskey() {
    setBusy(true);
    setError(null);
    try {
      const ceremony = await http.post<PasskeyCeremony>("/api/v1/auth/mfa/passkey/start", { challenge });
      const credential = await getPasskey(ceremony.options);
      await http.post("/api/v1/auth/mfa/passkey/finish", {
        challenge,
        ceremony_id: ceremony.ceremony_id,
        credential,
      });
      await onDone();
    } catch (e) {
      setError(passkeyErrorMessage(e) ?? errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submitCode} className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Two-step verification</h1>
        <p className="mt-1 text-muted">Enter the 6-digit code from your authenticator app, or a recovery code.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      <Field label="Code">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="one-time-code"
          autoFocus
          required
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Verifying…" : "Verify"}
      </Button>
      {passkeysSupported() && (
        <Button variant="secondary" disabled={busy} onClick={usePasskey}>
          Use a passkey instead
        </Button>
      )}
      {onBack && (
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
      )}
    </form>
  );
}
