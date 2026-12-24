"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Tailwind's `sm` and `lg` breakpoints. The sidebar is docked from `lg` up. */
export const SM = "(min-width: 40rem)";
export const LG = "(min-width: 64rem)";

/** Whether the media query matches. True on the server, which renders the desktop layout. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true);
}
