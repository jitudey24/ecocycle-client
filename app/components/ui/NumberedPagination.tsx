"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/lib/pagination";

type PageToken = number | "ellipsis-left" | "ellipsis-right";

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    tokens.push("ellipsis-left");
  }

  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }

  if (right < totalPages - 1) {
    tokens.push("ellipsis-right");
  }

  tokens.push(totalPages);
  return tokens;
}

interface NumberedPaginationProps {
  pagination: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  isLoading?: boolean;
  itemLabel?: string;
}

export function NumberedPagination({
  pagination,
  onPageChange,
  isLoading = false,
  itemLabel = "records",
}: NumberedPaginationProps) {
  const { page, limit, total, totalPages } = pagination;

  if (total <= 0) {
    return null;
  }

  const startRecord = (page - 1) * limit + 1;
  const endRecord = Math.min(page * limit, total);
  const tokens = buildPageTokens(page, totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#064E3B]/10 pt-4 sm:flex-row">
      <p className="text-xs font-medium text-[#065F46]/80">
        Showing{" "}
        <span className="font-semibold text-[#064E3B]">
          {startRecord}–{endRecord}
        </span>{" "}
        of <span className="font-semibold text-[#064E3B]">{total}</span>{" "}
        {itemLabel}{" "}
        <span className="text-[#065F46]/65">
          (Page {page} of {totalPages})
        </span>
      </p>

      <nav
        aria-label="Pagination navigation"
        className="flex flex-wrap items-center justify-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1 || isLoading}
          className="inline-flex items-center gap-1 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>

        {tokens.map((token) => {
          if (typeof token !== "number") {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="px-1.5 text-xs font-semibold text-[#065F46]/60 select-none"
              >
                ...
              </span>
            );
          }

          const isActive = token === page;
          return (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              disabled={isLoading || isActive}
              aria-current={isActive ? "page" : undefined}
              className={`min-w-8 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[#064E3B] text-white shadow-xs"
                  : "border border-[#064E3B]/15 bg-white text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-50"
              }`}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages || isLoading}
          className="inline-flex items-center gap-1 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </nav>
    </div>
  );
}
