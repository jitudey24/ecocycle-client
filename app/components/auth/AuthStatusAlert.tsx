import React from "react";
import { AlertCircleIcon, CheckCircleIcon } from "./AuthIcons";

interface AuthStatusAlertProps {
  type: "error" | "success" | "info";
  message: string;
}

const stylesByType: Record<AuthStatusAlertProps["type"], string> = {
  error: "border-red-200 bg-red-50 text-red-700",
  success: "border-[#047857]/25 bg-[#ECFDF5] text-[#064E3B]",
  info: "border-[#065F46]/20 bg-[#ECFDF5]/70 text-[#065F46]",
};

/**
 * Accessible alert banner for form validation, API feedback, and UI notices.
 */
export function AuthStatusAlert({ type, message }: AuthStatusAlertProps) {
  const Icon = type === "error" ? AlertCircleIcon : CheckCircleIcon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${stylesByType[type]}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
