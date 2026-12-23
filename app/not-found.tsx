import React from "react";
import { ErrorStateView } from "@/app/components/ui/ErrorStateView";

export default function NotFoundPage() {
  return (
    <ErrorStateView
      code="404"
      title="Page Not Found"
      description="The page you are looking for does not exist or may have been moved."
      primaryHref="/"
      primaryLabel="Back to Home"
    />
  );
}
