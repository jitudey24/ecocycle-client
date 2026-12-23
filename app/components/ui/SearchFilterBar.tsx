"use client";

import React from "react";
import { RotateCcw, Search, X } from "lucide-react";

interface SearchFilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  totalResults: number;
  resultLabel?: string;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  children?: React.ReactNode;
}

export function SearchFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  totalResults,
  resultLabel = "results",
  hasActiveFilters,
  onClearFilters,
  children,
}: SearchFilterBarProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/35 p-3.5 sm:p-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#065F46]/65" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full rounded-xl border border-[#064E3B]/15 bg-white py-2.5 pr-9 pl-10 text-sm text-[#064E3B] placeholder:text-[#065F46]/55 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search query"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#065F46]/60 hover:bg-[#ECFDF5] hover:text-[#064E3B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span className="inline-flex items-center rounded-xl border border-[#064E3B]/10 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B]">
            {totalResults} {resultLabel}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#064E3B] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {children && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          {children}
        </div>
      )}
    </div>
  );
}
