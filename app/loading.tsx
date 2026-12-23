import React from "react";
import { Leaf } from "lucide-react";
import { Skeleton } from "@/app/components/ui/Skeleton";

export default function AppLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECFDF5] px-4 text-[#064E3B]">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-[#064E3B]/10 bg-white p-8 text-center shadow-lg shadow-[#064E3B]/5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#064E3B] text-[#B8E368] shadow-sm">
          <Leaf className="h-6 w-6 animate-pulse" />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-bold tracking-tight text-[#064E3B]">
            Loading EcoCycle...
          </p>
          <p className="text-xs text-[#065F46]/75">
            Preparing your smart waste management workspace.
          </p>
        </div>
        <div className="space-y-2.5 pt-1">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6 mx-auto" />
          <Skeleton className="h-3 w-2/3 mx-auto" />
        </div>
      </div>
    </div>
  );
}
