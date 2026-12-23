import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { getBackendOrigin } from "./api-config";
import { clearAuthTokenCache } from "./authenticated-fetch";

/**
 * Better Auth lives on the backend (http://localhost:5000, see BACKEND_URL /
 * NEXT_PUBLIC_AUTH_URL). Pointing this client at `window.location.origin`
 * made every auth call hit this Next.js server, which has no auth routes and
 * answered `POST /api/auth/sign-in/social 404`.
 *
 * Cross-origin is fine: the backend allows CLIENT_URL as a trusted origin and
 * answers with `Access-Control-Allow-Credentials`, and Better Auth's session
 * cookie is host-only for `localhost`, so it is shared across ports.
 */
export const authClient = createAuthClient({
  baseURL: getBackendOrigin(),

  plugins: [jwtClient()],

  fetchOptions: {
    credentials: "include",
  },
});

export type GoogleAuthMode = "sign-in" | "sign-up";

/**
 * Starts the Better Auth `google` social flow. The call returns the provider
 * URL and better-auth's redirect plugin navigates the browser to it; Google
 * sends the user back to `GET /api/auth/callback/google` on the backend, which
 * sets the session cookie and then redirects to `callbackURL` on this origin.
 */
export async function signInWithGoogle(
  mode: GoogleAuthMode = "sign-in"
): Promise<string | null> {
  clearAuthTokenCache();
  const origin = window.location.origin;
  const callbackURL = `${origin}/dashboard`;
  const errorCallbackURL =
    mode === "sign-up"
      ? `${origin}/sign-up?error=google_auth_failed`
      : `${origin}/sign-in?error=google_auth_failed`;

  const { error } = await authClient.signIn.social({
    provider: "google",
    callbackURL,
    errorCallbackURL,
    // Brand-new Google accounts land on the customer dashboard too (the
    // backend always assigns the `customer` role to public sign-ups).
    newUserCallbackURL: callbackURL,
    // Better Auth signs up and signs in through the same endpoint; this only
    // marks the request as a registration attempt.
    ...(mode === "sign-up" ? { requestSignUp: true } : {}),
  });

  if (error) {
    return (
      error.message ||
      "Unable to sign in with Google right now. Please try again."
    );
  }

  return null;
}

export const { useSession, signIn, signUp, signOut } = authClient;
