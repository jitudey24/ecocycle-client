/**
 * Cookie-based fetch wrapper for `/api/v1` calls.
 *
 * The backend authenticates API requests with the Better Auth session cookie:
 * `requireAuth` (EcoCycle_Server/src/middlewares/auth.middleware.ts) resolves
 * the session from request headers via `getAuth().api.getSession()`, and the
 * server does not expose Better Auth's `/api/auth/token` endpoint (404), so a
 * Bearer-token layer could only ever answer with a synthetic 401.
 *
 * Browser calls therefore rely on `credentials: "include"` against the backend
 * origin directly (see `getApiBaseUrl()`): the session cookie is host-only for
 * the backend, so a same-origin `/api/v1` rewrite could never attach it and
 * authenticated calls would answer 401.
 */

/**
 * Invalidates any cached credentials. The session cookie is owned by the
 * browser, so there is nothing to evict here — sign-in/sign-out call sites
 * keep this hook so auth state changes stay in one place.
 */
export function clearAuthTokenCache(): void {
  // Intentionally empty: session state lives in the httpOnly cookie.
}

export async function authorizedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  return fetch(input, {
    ...init,
    credentials: init.credentials ?? "include",
  });
}
