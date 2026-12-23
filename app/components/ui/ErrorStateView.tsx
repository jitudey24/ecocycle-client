"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Home,
  Lock,
  RefreshCw,
  SearchX,
  ShieldAlert,
} from "lucide-react";

type ErrorCode = "404" | "500" | "401" | "403";

interface ErrorStateViewProps {
  code: ErrorCode;
  title: string;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
  onRetry?: () => void;
}

const ICON_MAP: Record<ErrorCode, React.ComponentType<{ className?: string }>> =
  {
    "404": SearchX,
    "500": AlertTriangle,
    "401": Lock,
    "403": ShieldAlert,
  };

export function ErrorStateView({
  code,
  title,
  description,
  primaryHref = "/",
  primaryLabel = "Back to Home",
  onRetry,
}: ErrorStateViewProps) {
  const Icon = ICON_MAP[code];

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#ECFDF5] px-4 py-12 text-[#064E3B]">
      <div className="w-full max-w-md rounded-3xl border border-[#064E3B]/10 bg-white p-8 text-center shadow-xl shadow-[#064E3B]/10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20">
          <Icon className="h-7 w-7" />
        </div>

        <span className="mt-5 inline-flex items-center rounded-full bg-[#064E3B]/5 px-3 py-1 text-xs font-bold tracking-wider text-[#047857] uppercase">
          Error {code}
        </span>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#064E3B]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#065F46]/80">
          {description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Try Again</span>
            </button>
          )}

          <Link
            href={primaryHref}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
              onRetry
                ? "border border-[#064E3B]/15 bg-white text-[#064E3B] hover:bg-[#ECFDF5]"
                : "bg-[#064E3B] text-white hover:bg-[#065F46]"
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            <span>{primaryLabel}</span>
          </Link>

          {primaryHref !== "/" && (
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
