"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { mutate } from "swr";
import { ApiError, http } from "@/lib/api/client";
import { useMe } from "@/lib/api/hooks";
import { tokenFromHash, useHashToken } from "@/components/auth-layout";
import { errorMessage } from "@/components/feedback";
import { Alert, Button, Spinner } from "@/components/ui";
import { SignOutButton } from "@/components/sign-out-button";

// The token travels in the URL fragment. Keep it across the sign-in or
// sign-up detour, which drops the fragment.
const KEY = "ultrivly:invitation";

export function AcceptInvitation() {
  const router = useRouter();
  const me = useMe();
  const token = useHashToken(KEY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromHash = tokenFromHash();
    if (fromHash) sessionStorage.setItem(KEY, fromHash);
  }, []);

  if (token === undefined) return <Spinner />;
  if (!token)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Invitation link incomplete</h1>
        <p className="text-muted">Open the link from your invitation email again.</p>
      </div>
    );

  if (me.isLoading) return <Spinner />;

  if (me.error?.status === 401) {
    const next = encodeURIComponent("/accept-invitation");
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold tracking-tight">You’ve been invited to Ultrivly</h1>
        <p className="text-muted">Sign in, or create an account with the email address the invitation was sent to.</p>
        <Link
          href={`/sign-in?next=${next}`}
          className="inline-flex h-9 pointer-coarse:h-10 items-center justify-center rounded-md bg-accent px-3.5 font-medium text-white"
        >
          Sign in to accept
        </Link>
        <Link
          href={`/sign-up?next=${next}`}
          className="inline-flex h-9 pointer-coarse:h-10 items-center justify-center rounded-md border border-border bg-surface px-3.5 font-medium hover:bg-hover"
        >
          Create an account
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold tracking-tight">Join the organization</h1>
      <p className="text-muted">
        You’re signed in as <span className="font-medium text-foreground">{me.data?.user.email}</span>.
      </p>
      {error && <Alert>{error}</Alert>}
      <Button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const { org_id } = await http.post<{ org_id: string }>("/api/v1/invitations/accept", { token });
            sessionStorage.removeItem(KEY);
            await mutate("/api/v1/me");
            router.replace(`/orgs/${org_id}/cases`);
          } catch (e) {
            setError(
              e instanceof ApiError && e.code === "invitation_wrong_account"
                ? "This invitation was sent to a different email address. Sign out and use that account."
                : errorMessage(e),
            );
            setBusy(false);
          }
        }}
      >
        {busy ? "Joining…" : "Accept invitation"}
      </Button>
      <SignOutButton />
    </div>
  );
}
