import { NextRequest, NextResponse } from "next/server";
import { getBackendOrigin } from "./lib/api-config";
import { getRole, ROLE_DASHBOARD_MAP, type UserRole } from "./lib/roles";

const AUTH_URL = getBackendOrigin();

/**
 * Hostname of the Better Auth origin. `null` when `AUTH_URL` cannot be parsed,
 * in which case the legacy server-side verification path is kept as a safe
 * fallback (it is authoritative whenever the cookie genuinely belongs to this
 * origin).
 */
function resolveAuthHostname(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

const AUTH_HOSTNAME = resolveAuthHostname(AUTH_URL);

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
 * - A session cookie on a DIFFERENT host than the backend → it cannot be the
 *   live session (host-only cookies are never sent across hosts); it is a
 *   leftover from an older same-origin auth setup. Ignore it and pass through
 *   for the same reason as the no-cookie case — see `proxy()` below.
 * - Session cookie present on the SAME host as the backend (same-host
 *   deployments, where host-only cookies are shared across ports) → verify
 *   server-side: an expired/invalid session goes to `/sign-in`, and a role
 *   mismatch goes to the dashboard that matches the server-assigned role.
 *   Authentication is still enforced either way — backend APIs reject data
 *   requests without a valid session regardless.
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

  /**
   * Cross-host deployment: any Better Auth cookie carried by this origin is a
   * leftover (older same-origin auth client / `/api/auth` rewrite, or an
   * earlier local backend on the same host), never the live session — the
   * live cookie is host-only for `AUTH_HOSTNAME`.
   *
   * Treating that leftover as authoritative is what broke Google login: the
   * client-side guards read the real session directly from the backend, so
   * AuthSessionGate redirected to the dashboard while this proxy — failing to
   * verify the leftover against the backend — redirected straight back to
   * `/sign-in`. An endless loop followed: the user stayed on the sign-in page
   * with an indefinite "Signed in! Redirecting..." spinner and the dashboard
   * never opened, even though the navbar showed the signed-in user.
   *
   * Ignoring the leftover restores a single source of truth: the client
   * guards verify the real session against the backend and redirect, exactly
   * as they already do for requests that carry no cookie at all, and backend
   * APIs still reject every unauthenticated data request.
   */
  if (AUTH_HOSTNAME && AUTH_HOSTNAME !== request.nextUrl.hostname) {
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
