"use client";

import Link from "next/link";
import { http } from "@/lib/api/client";
import { useMe } from "@/lib/api/hooks";
import { useAction } from "@/components/feedback";
import { Alert, Badge, Button, Card, KeyValue, PageHeader, Spinner } from "@/components/ui";

export function ProfileSettings() {
  const { data } = useMe();
  const { busy, run } = useAction();
  if (!data) return <Spinner />;
  const u = data.user;
  return (
    <>
      <PageHeader title="Profile" />
      <div className="flex flex-col gap-6">
        {!u.email_verified && (
          <Alert tone="warning">
            <div className="flex items-center justify-between gap-4">
              <span>Your email address isn’t verified yet. Check your inbox for the link.</span>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => run(() => http.post("/api/v1/me/verification-email"), "Verification email sent")}
              >
                Resend email
              </Button>
            </div>
          </Alert>
        )}
        <Card title="Account">
          <KeyValue
            items={[
              ["Name", u.display_name],
              [
                "Email",
                <span key="e" className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 break-words">{u.email}</span>
                  {u.email_verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Unverified</Badge>}
                </span>,
              ],
              ["Password", u.has_password ? "Set" : "Not set (you sign in with Google or SSO)"],
              ["Two-step verification", u.mfa_enabled ? <Badge key="m" tone="success">On</Badge> : "Off"],
            ]}
          />
          <p className="mt-4 text-muted">
            Change your password and sign-in methods in{" "}
            <Link href="/settings/security" className="text-accent hover:underline">
              Security
            </Link>
            .
          </p>
        </Card>
        <Card title="Organizations">
          {u.organizations.length === 0 ? (
            <p className="text-muted">You aren’t a member of any organization.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {u.organizations.map((o) => (
                <li key={o.id} className="flex items-center justify-between">
                  <span>
                    {o.name} <span className="text-muted">({o.slug})</span>
                  </span>
                  <Link href={`/orgs/${o.id}/cases`} className="text-accent hover:underline">
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/orgs/new" className="mt-4 inline-block text-accent hover:underline">
            Create an organization
          </Link>
        </Card>
      </div>
    </>
  );
}
