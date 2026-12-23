import React from "react";

interface DashboardShellProps {
  title: string;
  role: string;
  description: string;
}

export function DashboardShell({
  title,
  role,
  description,
}: DashboardShellProps) {
  return (
    <main className="mx-auto min-h-[calc(100vh-4.5rem)] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-[#064E3B]/10 bg-white p-6 shadow-xl shadow-[#064E3B]/10 sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857] ring-1 ring-[#047857]/20 uppercase">
          {role} dashboard
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#064E3B] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#065F46]/80">
          {description}
        </p>
      </section>
    </main>
  );
}
