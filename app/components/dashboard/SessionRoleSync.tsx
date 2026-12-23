"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getRole, ROLE_DASHBOARD_MAP, type UserRole } from "@/lib/roles";

/**
 * Keeps role-restricted dashboard layouts in sync with the Better Auth
 * session on the client without dropping child route segments during
 * Next.js instant-navigation validation.
 */
export function SessionRoleSync({ role }: { role: UserRole }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const userRole = session ? getRole(session.user) : null;

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/sign-in");
      return;
    }

    const isBanned = Boolean(
      (session.user as { banned?: boolean | null }).banned
    );
    if (isBanned) {
      router.replace("/sign-in");
      return;
    }

    if (userRole !== role) {
      router.replace(ROLE_DASHBOARD_MAP[userRole ?? "customer"]);
    }
  }, [isPending, session, role, userRole, router]);

  return null;
}
