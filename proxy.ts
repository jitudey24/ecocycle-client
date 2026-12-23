import { NextRequest, NextResponse } from "next/server";
import { getBackendOrigin } from "./lib/api-config";
import { getRole, ROLE_DASHBOARD_MAP, type UserRole } from "./lib/roles";

const AUTH_URL = getBackendOrigin();

const routeRoles: { prefix: string; role: UserRole }[] = [
  { prefix: "/admin", role: "admin" },
  { prefix: "/operator", role: "operator" },
  { prefix: "/dashboard", role: "customer" },
];

/**
 * Better Auth's session cookie is host-only for the backend origin. When the
 * backend runs on a different host than this app (BACKEND_URL /
 * NEXT_PUBLIC_AUTH_URL, e.g. the deployed Vercel server), the browser never
 * attaches that cookie to requests for this origin — forwarding the incoming
 * `cookie` header therefore always yielded `null` from `get-session` and
 * bounced every authenticated user back to `/sign-in` right after Google or
 * email sign-in.
 *
 * So the redirect decision depends on what the request actually carries:
 *
 * - No session cookie on the request → nothing verifiable server-side; pass
 *   through and let the client-side guards (SessionRoleSync / RoleGuard),
 *   which verify the session directly against the backend, do the redirect.
 *   They already wait for the session check to settle, so this cannot loop
 *   or redirect prematurely.
 * - Session cookie present (same-host deployments, or a stale cookie) →
 *   verify server-side as before: an expired/invalid session goes to
 *   `/sign-in`, and a role mismatch goes to the dashboard that matches the
 *   server-assigned role. Authentication is still enforced either way —
 *   backend APIs reject data requests without a valid session regardless.
 */
function hasSessionCookie(cookieHeader: string): boolean {
  return /(?:^|[;\s])(?:__Secure-|__Host-)?better-auth\.session_token=/.test(
    cookieHeader
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookie = request.headers.get("cookie") ?? "";

  if (!hasSessionCookie(cookie)) {
    return NextResponse.next();
  }

  let userRole: UserRole | null = null;

  try {
    const response = await fetch(`${AUTH_URL}/api/auth/get-session`, {
      headers: { cookie },
      cache: "no-store",
    });

    if (response.ok) {
      const session = (await response.json()) as {
        user?: { role?: unknown; banned?: boolean | null };
      } | null;

      if (session?.user && !session.user.banned) {
        userRole = getRole(session.user);
      }
    }
  } catch {
    userRole = null;
  }

  if (!userRole) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  const matchedRoute = routeRoles.find((entry) =>
    pathname.startsWith(entry.prefix)
  );

  if (matchedRoute && userRole !== matchedRoute.role) {
    return NextResponse.redirect(
      new URL(ROLE_DASHBOARD_MAP[userRole], request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/operator/:path*",
    "/admin/:path*",
    "/profile",
    "/profile/:path*",
  ],
};
