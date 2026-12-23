import { NextRequest, NextResponse } from "next/server";
import { getBackendOrigin } from "./lib/api-config";
import { getRole, ROLE_DASHBOARD_MAP, type UserRole } from "./lib/roles";

const AUTH_URL = getBackendOrigin();

const routeRoles: { prefix: string; role: UserRole }[] = [
  { prefix: "/admin", role: "admin" },
  { prefix: "/operator", role: "operator" },
  { prefix: "/dashboard", role: "customer" },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookie = request.headers.get("cookie") ?? "";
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
