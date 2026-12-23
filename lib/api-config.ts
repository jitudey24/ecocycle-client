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
  // Always route browser API calls through same-origin `/api/v1` so Next.js
  // rewrites forward first-party session cookies without cross-site cookie blocking.
  if (typeof window !== "undefined") {
    return "/api/v1";
  }

  return `${getBackendOrigin()}/api/v1`;
}
