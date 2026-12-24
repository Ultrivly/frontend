"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { mutate } from "swr";
import { Alert, Button, Field, Input, cx } from "@/components/ui";
import { SignOutButton } from "@/components/sign-out-button";
import { http, org as orgPath } from "@/lib/api/client";
import { useApi, useCaseSettings } from "@/lib/api/hooks";
import type { Queue, SavedView } from "@/lib/api/types";
import { OrgProvider, useOrg } from "@/lib/org-context";
import { rememberOrg, useSession } from "@/lib/session";
import { LG, useMediaQuery } from "@/lib/use-media-query";

/**
 * Sidebar and frame for everything inside an organization. The page renders
 * straight away and loads its own data alongside the session; only the
 * sidebar waits for /me. Below `lg` the sidebar moves into a drawer behind a
 * menu button.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { orgId } = useParams<{ orgId: string }>();
  const { data, error } = useSession();
  const org = data?.user.organizations.find((o) => o.id === orgId);

  useEffect(() => {
    if (org) rememberOrg(org.id);
  }, [org]);

  if (error && error.status !== 401) {
    return (
      <main className="mx-auto mt-24 w-full max-w-sm px-4">
        <Alert>{error.message}</Alert>
      </main>
    );
  }
  if (data && !org) {
    return (
      <main className="mx-auto mt-24 flex w-full max-w-sm flex-col gap-3 px-4">
        <h1 className="text-xl font-semibold tracking-tight">Organization not found</h1>
        <p className="text-muted">It may have been deleted, or you’re no longer a member.</p>
        <Link href="/" className="text-accent hover:underline">
          Go to your organizations
        </Link>
      </main>
    );
  }

  return (
    <OrgProvider orgId={orgId}>
      <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
        <MobileBar />
        <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-border bg-surface lg:flex">
          <SidebarContent />
        </aside>
        <div className="min-w-0 flex-1">
          <AccessGate>{children}</AccessGate>
        </div>
      </div>
    </OrgProvider>
  );
}

/** Top bar for small screens: opens the sidebar as a drawer. */
function MobileBar() {
  const { org } = useOrg();
  const [open, setOpen] = useState(false);
  const docked = useMediaQuery(LG);
  const ref = useRef<HTMLDialogElement>(null);
  const show = open && !docked;

  useEffect(() => {
    const el = ref.current;
    if (!el || !show) return;
    el.showModal();
    return () => el.close();
  }, [show]);

  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-1 border-b border-border bg-surface px-1 lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={show}
        onClick={() => setOpen(true)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
        </svg>
      </button>
      <span className="truncate font-semibold">{org?.name}</span>
      <dialog
        ref={ref}
        aria-label="Menu"
        onCancel={() => setOpen(false)}
        onClick={(e) => {
          // A click on the dialog itself is on the backdrop; links inside navigate away.
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40"
      >
        {show && (
          <div className="flex h-full flex-col">
            <SidebarContent onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} />
          </div>
        )}
      </dialog>
    </header>
  );
}

function SidebarContent({ onNavigate, onClose }: { onNavigate?: () => void; onClose?: () => void }) {
  const { orgId, org, me, isAdmin, permissions } = useOrg();
  const pathname = usePathname();
  const router = useRouter();
  const base = `/orgs/${orgId}`;
  const views = useApi<SavedView[]>(`${orgPath(orgId)}/views`, "views").data;
  const queues = useApi<Queue[]>(`${orgPath(orgId)}/queues`, "queues").data;
  const orgs = me?.user.organizations ?? [];

  const link = (href: string, label: ReactNode, exact = false) => {
    const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cx(
          "block shrink-0 truncate rounded-md px-2.5 py-1.5 transition-colors pointer-coarse:py-2.5",
          active ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-foreground",
        )}
      >
        {label}
      </Link>
    );
  };

  // Settings is shown to anyone who might manage something. When roles can't
  // be listed the user holds neither users.manage nor roles.manage, so most
  // settings would refuse them; they still see the entry if they can read
  // something else under it (the pages handle 403 themselves).
  const showSettings = isAdmin || permissions === null || permissions.size > 0;

  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border p-3">
        {!org ? (
          <span aria-hidden className="h-4 w-32 animate-pulse rounded bg-hover" />
        ) : (
          <select
            aria-label="Organization"
            value={org.id}
            onChange={(e) => {
              router.push(e.target.value === "new" ? "/orgs/new" : `/orgs/${e.target.value}/cases`);
              onNavigate?.();
            }}
            className="h-8 w-full min-w-0 truncate rounded-md border border-transparent bg-surface px-1 font-semibold hover:border-border"
          >
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
            <option value="new">+ New organization</option>
          </select>
        )}
        {onClose && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="-mr-2 ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-md text-xl text-muted hover:bg-hover hover:text-foreground"
          >
            ×
          </button>
        )}
      </div>
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-2">
        {link(`${base}/cases`, "Cases", true)}
        {link(`${base}/contacts`, "Contacts")}
        {link(`${base}/knowledge`, "Knowledge base")}
        {link(`${base}/reports`, "Reports")}
        {views && views.length > 0 && (
          <>
            <p className="px-2.5 pb-1 pt-4 text-xs font-medium text-muted">Saved views</p>
            {views.map((v) => link(`${base}/views/${v.id}`, v.name))}
          </>
        )}
        {queues && queues.length > 0 && (
          <>
            <p className="px-2.5 pb-1 pt-4 text-xs font-medium text-muted">Queues</p>
            {queues.map((q) => link(`${base}/queues/${q.id}`, q.name))}
          </>
        )}
        {showSettings && <div className="mt-4">{link(`${base}/settings`, "Settings")}</div>}
      </nav>
      <div className="border-t border-border p-3">
        {me ? (
          <>
            <Link href="/settings" className="block rounded px-1 hover:bg-hover">
              <span className="block truncate font-medium">{me.user.display_name}</span>
              <span className="block truncate text-xs text-muted">{me.user.email}</span>
            </Link>
            <SignOutButton className="mt-2 h-8 w-full justify-start px-1" />
          </>
        ) : (
          <span aria-hidden className="block h-4 w-28 animate-pulse rounded bg-hover" />
        )}
      </div>
    </>
  );
}

