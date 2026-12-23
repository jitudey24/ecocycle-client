import React from "react";
import { Card, CardContent } from "@/app/components/ui/card";

interface StatCardProps {
  title: string;
  value?: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function StatCard({
  title,
  value = "—",
  subtitle = "Awaiting API data",
  icon: Icon,
}: StatCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md hover:shadow-[#064E3B]/10">
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-[#065F46]/80">
              {title}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl">
              {value}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[#047857]/80">
              {subtitle}
            </p>
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/15">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
