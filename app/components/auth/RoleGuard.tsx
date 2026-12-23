"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getRole, ROLE_DASHBOARD_MAP, type UserRole } from "@/lib/roles";

interface RoleGuardProps {
  role?: UserRole;
  children: React.ReactNode;
}

/**
 * Client-side guard that keeps role-restricted pages in sync with the
 * Better Auth session (including expiration and logout in other tabs).
 */
export function RoleGuard({ role, children }: RoleGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const userRole = session ? getRole(session.user) : null;

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/sign-in");
      return;
    }

    if (role && userRole !== role) {
      router.replace(ROLE_DASHBOARD_MAP[userRole ?? "customer"]);
    }
  }, [isPending, session, role, userRole, router]);

  if (isPending || !session || (role && userRole !== role)) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-7xl items-center justify-center px-4 py-10">
        <p className="text-sm font-medium text-[#065F46]/70">
          Checking your session...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
