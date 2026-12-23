"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/app/home/Navbar";
import { RoleGuard } from "@/app/components/auth/RoleGuard";
import { ProfileSettingsView } from "@/app/components/profile/ProfileSettingsView";
import { authClient } from "@/lib/auth-client";
import { getRole, ROLE_DASHBOARD_MAP } from "@/lib/roles";

function AuthenticatedProfileContent() {
  const { data: session } = authClient.useSession();
  const dashboardHref = session?.user
    ? ROLE_DASHBOARD_MAP[getRole(session.user)]
    : "/";

  return (
    <main className="mx-auto min-h-[calc(100vh-4.5rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto mb-6 max-w-4xl">
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-2 rounded-xl border border-[#064E3B]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#064E3B] shadow-xs transition-colors hover:bg-[#ECFDF5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
      <ProfileSettingsView />
    </main>
  );
}

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-[#ECFDF5] text-[#064E3B]">
      <Navbar />
      <RoleGuard>
        <AuthenticatedProfileContent />
      </RoleGuard>
    </div>
  );
}
