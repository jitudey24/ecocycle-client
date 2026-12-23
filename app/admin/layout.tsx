import React from "react";
import { DashboardLayout } from "@/app/components/dashboard/DashboardLayout";
import { SessionRoleSync } from "@/app/components/dashboard/SessionRoleSync";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SessionRoleSync role="admin" />
      <DashboardLayout role="admin">{children}</DashboardLayout>
    </>
  );
}
