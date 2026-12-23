import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { PaginationMeta } from "./pagination";

export type CategoryStatus = "active" | "inactive";

export interface WasteCategory {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  pricePerKg: number;
  status: CategoryStatus;
  examples?: string[];
  usageCount: number;
  isUsed: boolean;
  createdAt: string;
  updatedAt: string;
}

const API_BASE = getApiBaseUrl();

export function resolveCategoryImageUrl(imageUrl: string): string {
  return imageUrl || "";
}

export async function uploadCategoryImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await authorizedFetch(`${API_BASE}/admin/uploads/image`, {
    method: "POST",
    body: formData,
  });

  const data = await parseResponse<{ imageUrl: string }>(res);
  return data.imageUrl;
}

export class ApiRequestError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ApiRequestError";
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
    throw new ApiRequestError(
      payload?.message ?? "Request failed. Please try again.",
      res.status
    );
  }

  return payload.data as T;
}

export async function fetchActiveCategories(): Promise<WasteCategory[]> {
  const res = await fetch(`${API_BASE}/categories`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ categories: WasteCategory[] }>(res);
  return data.categories;
}

export async function fetchAdminCategories(params?: {
  search?: string;
  status?: "all" | CategoryStatus;
  page?: number;
  sortBy?: "createdAt" | "name" | "pricePerKg";
  sortOrder?: "asc" | "desc";
}): Promise<{
  categories: WasteCategory[];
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
  const url = `${API_BASE}/admin/categories${qs ? `?${qs}` : ""}`;

  const res = await authorizedFetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<{
    categories: WasteCategory[];
    pagination: PaginationMeta;
  }>(res);
}

export async function fetchAdminCategoryById(
  id: string
): Promise<WasteCategory> {
  const res = await authorizedFetch(`${API_BASE}/admin/categories/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ category: WasteCategory }>(res);
  return data.category;
}

export async function createAdminCategory(formData: FormData): Promise<WasteCategory> {
  const res = await authorizedFetch(`${API_BASE}/admin/categories`, {
    method: "POST",
    body: formData,
  });

  const data = await parseResponse<{ category: WasteCategory }>(res);
  return data.category;
}

export async function updateAdminCategory(
  id: string,
  formData: FormData
): Promise<WasteCategory> {
  const res = await authorizedFetch(`${API_BASE}/admin/categories/${id}`, {
    method: "PATCH",
    body: formData,
  });

  const data = await parseResponse<{ category: WasteCategory }>(res);
  return data.category;
}

export async function updateAdminCategoryPrice(
  id: string,
  pricePerKg: number
): Promise<WasteCategory> {
  const res = await authorizedFetch(`${API_BASE}/admin/categories/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pricePerKg }),
  });

  const data = await parseResponse<{ category: WasteCategory }>(res);
  return data.category;
}

export async function deactivateAdminCategory(id: string): Promise<WasteCategory> {
  const formData = new FormData();
  formData.append("status", "inactive");
  return updateAdminCategory(id, formData);
}

export async function deleteAdminCategory(
  id: string
): Promise<{ deletedId: string }> {
  const res = await authorizedFetch(`${API_BASE}/admin/categories/${id}`, {
    method: "DELETE",
  });

  return parseResponse<{ deletedId: string }>(res);
}
