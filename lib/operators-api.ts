import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { PaginationMeta } from "./pagination";

export type OperatorAccountStatus = "active" | "inactive";

export interface OperatorRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  serviceArea?: string;
  status: OperatorAccountStatus;
  assignedRequests: number;
  completedCollections: number;
  pendingCollections: number;
  joinedAt: string;
}

export interface OperatorOption {
  id: string;
  name: string;
  email: string;
  phone: string;
  serviceArea: string;
}

export interface OperatorAssignedRequest {
  id: string;
  status: string;
  categoryName: string;
  areaName: string;
  scheduledDate: string;
  createdAt: string;
}

export interface OperatorDetail extends OperatorRecord {
  requests: OperatorAssignedRequest[];
}

const API_BASE = getApiBaseUrl();

export class OperatorApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "OperatorApiError";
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
    throw new OperatorApiError(
      payload?.message ?? "Request failed. Please try again.",
      res.status
    );
  }

  return payload.data as T;
}

export async function fetchOperators(params?: {
  search?: string;
  status?: "all" | OperatorAccountStatus;
  serviceArea?: string;
  page?: number;
  sortBy?: "createdAt" | "name";
  sortOrder?: "asc" | "desc";
}): Promise<{
  operators: OperatorRecord[];
  pagination: PaginationMeta;
  serviceAreas: string[];
}> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) {
    query.set("search", params.search.trim());
  }
  if (params?.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params?.serviceArea && params.serviceArea !== "all") {
    query.set("serviceArea", params.serviceArea);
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
  const url = `${API_BASE}/admin/operators${qs ? `?${qs}` : ""}`;

  const res = await authorizedFetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<{
    operators: OperatorRecord[];
    pagination: PaginationMeta;
    serviceAreas: string[];
  }>(res);
}

export async function fetchActiveOperatorOptions(): Promise<OperatorOption[]> {
  const res = await authorizedFetch(`${API_BASE}/admin/operators/options`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ operators: OperatorOption[] }>(res);
  return data.operators;
}

export async function fetchOperatorById(id: string): Promise<OperatorDetail> {
  const res = await authorizedFetch(`${API_BASE}/admin/operators/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ operator: OperatorDetail }>(res);
  return data.operator;
}

export async function createOperator(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<OperatorRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/operators`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ operator: OperatorRecord }>(res);
  return data.operator;
}

export async function updateOperator(
  id: string,
  input: { name: string; phone: string; email: string }
): Promise<OperatorRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/operators/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ operator: OperatorRecord }>(res);
  return data.operator;
}

export async function updateOperatorStatus(
  id: string,
  status: OperatorAccountStatus
): Promise<OperatorRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/operators/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  const data = await parseResponse<{ operator: OperatorRecord }>(res);
  return data.operator;
}

export async function deleteOperator(
  id: string
): Promise<{ deletedId: string }> {
  const res = await authorizedFetch(`${API_BASE}/admin/operators/${id}`, {
    method: "DELETE",
  });

  return parseResponse<{ deletedId: string }>(res);
}
