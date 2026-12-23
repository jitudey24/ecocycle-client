"use client";

import React from "react";
import { HelpCircle } from "lucide-react";
import { ModulePlaceholderPage } from "@/app/components/dashboard/ModulePlaceholderPage";

export default function OperatorHelpPage() {
  return (
    <ModulePlaceholderPage
      title="Help & Support"
      description="Operator guidelines for collection routes, weight logging, and recycling handoffs."
      badge="Support"
      backHref="/operator/dashboard"
      backLabel="Back to Operator Overview"
      icon={HelpCircle}
      plannedFeatures={[
        "Collection verification & weight logging guide",
        "Route & schedule exception handling",
        "Recycling center handoff procedures",
        "Operator dispatch support contact",
      ]}
    />
  );
}
