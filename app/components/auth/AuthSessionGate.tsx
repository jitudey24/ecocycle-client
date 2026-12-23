"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getRole, ROLE_DASHBOARD_MAP } from "@/lib/roles";

interface AuthSessionGateProps {
  children: React.ReactNode;
}

function SessionCheckPanel({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex min-h-64 w-full flex-col items-center justify-center gap-3 px-4 py-10 text-center"
    >
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-2 border-[#064E3B]/20 border-t-[#064E3B]"
      />
      <p className="text-sm font-medium text-[#065F46]/70">{message}</p>
    </div>
  );
}

/**
 * Keeps authenticated users off the Login and Register pages.
 *
 * After Google sign-in the OAuth callback lands on the backend origin (which
 * sets the session cookie there) and then redirects back to this app, so the
 * session has to be re-read here. This gate shares the singleton `authClient`
 * store with the Navbar and the dashboard guards, and once the check settles
 * it redirects to the dashboard that matches the user's server-assigned role
 * (roles are never hardcoded or assumed).
 *
 * Guard rails against premature redirects and loops:
 * - Waits for `isPending` to settle before deciding; an unreachable backend
 *   resolves to "no session" and simply shows the form instead of spinning
 *   forever or bouncing.
 * - Only redirects when a verified session exists, so unauthenticated visits
 *   can never ping-pong between the auth pages and a dashboard.
 * - Banned sessions are never redirected — SessionRoleSync sends banned users
 *   back to `/sign-in`, so redirecting them here would loop indefinitely.
 * - Uses `router.replace` so the auth pages do not pile up in history.
 */
export function AuthSessionGate({ children }: AuthSessionGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user ?? null;
  const isBanned = Boolean(
    (user as { banned?: boolean | null } | null)?.banned
  );
  const dashboardHref =
    user && !isBanned ? ROLE_DASHBOARD_MAP[getRole(user)] : null;
  const isRedirecting = Boolean(dashboardHref) && pathname !== dashboardHref;

  useEffect(() => {
    if (isPending || !dashboardHref || pathname === dashboardHref) return;
    router.replace(dashboardHref);
  }, [isPending, dashboardHref, pathname, router]);

  if (isPending) {
    return <SessionCheckPanel message="Checking your session..." />;
  }

  if (isRedirecting) {
    return <SessionCheckPanel message="Signed in! Redirecting to your dashboard..." />;
  }

  return <>{children}</>;
}
