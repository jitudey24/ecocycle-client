"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Sparkles, X } from "lucide-react";

import { WasteAssistantChat } from "@/app/components/ai/WasteAssistantChat";
import { authClient } from "@/lib/auth-client";
import { getRole, type UserRole } from "@/lib/roles";

const ROLE_ASSISTANT_ROUTE: Record<UserRole, string> = {
  customer: "/dashboard/assistant",
  operator: "/operator/assistant",
  admin: "/admin/assistant",
};

export default function HomeAiAssistantButton() {
  const { data: session } = authClient.useSession();
  const [isOpen, setIsOpen] = useState(false);

  const user = session?.user ?? null;
  const role: UserRole | null = user ? getRole(user) : null;

  return (
    <div className="fixed right-4 bottom-4 z-[60] flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {isOpen && (
        <div className="w-[calc(100vw-2rem)] sm:w-[410px]">
          {user && role ? (
            <div className="space-y-2">
              <WasteAssistantChat
                role={role}
                compact
                onClose={() => setIsOpen(false)}
              />
              <div className="flex justify-end">
                <Link
                  href={ROLE_ASSISTANT_ROUTE[role]}
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#064E3B] shadow-md ring-1 ring-[#064E3B]/15 hover:bg-[#ECFDF5]"
                >
                  <span>Open full view</span>
                  <ArrowRight className="h-3 w-3 text-[#047857]" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#064E3B]/15 bg-white p-5 shadow-2xl shadow-[#064E3B]/20">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#064E3B] text-[#B8E368]">
                    <Bot className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#064E3B]">
                      EcoCycle AI Assistant
                    </h3>
                    <p className="text-[11px] text-[#065F46]/80">
                      Customer, Operator &amp; Admin Guide
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close AI assistant prompt"
                  className="rounded-lg p-1 text-[#065F46] hover:bg-[#ECFDF5]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#065F46]/85">
                Sign in with your Customer, Operator, or Admin account to ask
                questions about waste categories, sorting, recycling, and
                EcoCycle workflows.
              </p>

              <Link
                href="/sign-in"
                onClick={() => setIsOpen(false)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
              >
                <span>Sign In to Chat</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#B8E368]" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Small Floating Bottom-Right AI Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close AI Waste Assistant" : "Open AI Waste Assistant"}
        className="group inline-flex items-center gap-2 rounded-full bg-[#064E3B] px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#064E3B]/25 ring-1 ring-[#B8E368]/40 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#065F46]"
      >
        {isOpen ? (
          <X className="h-4 w-4 text-[#B8E368]" />
        ) : (
          <Sparkles className="h-4 w-4 text-[#B8E368] transition-transform group-hover:scale-110" />
        )}
        <span>AI</span>
      </button>
    </div>
  );
}
