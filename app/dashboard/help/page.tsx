"use client";

import React from "react";
import { HelpCircle } from "lucide-react";
import { ModulePlaceholderPage } from "@/app/components/dashboard/ModulePlaceholderPage";

export default function CustomerHelpPage() {
  return (
    <ModulePlaceholderPage
      title="Help & Support"
      description="Find answers about scheduling waste pickups, payments, and recycling guidelines."
      badge="Support"
      backHref="/dashboard"
      backLabel="Back to Customer Overview"
      icon={HelpCircle}
      plannedFeatures={[
        "Pickup scheduling & cancellation guidelines",
        "Accepted waste categories & sorting tips",
        "Payment & billing support",
        "Contact EcoCycle support team",
      ]}
    />
  );
}
