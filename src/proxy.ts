import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: send visitors with no session cookie straight to the
// sign-in page instead of rendering the app and then bouncing. The backend
// still checks every request, and the app handles a 401 from an expired or
// revoked session itself.
const SESSION_COOKIES = ["__Host-ultrivly_session", "ultrivly_session"];

export function proxy(request: NextRequest) {
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (!hasSession) {
    const url = new URL("/sign-in", request.url);
    const next = request.nextUrl.pathname + request.nextUrl.search;
    if (next !== "/") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/orgs/:path*", "/settings/:path*", "/portal/:path*"],
};
