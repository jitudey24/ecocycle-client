import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { PaginationMeta } from "./pagination";

export type AreaStatus = "active" | "inactive";

export interface ServiceArea {
  id: string;
  name: string;
  code?: string;
  city: string;
  description: string;
  status: AreaStatus;
  usageCount: number;
  isUsed: boolean;
  createdAt: string;
  updatedAt: string;
}

const API_BASE = getApiBaseUrl();

export class AreaApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "AreaApiError";
    this.statusCode = statusCode;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: T;
  } | null;

  if (!res.ok || !payload?.success) {
    throw new AreaApiError(
      payload?.message ?? "Request failed. Please try again.",
      res.status
    );
  }

  return payload.data as T;
}

export async function fetchActiveAreas(): Promise<ServiceArea[]> {
  const res = await fetch(`${API_BASE}/areas`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ areas: ServiceArea[] }>(res);
  return data.areas;
}

export async function fetchAdminAreas(params?: {
  search?: string;
  status?: "all" | AreaStatus;
  page?: number;
  sortBy?: "createdAt" | "name" | "city";
  sortOrder?: "asc" | "desc";
}): Promise<{
  areas: ServiceArea[];
  pagination: PaginationMeta;
}> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) {
    query.set("search", params.search.trim());
  }
  if (params?.status && params.status !== "all") {
    query.set("status", params.status);
  }
  query.set("page", String(params?.page ?? 1));
  query.set("limit", "10");
  if (params?.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params?.sortOrder) {
    query.set("sortOrder", params.sortOrder);
  }

  const qs = query.toString();
  const url = `${API_BASE}/admin/areas${qs ? `?${qs}` : ""}`;

  const res = await authorizedFetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<{
    areas: ServiceArea[];
    pagination: PaginationMeta;
  }>(res);
}

export async function fetchAdminAreaById(id: string): Promise<ServiceArea> {
  const res = await authorizedFetch(`${API_BASE}/admin/areas/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ area: ServiceArea }>(res);
  return data.area;
}

export async function createAdminArea(input: {
  name: string;
  city: string;
  description: string;
  status: AreaStatus;
}): Promise<ServiceArea> {
  const res = await authorizedFetch(`${API_BASE}/admin/areas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ area: ServiceArea }>(res);
  return data.area;
}

export async function updateAdminArea(
  id: string,
  input: {
    name?: string;
    city?: string;
    description?: string;
    status?: AreaStatus;
  }
): Promise<ServiceArea> {
  const res = await authorizedFetch(`${API_BASE}/admin/areas/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ area: ServiceArea }>(res);
  return data.area;
}

export async function updateAdminAreaStatus(
  id: string,
  status: AreaStatus
): Promise<ServiceArea> {
  const res = await authorizedFetch(`${API_BASE}/admin/areas/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  const data = await parseResponse<{ area: ServiceArea }>(res);
  return data.area;
}

export async function deleteAdminArea(
  id: string
): Promise<{ deletedId: string }> {
  const res = await authorizedFetch(`${API_BASE}/admin/areas/${id}`, {
    method: "DELETE",
  });

  return parseResponse<{ deletedId: string }>(res);
}
