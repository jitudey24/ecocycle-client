"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { clearAuthTokenCache } from "@/lib/authenticated-fetch";
import { getRole, ROLE_DASHBOARD_MAP } from "@/lib/roles";
import { AuthInput } from "./AuthInput";
import { AuthStatusAlert } from "./AuthStatusAlert";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { LoaderIcon, LockIcon, MailIcon } from "./AuthIcons";

interface SignInFormValues {
  email: string;
  password: string;
}

interface SignInFormErrors {
  email?: string;
  password?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function OAuthErrorBanner() {
  const searchParams = useSearchParams();
  const authError = searchParams.get("error");

  if (!authError) {
    return null;
  }

  return (
    <AuthStatusAlert
      type="error"
      message={
        authError === "banned"
          ? "Your account has been deactivated. Please contact an administrator."
          : "Google sign-in could not be completed. Please try again."
      }
    />
  );
}

export function SignInForm() {
  const router = useRouter();
  const [values, setValues] = useState<SignInFormValues>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<SignInFormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "error" | "success" | "info";
    message: string;
  } | null>(null);

  const updateField = (field: keyof SignInFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (status) {
      setStatus(null);
    }
  };

  const validate = (): boolean => {
    const nextErrors: SignInFormErrors = {};
    const trimmedEmail = values.email.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!values.password) {
      nextErrors.password = "Password is required.";
    } else if (values.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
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
        message: "Please fix the highlighted fields before continuing.",
      });
      return;
    }

    setIsLoading(true);
    clearAuthTokenCache();
    try {
      const { error } = await authClient.signIn.email({
        email: values.email.trim(),
        password: values.password,
      });

      if (error) {
        setStatus({
          type: "error",
          message: error.message || "Invalid email or password.",
        });
        return;
      }

      // Read the freshly verified session so the redirect uses the server role.
      const { data: session } = await authClient.getSession();
      if (!session) {
        setStatus({
          type: "error",
          message: "Signed in, but the session could not be verified.",
        });
        return;
      }

      setStatus({
        type: "success",
        message: "Signed in! Redirecting to your dashboard...",
      });
      router.push(ROLE_DASHBOARD_MAP[getRole(session.user)]);
      router.refresh();
    } catch {
      setStatus({
        type: "error",
        message: "Unable to sign in right now. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setStatus(null);
    setIsLoading(true);
    try {
      const errorMessage = await signInWithGoogle();
      if (errorMessage) {
        setStatus({
          type: "error",
          message: errorMessage,
        });
      }
    } catch {
      setStatus({
        type: "error",
        message: "Unable to start Google sign-in right now. Please try again.",
      });
    } finally {
      // Success navigates to Google (the page unloads, so this reset is not
      // visible); on any failure or if the redirect never fires, the form
      // must not stay disabled/loading indefinitely.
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
        label="Continue with Google"
        onClick={handleGoogleClick}
        disabled={isLoading}
      />

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-[#064E3B]/10" />
        <span className="mx-3 shrink text-xs font-medium tracking-wider text-[#065F46]/60 uppercase">
          or sign in with email
        </span>
        <div className="grow border-t border-[#064E3B]/10" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthInput
          id="signin-email"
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
          id="signin-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={values.password}
          onChange={(val) => updateField("password", val)}
          error={errors.password}
          disabled={isLoading}
          icon={<LockIcon className="h-4 w-4" />}
        />

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-[#064E3B]/20 transition-all duration-150 hover:bg-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isLoading ? (
            <>
              <LoaderIcon className="h-4 w-4" />
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign In</span>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-[#065F46]/80">
        Don&apos;t have an account?{" "}
        <Link
          href="/sign-up"
          className="font-semibold text-[#047857] underline-offset-4 transition-colors hover:text-[#064E3B] hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
