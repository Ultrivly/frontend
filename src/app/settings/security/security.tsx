"use client";

import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { mutate } from "swr";
import { ApiError, http } from "@/lib/api/client";
import { useApi, useMe } from "@/lib/api/hooks";
import type { Me, Passkey, PasskeyCeremony, SessionInfo, TotpEnrollment } from "@/lib/api/types";
import { dateTime, timeAgo } from "@/lib/format";
import { createPasskey, passkeyErrorMessage, passkeysSupported } from "@/lib/webauthn";
import { ConfirmDialog, errorMessage, useAction, useToast } from "@/components/feedback";
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  Field,
  Input,
  PageHeader,
  SecretValue,
  Spinner,
  Tabs,
} from "@/components/ui";

const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === "true";

type Proof = { password?: string; code?: string };

export function SecuritySettings() {
  const me = useMe().data;
  if (!me) return <Spinner />;
  return (
    <>
      <PageHeader title="Security" description="How you sign in, and where you’re signed in." />
      <div className="flex flex-col gap-6">
        <PasswordCard me={me} />
        <AuthenticatorCard me={me} />
        <PasskeysCard me={me} />
        <SessionsCard />
        {GOOGLE && <LinkedAccountsCard />}
      </div>
    </>
  );
}

/**
 * Sensitive changes need proof that it's really you: your password, or a
 * current code from your authenticator app. Some only ask once two-step
 * verification is on.
 */
