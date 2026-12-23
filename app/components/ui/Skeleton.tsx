import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[#064E3B]/10 ${className}`}
    />
  );
}

export function DashboardCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-10 w-10 rounded-xl" />
          </div>
          <Skeleton className="mt-4 h-4 w-32" />
          <Skeleton className="mt-2 h-8 w-20" />
          <Skeleton className="mt-4 h-1.5 w-full rounded-full" />
          <Skeleton className="mt-4 h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 5,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#064E3B]/10 bg-white p-4">
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, rowIdx) => (
          <div
            key={rowIdx}
            className="grid gap-3 border-b border-[#064E3B]/10 pb-3 last:border-b-0 last:pb-0"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }, (_, colIdx) => (
              <Skeleton key={colIdx} className="h-5 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
