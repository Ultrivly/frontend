"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Alert, Spinner } from "@/components/ui";
import { lastOrg, useSession } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";

/** Opens the organization the user last worked in, or their first one. */
export function Home() {
  const { data, error } = useSession();
  const router = useRouter();
  const orgs = data?.user.organizations;

  useEffect(() => {
    if (!orgs?.length) return;
    const remembered = lastOrg();
    const org = orgs.find((o) => o.id === remembered) ?? orgs[0];
    router.replace(`/orgs/${org.id}/cases`);
  }, [orgs, router]);

  if (error && error.status !== 401) {
    return (
      <main className="mx-auto mt-24 w-full max-w-sm px-4">
        <Alert>{error.message}</Alert>
      </main>
    );
  }

  if (orgs && orgs.length === 0) {
    return (
      <main className="mx-auto mt-24 flex w-full max-w-sm flex-col gap-4 px-4">
        <h1 className="text-xl font-semibold tracking-tight">You’re not in an organization yet</h1>
        <p className="text-muted">
          Create one for your team, or ask an admin of an existing organization to invite {data?.user.email}.
        </p>
        <Link
          href="/orgs/new"
          className="inline-flex h-9 pointer-coarse:h-10 items-center justify-center rounded-md bg-accent px-3.5 font-medium text-white"
        >
          Create an organization
        </Link>
        <div className="flex justify-between">
          <Link href="/portal" className="self-center text-accent hover:underline">
            Go to my support requests
          </Link>
          <SignOutButton />
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center">
      <Spinner />
    </main>
  );
}