/**
 * Organizations can require two-step verification or single sign-on. The
 * API then answers 403 mfa_required or sso_required to every request until
 * the session satisfies the policy, so this asks for it up front.
 */
function AccessGate({ children }: { children: ReactNode }) {
  const { orgId, org, me } = useOrg();
  const probe = useCaseSettings(orgId);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reason = probe.error?.status === 403 ? probe.error.code : null;

  if (reason === "sso_required" && org) {
    const back = typeof window === "undefined" ? "/" : window.location.pathname;
    return (
      <Gate title={`${org.name} requires single sign-on`}>
        <p className="text-muted">Sign in again through your organization’s identity provider to continue.</p>
        <a
          href={`/auth/oidc/start?org=${encodeURIComponent(org.slug)}&redirect_to=${encodeURIComponent(back)}`}
          className="inline-flex h-9 pointer-coarse:h-10 items-center justify-center rounded-md bg-accent px-3.5 font-medium text-white"
        >
          Continue with SSO
        </a>
      </Gate>
    );
  }

  if (reason === "mfa_required") {
    if (me && !me.user.mfa_enabled) {
      return (
        <Gate title="Set up two-step verification">
          <p className="text-muted">
            {org?.name ?? "This organization"} requires two-step verification. Add an authenticator app or a passkey to
            your account, then come back.
          </p>
          <Link
            href="/settings/security"
            className="inline-flex h-9 pointer-coarse:h-10 items-center justify-center rounded-md bg-accent px-3.5 font-medium text-white"
          >
            Go to security settings
          </Link>
        </Gate>
      );
    }
    return (
      <Gate title="Verify it’s you">
        <p className="text-muted">
          {org?.name ?? "This organization"} requires two-step verification. Enter a code from your authenticator app
          or a recovery code.
        </p>
        {error && <Alert>{error}</Alert>}
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              await http.post("/api/v1/me/mfa/verify", { code: code.trim() });
              await mutate(() => true);
            } catch {
              setError("That code didn’t work. Try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Code">
            <Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" required autoFocus />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? "Verifying…" : "Verify"}
          </Button>
        </form>
      </Gate>
    );
  }

  return <>{children}</>;
}

function Gate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto mt-24 flex w-full max-w-sm flex-col gap-4 px-4">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {children}
    </main>
  );
}
