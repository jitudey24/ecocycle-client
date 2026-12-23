import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { PaginationMeta } from "./pagination";
import type {
  PickupRequestRecord,
  RecyclingRecordItem,
} from "./pickup-requests-api";

export interface ActiveRecyclingCenter {
  id: string;
  name: string;
  city?: string;
  address?: string;
  status: "active" | "inactive";
}

export interface OperatorRecyclingSummary {
  totalCategories: number;
  processedCategories: number;
  pendingCategories: number;
  allProcessed: boolean;
}

export interface OperatorRecyclingDetail {
  request: PickupRequestRecord;
  recyclingRecords: RecyclingRecordItem[];
  summary: OperatorRecyclingSummary;
}

const API_BASE = getApiBaseUrl();

async function parseResponse<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: T;
  } | null;

  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message ?? "Request failed. Please try again.");
  }

  return payload.data as T;
}

export async function fetchOperatorRecyclingRequests(params?: {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  sortBy?: "collectionDate" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}): Promise<{
  requests: OperatorRecyclingDetail[];
  pagination: PaginationMeta;
}> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) {
    query.set("search", params.search.trim());
  }
  if (params?.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params?.startDate) {
    query.set("startDate", params.startDate);
  }
  if (params?.endDate) {
    query.set("endDate", params.endDate);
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
  const res = await authorizedFetch(
    `${API_BASE}/operator/recycling${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return parseResponse<{
    requests: OperatorRecyclingDetail[];
    pagination: PaginationMeta;
  }>(res);
}

export async function fetchOperatorRecyclingDetail(
  requestId: string
): Promise<OperatorRecyclingDetail> {
  const res = await authorizedFetch(`${API_BASE}/operator/recycling/${requestId}`, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<OperatorRecyclingDetail>(res);
}

export async function fetchActiveRecyclingCenters(): Promise<
  ActiveRecyclingCenter[]
> {
  const res = await authorizedFetch(`${API_BASE}/operator/recycling/centers`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ centers: ActiveRecyclingCenter[] }>(res);
  return data.centers;
}

export async function processCategoryRecycling(
  requestId: string,
  categoryId: string,
  payload: {
    recycledWeightKg: number;
    nonRecycledWeightKg?: number;
    recyclingCenterId?: string;
    notes?: string;
  }
): Promise<OperatorRecyclingDetail> {
  const res = await authorizedFetch(
    `${API_BASE}/operator/recycling/${requestId}/categories/${categoryId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  return parseResponse<OperatorRecyclingDetail>(res);
}

export async function completeOperatorRecyclingRequest(
  requestId: string
): Promise<OperatorRecyclingDetail> {
  const res = await authorizedFetch(
    `${API_BASE}/operator/recycling/${requestId}/complete`,
    {
      method: "PATCH",
    }
  );

  return parseResponse<OperatorRecyclingDetail>(res);
}

export async function fetchAdminRecyclingRecords(): Promise<
  OperatorRecyclingDetail[]
> {
  const res = await authorizedFetch(`${API_BASE}/admin/recycling`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ records: OperatorRecyclingDetail[] }>(res);
  return data.records;
}