function ReauthDialog({
  open,
  onClose,
  me,
  title,
  description,
  extra,
  confirmLabel = "Continue",
  needsProof = true,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  me: Me;
  title: string;
  description?: string;
  extra?: React.ReactNode;
  confirmLabel?: string;
  /** False when the backend only asks for proof once two-step verification is on. */
  needsProof?: boolean;
  onSubmit: (proof: Proof) => Promise<void>;
}) {
  const [method, setMethod] = useState<"password" | "code">(me.user.has_password ? "password" : "code");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit(!needsProof ? {} : method === "password" ? { password: value } : { code: value.trim() });
      setValue("");
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "reauthentication_required"
          ? method === "password"
            ? "That password isn’t right."
            : "That code didn’t work."
          : (passkeyErrorMessage(err) ?? errorMessage(err)),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {extra}
        {needsProof && me.user.has_password && me.user.mfa_enabled && (
          <Tabs
            value={method}
            onChange={(m) => {
              setMethod(m);
              setValue("");
            }}
            tabs={[
              { value: "password", label: "Password" },
              { value: "code", label: "Authenticator code" },
            ]}
          />
        )}
        {error && <Alert>{error}</Alert>}
        {needsProof && (me.user.has_password || me.user.mfa_enabled) && (
          <Field label={method === "password" ? "Current password" : "Code from your authenticator app"}>
            <Input
              type={method === "password" ? "password" : "text"}
              autoComplete={method === "password" ? "current-password" : "one-time-code"}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function RecoveryCodes({ codes, onClose }: { codes: string[] | null; onClose: () => void }) {
  return (
    <Dialog
      open={Boolean(codes)}
      onClose={onClose}
      title="Save your recovery codes"
      description="Each code signs you in once if you lose your authenticator or passkey. They won’t be shown again."
      footer={<Button onClick={onClose}>I’ve saved them</Button>}
    >
      {codes && (
        <>
          <ul className="grid grid-cols-2 gap-2 rounded-md border border-border bg-hover p-3 font-mono text-sm">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(codes.join("\n"))}>
              Copy all
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const url = URL.createObjectURL(new Blob([codes.join("\n") + "\n"], { type: "text/plain" }));
                const a = Object.assign(document.createElement("a"), { href: url, download: "ultrivly-recovery-codes.txt" });
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

function PasswordCard({ me }: { me: Me }) {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Card
      title="Password"
      description={me.user.has_password ? "Changing it signs out your other sessions." : "Add a password so you can sign in without Google or SSO."}
    >
      <form
        className="flex max-w-sm flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await http.post("/api/v1/me/password", {
              current_password: me.user.has_password ? current : undefined,
              new_password: next,
            });
            setCurrent("");
            setNext("");
            toast.success("Password changed");
            mutate("/api/v1/me");
            mutate("/api/v1/me/sessions");
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {error && <Alert>{error}</Alert>}
        {me.user.has_password && (
          <Field label="Current password">
            <Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
        )}
        <Field label="New password" hint="At least 12 characters.">
          <Input type="password" autoComplete="new-password" minLength={12} value={next} onChange={(e) => setNext(e.target.value)} required />
        </Field>
        <div>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : me.user.has_password ? "Change password" : "Set password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function AuthenticatorCard({ me }: { me: Me }) {
  const toast = useToast();
  const [step, setStep] = useState<"idle" | "start" | "disable" | "codes">("idle");
  const [enrollment, setEnrollment] = useState<TotpEnrollment | null>(null);
  const [qrImage, setQrImage] = useState<{ uri: string; data: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);

  useEffect(() => {
    if (!enrollment) return;
    const uri = enrollment.otpauth_uri;
    QRCode.toDataURL(uri, { margin: 1, width: 180 }).then((data) => setQrImage({ uri, data }));
  }, [enrollment]);
  const qr = enrollment && qrImage?.uri === enrollment.otpauth_uri ? qrImage.data : null;

  async function begin(proof: Proof) {
    try {
      setEnrollment(await http.post<TotpEnrollment>("/api/v1/me/mfa/totp", proof));
    } catch (e) {
      if (e instanceof ApiError && e.code === "mfa_already_enabled")
        throw new Error("An authenticator app is already set up. Turn it off first to replace it.");
      throw e;
    }
  }

  return (
    <Card
      title="Authenticator app"
      description="Use an app such as 1Password, Google Authenticator or Authy to get a code when you sign in."
      actions={me.user.mfa_enabled ? <Badge tone="success">Two-step verification on</Badge> : undefined}
    >
      {enrollment ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              const result = await http.post<{ recovery_codes: string[] }>("/api/v1/me/mfa/totp/confirm", {
                factor_id: enrollment.factor_id,
                code: code.trim(),
              });
              setEnrollment(null);
              setCode("");
              setCodes(result.recovery_codes);
              mutate("/api/v1/me");
            } catch (err) {
              setError(err instanceof ApiError && err.code === "invalid_code" ? "That code didn’t work. Try the next one." : errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="flex flex-wrap items-start gap-6">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR code for your authenticator app" width={180} height={180} className="rounded-md border border-border bg-white" />
            ) : (
              <div className="size-[180px] animate-pulse rounded-md bg-hover" />
            )}
            <div className="flex w-full min-w-0 max-w-sm flex-col gap-4 sm:w-auto sm:flex-1">
              <p>Scan the code with your app, or enter this key by hand:</p>
              <SecretValue value={enrollment.secret} label="Setup key" />
              {error && <Alert>{error}</Alert>}
              <Field label="Then enter the 6-digit code it shows">
                <Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" inputMode="numeric" required autoFocus />
              </Field>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy}>
                  {busy ? "Checking…" : "Turn on"}
                </Button>
                <Button variant="ghost" onClick={() => setEnrollment(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy}
            onClick={async () => {
              if (me.user.mfa_enabled) return setStep("start");
              setBusy(true);
              try {
                await begin({});
              } catch (e) {
                toast.error(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            Set up authenticator app
          </Button>
          {me.user.mfa_enabled && (
            <>
              <Button variant="secondary" onClick={() => setStep("codes")}>
                New recovery codes
              </Button>
              <Button variant="ghost" onClick={() => setStep("disable")}>
                Turn off authenticator app
              </Button>
            </>
          )}
        </div>
      )}

      <ReauthDialog
        open={step === "start"}
        onClose={() => setStep("idle")}
        me={me}
        title="Set up an authenticator app"
        description={me.user.mfa_enabled ? "Confirm it’s you first." : undefined}
        onSubmit={begin}
      />
      <ReauthDialog
        open={step === "disable"}
        onClose={() => setStep("idle")}
        me={me}
        title="Turn off the authenticator app?"
        description="If you have no passkeys, two-step verification turns off. We’ll email you about the change."
        confirmLabel="Turn off"
        onSubmit={async (proof) => {
          await http.post("/api/v1/me/mfa/totp/disable", proof);
          toast.success("Authenticator app turned off");
          mutate("/api/v1/me");
        }}
      />
      <ReauthDialog
        open={step === "codes"}
        onClose={() => setStep("idle")}
        me={me}
        title="Create new recovery codes?"
        description="Your old recovery codes stop working."
        confirmLabel="Create codes"
        onSubmit={async (proof) => {
          const result = await http.post<{ recovery_codes: string[] }>("/api/v1/me/mfa/recovery-codes", proof);
          setCodes(result.recovery_codes);
        }}
      />
      <RecoveryCodes codes={codes} onClose={() => setCodes(null)} />
    </Card>
  );
}

function PasskeysCard({ me }: { me: Me }) {
  const passkeys = useApi<Passkey[]>("/api/v1/me/mfa/passkeys", "passkeys");
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [removing, setRemoving] = useState<Passkey | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const supported = passkeysSupported();

  return (
    <Card
      title="Passkeys"
      description="Sign in with Touch ID, Face ID, Windows Hello or a security key instead of a code."
      actions={
        supported && (
          <Button size="sm" onClick={() => setAdding(true)}>
            Add passkey
          </Button>
        )
      }
    >
      {!supported && <Alert tone="info">This browser doesn’t support passkeys.</Alert>}
      {passkeys.error && <Alert>{passkeys.error.message}</Alert>}
      {passkeys.data && passkeys.data.length === 0 && <p className="text-muted">No passkeys yet.</p>}
      {passkeys.data && passkeys.data.length > 0 && (
        <ul className="divide-y divide-border">
          {passkeys.data.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0 break-words">
                <p className="font-medium">{p.label}</p>
                <p className="text-xs text-muted">
                  Added {dateTime(p.created_at)} · {p.last_used_at ? `last used ${timeAgo(p.last_used_at)}` : "never used"}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setRemoving(p)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ReauthDialog
        open={adding}
        onClose={() => setAdding(false)}
        me={me}
        title="Add a passkey"
        needsProof={me.user.mfa_enabled}
        extra={
          <Field label="Name" hint="So you can tell your passkeys apart, for example “MacBook”.">
            <Input value={label} onChange={(e) => setLabel(e.target.value)} required />
          </Field>
        }
        confirmLabel="Create passkey"
        onSubmit={async (proof) => {
          const ceremony = await http.post<PasskeyCeremony>("/api/v1/me/mfa/passkeys/start", { label, ...proof });
          const credential = await createPasskey(ceremony.options);
          const result = await http.post<{ recovery_codes?: string[] | null }>("/api/v1/me/mfa/passkeys/finish", {
            ceremony_id: ceremony.ceremony_id,
            credential,
          });
          setLabel("");
          toast.success("Passkey added");
          if (result?.recovery_codes?.length) setCodes(result.recovery_codes);
          mutate("/api/v1/me/mfa/passkeys");
          mutate("/api/v1/me");
        }}
      />
      {removing && (
        <ReauthDialog
          open
          onClose={() => setRemoving(null)}
          me={me}
          title={`Remove “${removing.label}”?`}
          description="You won’t be able to sign in with it any more."
          confirmLabel="Remove"
          onSubmit={async (proof) => {
            await http.post(`/api/v1/me/mfa/passkeys/${removing.id}/remove`, proof);
            toast.success("Passkey removed");
            mutate("/api/v1/me/mfa/passkeys");
            mutate("/api/v1/me");
          }}
        />
      )}
      <RecoveryCodes codes={codes} onClose={() => setCodes(null)} />
    </Card>
  );
}

function describeAgent(ua: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

function SessionsCard() {
  const sessions = useApi<SessionInfo[]>("/api/v1/me/sessions", "sessions");
  const { busy, run } = useAction();
  const [confirmAll, setConfirmAll] = useState(false);
  const toast = useToast();
  const others = sessions.data?.filter((s) => !s.current).length ?? 0;
  return (
    <Card
      title="Where you’re signed in"
      actions={
        others > 0 && (
          <Button size="sm" variant="secondary" onClick={() => setConfirmAll(true)}>
            Sign out other sessions
          </Button>
        )
      }
    >
      {sessions.error && <Alert>{sessions.error.message}</Alert>}
      {!sessions.data && !sessions.error && <Spinner />}
      <ul className="divide-y divide-border">
        {sessions.data?.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="font-medium">
                {describeAgent(s.user_agent)}{" "}
                {s.current && <Badge tone="accent">This browser</Badge>}
              </p>
              <p className="break-words text-xs text-muted">
                {s.ip_address ?? "Unknown IP"} · signed in {dateTime(s.created_at)} with {s.method} · active {timeAgo(s.last_seen_at)}
              </p>
            </div>
            {!s.current && (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await http.delete(`/api/v1/me/sessions/${s.id}`);
                    await mutate("/api/v1/me/sessions");
                  }, "Session signed out")
                }
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        title="Sign out everywhere else?"
        description={`This ends ${others} other session${others === 1 ? "" : "s"}. This browser stays signed in.`}
        confirmLabel="Sign out others"
        onConfirm={async () => {
          const r = await http.post<{ signed_out: number }>("/api/v1/me/sessions/sign-out-others");
          toast.success(`Signed out ${r.signed_out} session${r.signed_out === 1 ? "" : "s"}`);
          await mutate("/api/v1/me/sessions");
        }}
      />
    </Card>
  );
}

function LinkedAccountsCard() {
  const { busy, run } = useAction();
  return (
    <Card title="Linked sign-in" description="Link your Google account to sign in with it.">
      <Button
        variant="secondary"
        disabled={busy}
        onClick={() =>
          run(async () => {
            const { url } = await http.post<{ url: string }>("/api/v1/me/identities/link", {
              provider: "google",
              redirect_to: "/settings/security",
            });
            window.location.assign(url);
          })
        }
      >
        Link Google account
      </Button>
    </Card>
  );
}
