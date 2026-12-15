import type { NextConfig } from "next";

// The browser only ever talks to this app's own origin. Requests to /api/* are
// forwarded to the Ultrivly backend, so the session cookie stays first-party and
// the backend's same-origin CSRF check passes. Set the backend's
// ULTRIVLY_PUBLIC_URL to this app's URL (http://localhost:3000 in development).
const apiUrl = process.env.ULTRIVLY_API_URL ?? "http://127.0.0.1:8080";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Keep the dev badge clear of the sidebar's account menu.
  devIndicators: { position: "bottom-right" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiUrl}/api/:path*` },
      // Browser redirects for Google, OIDC and SAML sign-in.
      { source: "/auth/:path*", destination: `${apiUrl}/auth/:path*` },
    ];
  },
};

export default nextConfig;
