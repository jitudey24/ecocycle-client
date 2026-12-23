"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { AuthInput } from "./AuthInput";
import { AuthStatusAlert } from "./AuthStatusAlert";
import { GoogleAuthButton } from "./GoogleAuthButton";
import {
  LoaderIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from "./AuthIcons";

interface SignUpFormValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface SignUpFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHAR_REGEX = /^[+\d\s()-]+$/;

function OAuthErrorBanner() {
  const searchParams = useSearchParams();
  const authError = searchParams.get("error");

  if (!authError) {
    return null;
  }

  return (
    <AuthStatusAlert
      type="error"
      message="Google sign-up could not be completed. Please try again."
    />
  );
}

export function SignUpForm() {
  const router = useRouter();
  const [values, setValues] = useState<SignUpFormValues>({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<SignUpFormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "error" | "success" | "info";
    message: string;
  } | null>(null);

  const updateField = (field: keyof SignUpFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (status) {
      setStatus(null);
    }
  };

  const validate = (): boolean => {
    const nextErrors: SignUpFormErrors = {};
    const trimmedName = values.fullName.trim();
    const trimmedEmail = values.email.trim();
    const trimmedPhone = values.phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, "");

    if (!trimmedName) {
      nextErrors.fullName = "Full name is required.";
    } else if (trimmedName.length < 2 || trimmedName.length > 80) {
      nextErrors.fullName = "Full name must be between 2 and 80 characters.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!trimmedPhone) {
      nextErrors.phone = "Phone number is required.";
    } else if (!PHONE_CHAR_REGEX.test(trimmedPhone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      nextErrors.phone = "Please enter a valid phone number (7–15 digits).";
    }

    if (!values.password) {
      nextErrors.password = "Password is required.";
    } else if (values.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    if (!values.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    if (!validate()) {
      setStatus({
        type: "error",
        message: "Please fix the highlighted fields before creating your account.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        phone: values.phone.trim(),
      };

      // Public sign-up never sends a role; the server always assigns "customer".
      const { error } = await authClient.signUp.email(payload);

      if (error) {
        const isDuplicateEmail =
          error.code === "USER_ALREADY_EXISTS" ||
          /already exists/i.test(error.message ?? "");

        if (isDuplicateEmail) {
          setErrors((prev) => ({
            ...prev,
            email: "This email is already registered.",
          }));
          setStatus({
            type: "error",
            message: "An account with this email already exists.",
          });
        } else {
          setStatus({
            type: "error",
            message:
              error.message || "Unable to create your account right now.",
          });
        }
        return;
      }

      setStatus({
        type: "success",
        message: "Account created! Redirecting to your dashboard...",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setStatus({
        type: "error",
        message: "Unable to create your account right now. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setStatus(null);
    setIsLoading(true);
    try {
      const errorMessage = await signInWithGoogle("sign-up");
      if (errorMessage) {
        setStatus({
          type: "error",
          message: errorMessage,
        });
        setIsLoading(false);
      }
    } catch {
      setStatus({
        type: "error",
        message: "Unable to start Google sign-up right now. Please try again.",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {status ? (
        <AuthStatusAlert type={status.type} message={status.message} />
      ) : (
        <Suspense fallback={null}>
          <OAuthErrorBanner />
        </Suspense>
      )}

      <GoogleAuthButton
        label="Sign up with Google"
        onClick={handleGoogleClick}
        disabled={isLoading}
      />

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-[#064E3B]/10" />
        <span className="mx-3 shrink text-xs font-medium tracking-wider text-[#065F46]/60 uppercase">
          or register with email
        </span>
        <div className="grow border-t border-[#064E3B]/10" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthInput
          id="signup-fullname"
          name="fullName"
          type="text"
          label="Full Name"
          placeholder="Sadia Rahman"
          autoComplete="name"
          value={values.fullName}
          onChange={(val) => updateField("fullName", val)}
          error={errors.fullName}
          disabled={isLoading}
          icon={<UserIcon className="h-4 w-4" />}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AuthInput
            id="signup-email"
            name="email"
            type="email"
            label="Email Address"
            placeholder="you@example.com"
            autoComplete="email"
            value={values.email}
            onChange={(val) => updateField("email", val)}
            error={errors.email}
            disabled={isLoading}
            icon={<MailIcon className="h-4 w-4" />}
          />

          <AuthInput
            id="signup-phone"
            name="phone"
            type="tel"
            label="Phone Number"
            placeholder="+880 1712 345678"
            autoComplete="tel"
            value={values.phone}
            onChange={(val) => updateField("phone", val)}
            error={errors.phone}
            disabled={isLoading}
            icon={<PhoneIcon className="h-4 w-4" />}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AuthInput
            id="signup-password"
            name="password"
            type="password"
            label="Password"
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            value={values.password}
            onChange={(val) => updateField("password", val)}
            error={errors.password}
            disabled={isLoading}
            icon={<LockIcon className="h-4 w-4" />}
          />

          <AuthInput
            id="signup-confirm-password"
            name="confirmPassword"
            type="password"
            label="Confirm Password"
            placeholder="Re-enter password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={(val) => updateField("confirmPassword", val)}
            error={errors.confirmPassword}
            disabled={isLoading}
            icon={<LockIcon className="h-4 w-4" />}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-[#064E3B]/20 transition-all duration-150 hover:bg-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isLoading ? (
            <>
              <LoaderIcon className="h-4 w-4" />
              <span>Creating account...</span>
            </>
          ) : (
            <span>Create Customer Account</span>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-[#065F46]/80">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-semibold text-[#047857] underline-offset-4 transition-colors hover:text-[#064E3B] hover:underline"
        >
          Sign In
        </Link>
      </p>
    </div>
  );
}
