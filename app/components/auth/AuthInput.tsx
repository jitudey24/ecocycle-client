"use client";

import React, { useState } from "react";
import { EyeIcon, EyeOffIcon } from "./AuthIcons";

interface AuthInputProps {
  id: string;
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "password";
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

/**
 * Reusable ShadCN-style input field with optional password visibility toggle
 * and accessible error feedback.
 */
export function AuthInput({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  icon,
  disabled = false,
}: AuthInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#064E3B]"
      >
        {label}
      </label>

      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#065F46]/60">
            {icon}
          </span>
        )}

        <input
          id={id}
          name={name}
          type={resolvedType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full rounded-xl border bg-white py-2.5 text-sm text-[#064E3B] placeholder-[#065F46]/40 shadow-xs transition-all duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            icon ? "pl-10" : "pl-3.5"
          } ${isPassword ? "pr-11" : "pr-3.5"} ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-200"
              : "border-[#064E3B]/15 focus:border-[#047857] focus:ring-[#047857]/20"
          }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? `Hide ${label}` : `Show ${label}`}
            className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#065F46]/65 transition-colors hover:text-[#064E3B]"
          >
            {showPassword ? (
              <EyeOffIcon className="h-4 w-4" />
            ) : (
              <EyeIcon className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
