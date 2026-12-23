"use client";

import React from "react";
import { HelpCircle } from "lucide-react";
import { ModulePlaceholderPage } from "@/app/components/dashboard/ModulePlaceholderPage";

export default function AdminHelpPage() {
  return (
    <ModulePlaceholderPage
      title="Help & Support"
      description="Platform administration documentation and operational support resources."
      badge="Support"
      backHref="/admin/dashboard"
      backLabel="Back to Admin Overview"
      icon={HelpCircle}
      plannedFeatures={[
        "Operator onboarding & area assignment guide",
        "Category & pricing configuration reference",
        "Recycling center management documentation",
        "System health & escalation contacts",
      ]}
    />
  );
}
