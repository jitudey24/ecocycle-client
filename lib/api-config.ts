function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function getBackendOrigin(): string {
  const directOrigin =
    process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_AUTH_URL;
  if (directOrigin?.trim()) {
    return stripTrailingSlash(directOrigin.trim());
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (apiUrl) {
    return stripTrailingSlash(apiUrl.replace(/\/api\/v1\/?$/i, ""));
  }

  return "http://localhost:5000";
}

export function getApiBaseUrl(): string {
  // Call the backend directly (cross-origin, `credentials: "include"`) so the
  // Better Auth session cookie — which is host-only for the backend origin —
  // travels with every authenticated request. The cookie is never scoped to
  // this app's origin (Better Auth's Set-Cookie and Google's OAuth callback
  // both land on the backend host), so routing through a same-origin `/api/v1`
  // rewrite strips it and every authenticated call answers 401. The backend
  // allows this origin with `Access-Control-Allow-Credentials` (CLIENT_URL),
  // which is the same mechanism `lib/auth-client.ts` already relies on.
  return `${getBackendOrigin()}/api/v1`;
}
