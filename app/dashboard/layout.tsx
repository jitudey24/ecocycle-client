import React from "react";
import { DashboardLayout } from "@/app/components/dashboard/DashboardLayout";
import { SessionRoleSync } from "@/app/components/dashboard/SessionRoleSync";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SessionRoleSync role="customer" />
      <DashboardLayout role="customer">{children}</DashboardLayout>
    </>
  );
}
