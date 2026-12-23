"use client";

import React from "react";
import { GoogleIcon } from "./AuthIcons";

interface GoogleAuthButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Google OAuth action button wired to Better Auth social sign-in.
 */
export function GoogleAuthButton({
  label,
  onClick,
  disabled = false,
}: GoogleAuthButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#064E3B]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#064E3B] shadow-xs transition-all duration-150 hover:border-[#047857]/40 hover:bg-[#ECFDF5]/60 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <GoogleIcon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}
