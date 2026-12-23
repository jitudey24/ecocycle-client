import React from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";

interface ChartCardProps {
  title: string;
  description: string;
  badgeLabel?: string;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  description,
  badgeLabel = "Live DB",
  isEmpty = false,
  emptyMessage = "No collection records available yet.",
  children,
  className = "",
}: ChartCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge variant="outline" className="shrink-0">
          {badgeLabel}
        </Badge>
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <div className="flex h-64 w-full items-center justify-center rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-6 text-center text-xs font-medium text-[#065F46]/80">
            {emptyMessage}
          </div>
        ) : (
          <div className="h-64 w-full">{children}</div>
        )}
      </CardContent>
    </Card>
  );
}
