import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";

export type RecyclingCenterStatus = "active" | "inactive";

export interface RecyclingCenter {
  id: string;
  name: string;
  address: string;
  city: string;
  contactPerson?: string;
  phone?: string;
  description?: string;
  status: RecyclingCenterStatus;
  usageCount: number;
  isUsed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecyclingCentersPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const API_BASE = getApiBaseUrl();

export class RecyclingCenterApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "RecyclingCenterApiError";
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
    throw new RecyclingCenterApiError(
      payload?.message ?? "Request failed. Please try again.",
      res.status
    );
  }

  return payload.data as T;
}

export async function fetchActiveRecyclingCentersList(): Promise<
  RecyclingCenter[]
> {
  const res = await authorizedFetch(`${API_BASE}/recycling-centers`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ centers: RecyclingCenter[] }>(res);
  return data.centers;
}

export async function fetchAdminRecyclingCenters(params?: {
  search?: string;
  status?: "all" | RecyclingCenterStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}): Promise<{
  centers: RecyclingCenter[];
  pagination: RecyclingCentersPagination;
}> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) {
    query.set("search", params.search.trim());
  }
  if (params?.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params?.page) {
    query.set("page", String(params.page));
  }
  if (params?.limit) {
    query.set("limit", String(params.limit));
  }
  if (params?.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params?.sortOrder) {
    query.set("sortOrder", params.sortOrder);
  }

  const qs = query.toString();
  const url = `${API_BASE}/admin/recycling-centers${qs ? `?${qs}` : ""}`;

  const res = await authorizedFetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<{
    centers: RecyclingCenter[];
    pagination: RecyclingCentersPagination;
  }>(res);
}

export async function fetchAdminRecyclingCenterById(
  id: string
): Promise<RecyclingCenter> {
  const res = await authorizedFetch(`${API_BASE}/admin/recycling-centers/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ center: RecyclingCenter }>(res);
  return data.center;
}

export async function createAdminRecyclingCenter(input: {
  name: string;
  address: string;
  city: string;
  contactPerson?: string;
  phone?: string;
  description?: string;
  status: RecyclingCenterStatus;
}): Promise<RecyclingCenter> {
  const res = await authorizedFetch(`${API_BASE}/admin/recycling-centers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ center: RecyclingCenter }>(res);
  return data.center;
}

export async function updateAdminRecyclingCenter(
  id: string,
  input: {
    name?: string;
    address?: string;
    city?: string;
    contactPerson?: string;
    phone?: string;
    description?: string;
    status?: RecyclingCenterStatus;
  }
): Promise<RecyclingCenter> {
  const res = await authorizedFetch(`${API_BASE}/admin/recycling-centers/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ center: RecyclingCenter }>(res);
  return data.center;
}

export async function updateAdminRecyclingCenterStatus(
  id: string,
  status: RecyclingCenterStatus
): Promise<RecyclingCenter> {
  const res = await authorizedFetch(`${API_BASE}/admin/recycling-centers/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  const data = await parseResponse<{ center: RecyclingCenter }>(res);
  return data.center;
}

export async function deleteAdminRecyclingCenter(
  id: string
): Promise<{ deletedId: string }> {
  const res = await authorizedFetch(`${API_BASE}/admin/recycling-centers/${id}`, {
    method: "DELETE",
  });

  return parseResponse<{ deletedId: string }>(res);
}
