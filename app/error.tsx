"use client";

import React from "react";
import { ErrorStateView } from "@/app/components/ui/ErrorStateView";

export default function GlobalRouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorStateView
      code="500"
      title="Something Went Wrong"
      description="An unexpected error occurred while loading this page. Please try again."
      onRetry={reset}
      primaryHref="/"
      primaryLabel="Back to Home"
    />
  );
}
