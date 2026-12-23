import React from "react";

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#064E3B]/10 bg-white shadow-sm shadow-[#064E3B]/5 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`p-5 pb-3 sm:p-6 sm:pb-3 ${className}`}>{children}</div>;
}

export function CardTitle({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h3
      className={`text-base font-semibold tracking-tight text-[#064E3B] ${className}`}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={`mt-1 text-xs text-[#065F46]/75 ${className}`}>{children}</p>
  );
}

export function CardContent({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`p-5 pt-0 sm:p-6 sm:pt-0 ${className}`}>{children}</div>;
}

export function Badge({
  variant = "default",
  className = "",
  children,
}: {
  variant?: "default" | "secondary" | "outline" | "amber" | "blue";
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20",
    secondary: "bg-[#064E3B]/10 text-[#064E3B]",
    outline: "border border-[#064E3B]/15 bg-white text-[#065F46]",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
    blue: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
