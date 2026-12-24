"use client";

import Script from "next/script";
import { useParams } from "next/navigation";
import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** A blank page with the chat widget on it, for trying a chat channel. */
export function ChatTest() {
  const { channelId } = useParams<{ channelId: string }>();
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  // The backend only answers chat polls that carry an Origin header, and
  // browsers leave it off same-origin GETs. Customer sites are always
  // cross-origin; here, in local development, reach the API through the
  // other loopback name so the widget behaves as it will on a real site.
  const local = useSyncExternalStore(noSubscribe, () => ["localhost", "127.0.0.1"].includes(window.location.hostname), () => false);
  const api = !origin ? "" : local ? origin.replace(/\/\/(localhost|127\.0\.0\.1)/, (_, h) => `//${h === "localhost" ? "127.0.0.1" : "localhost"}`) : origin;
  return (
    <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="text-xl font-semibold tracking-tight">Chat widget test page</h1>
      <p className="mt-2 text-muted">
        The chat button is in the bottom-right corner. Messages you send create a real case. This only works if{" "}
        <code className="font-mono">{origin}</code> is in the channel’s allowed websites.
      </p>
      {!local && origin && (
        <p className="mt-2 text-muted">
          Replies from agents won’t appear on this page, because it’s on the same site as the API. Embed the widget on
          your own website to try the full conversation.
        </p>
      )}
      {origin && <Script src="/ultrivly-chat.js" data-channel={channelId} data-api={api} strategy="afterInteractive" />}
    </main>
  );
}
