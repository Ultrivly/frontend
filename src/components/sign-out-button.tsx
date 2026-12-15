"use client";

import { useState } from "react";
import { http } from "@/lib/api/client";
import { Button } from "./ui";

export function SignOutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await http.post("/api/v1/auth/sign-out").catch(() => {});
        // A full page load, not a client navigation, so nothing cached from the
        // old session survives in memory.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/sign-in");
      }}
    >
      {busy ? "Signing out…" : "Sign out"}
    </Button>
  );
}
