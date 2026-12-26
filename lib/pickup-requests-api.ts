import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";

export type PickupRequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "ASSIGNED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "RECYCLING"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";

export type RecyclingProcessingStatus = "PENDING" | "PROCESSED";

export interface RecyclingRecordItem {
  id?: string;
  requestId: string;
  requestNumber: string;
  categoryId: string;
  categoryName: string;
  categoryImage?: string;
  actualCollectedWeightKg: number;
  recycledWeightKg?: number;
  nonRecycledWeightKg?: number;
  recyclingCenterId?: string;
  recyclingCenterName?: string;
  notes?: string;
  status: RecyclingProcessingStatus;
  operatorId?: string;
  processedByName?: string;
  processedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PickupRequestItem {
  categoryId: string;
  categoryName: string;
  categoryImage: string;
  estimatedWeightKg: number;
  pricePerKg: number;
  estimatedFee: number;
  actualWeightKg?: number;
  actualFee?: number;
  description?: string;
  wasteImageUrl?: string;
}

export interface CollectionRecordSnapshot {
  collectionDate: string;
  collectedAt: string;
  collectedBy: {
    id: string;
    name: string;
    email: string;
  };
  totalActualWeightKg: number;
  totalActualFee: number;
  proofImageUrl?: string;
  notes?: string;
}

export interface FinalFeeBreakdownItem {
  categoryId: string;
  categoryName: string;
  categoryImage?: string;
  actualWeightKg: number;
  pricePerKg: number;
  subtotal: number;
}

export interface FinalFeeSnapshot {
  finalFee: number;
  currency: "USD";
  totalActualWeightKg: number;
  breakdown: FinalFeeBreakdownItem[];
  calculatedAt: string;
  confirmedAt: string;
  confirmedBy: {
    id: string;
    name: string;
    email: string;
  };
}

export interface CalculatedFinalFeeSummary {
  requestId: string;
  requestNumber: string;
  status: PickupRequestStatus;
  paymentStatus: PaymentStatus;
  currency: "USD";
  totalActualWeightKg: number;
  finalFee: number;
  breakdown: FinalFeeBreakdownItem[];
  calculatedAt: string;
  isConfirmed: boolean;
  confirmedAt?: string;
  confirmedBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AssignedOperatorSnapshot {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
}

export interface AdminActionSnapshot {
  id: string;
  name: string;
  email: string;
  at: string;
}

export interface PickupRequestTimelineEntry {
  action: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  note?: string;
  timestamp: string;
}

export interface PickupRequestRecord {
  id: string;
  requestNumber: string;
  customerId: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  items: PickupRequestItem[];
  totalEstimatedWeightKg: number;
  totalEstimatedFee: number;
  areaSnapshot: {
    areaId: string;
    areaName: string;
    city: string;
    description: string;
  };
  pickupAddress: string;
  preferredDate: string;
  timeSlot: string;
  instructions?: string;
  status: PickupRequestStatus;
  paymentStatus: PaymentStatus;
  operatorId?: string;
  assignedOperator?: AssignedOperatorSnapshot;
  approvedBy?: AdminActionSnapshot;
  rejectedBy?: AdminActionSnapshot;
  rejectionReason?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  confirmedDate?: string;
  confirmedTimeSlot?: string;
  scheduledAt?: string;
  scheduledBy?: {
    id: string;
    name: string;
    email: string;
  };
  actualWeightKg?: number;
  collection?: CollectionRecordSnapshot;
  finalFee?: number;
  feeCurrency?: "USD";
  finalFeeCalculatedAt?: string;
  finalFeeDetails?: FinalFeeSnapshot;
  paidAt?: string;
  completedAt?: string;
  completedBy?: {
    id: string;
    name: string;
    email: string;
  };
  recyclingRecords?: RecyclingRecordItem[];
  timeline?: PickupRequestTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminRequestsPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreatePickupRequestPayload {
  items: Array<{
    categoryId: string;
    estimatedWeightKg: number;
    description?: string;
    wasteImageUrl?: string;
  }>;
  areaId: string;
  pickupAddress: string;
  preferredDate: string;
  timeSlot: string;
  instructions?: string;
}

export const PICKUP_TIME_SLOTS = [
  "08:00 AM - 11:00 AM",
  "11:00 AM - 02:00 PM",
  "02:00 PM - 05:00 PM",
  "05:00 PM - 08:00 PM",
] as const;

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

export async function uploadWasteItemImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await authorizedFetch(`${API_BASE}/uploads/image`, {
    method: "POST",
    body: formData,
  });

  const data = await parseResponse<{ imageUrl: string }>(res);
  return data.imageUrl;
}

export async function createPickupRequest(
  input: CreatePickupRequestPayload
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/pickup-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

/**
 * Customer list endpoint.
 *
 * Unlike the admin/operator list endpoints, `GET /api/v1/pickup-requests/my`
 * responds with `{ requests }` only — the service takes just the customer id,
 * so there is no `pagination` object in the payload and the query params below
 * are not applied server-side. The full list (newest first) is returned and
 * CustomerRequestsPage derives search/filter/sort/pagination from it.
 */
export async function fetchMyPickupRequests(params?: {
  search?: string;
  status?: string;
  page?: number;
  sortBy?: "createdAt" | "preferredDate" | "status";
  sortOrder?: "asc" | "desc";
}): Promise<{
  requests: PickupRequestRecord[];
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
  const res = await authorizedFetch(
    `${API_BASE}/pickup-requests/my${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return parseResponse<{
    requests: PickupRequestRecord[];
  }>(res);
}

export async function fetchMyPickupRequestById(
  id: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/pickup-requests/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function cancelMyPickupRequest(
  id: string,
  reason?: string
): Promise<PickupRequestRecord> {
  const trimmedReason = reason?.trim();
  const res = await authorizedFetch(`${API_BASE}/pickup-requests/${id}/cancel`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(trimmedReason ? { reason: trimmedReason } : {}),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function fetchAdminPickupRequests(params?: {
  search?: string;
  status?: string;
  paymentStatus?: string;
  operatorId?: string;
  areaId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}): Promise<{
  requests: PickupRequestRecord[];
  pagination: AdminRequestsPagination;
}> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) {
    query.set("search", params.search.trim());
  }
  if (params?.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params?.paymentStatus && params.paymentStatus !== "all") {
    query.set("paymentStatus", params.paymentStatus);
  }
  if (params?.operatorId && params.operatorId !== "all") {
    query.set("operatorId", params.operatorId);
  }
  if (params?.areaId && params.areaId !== "all") {
    query.set("areaId", params.areaId);
  }
  if (params?.startDate) {
    query.set("startDate", params.startDate);
  }
  if (params?.endDate) {
    query.set("endDate", params.endDate);
  }
  if (params?.page) {
    query.set("page", String(params.page));
  }
  query.set("limit", "10");
  if (params?.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params?.sortOrder) {
    query.set("sortOrder", params.sortOrder);
  }

  const qs = query.toString();
  const url = `${API_BASE}/admin/requests${qs ? `?${qs}` : ""}`;

  const res = await authorizedFetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<{
    requests: PickupRequestRecord[];
    pagination: AdminRequestsPagination;
  }>(res);
}

export async function fetchAdminPickupRequestById(
  id: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/requests/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function approveAdminPickupRequest(
  id: string,
  operatorId: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/requests/${id}/approve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operatorId }),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function rejectAdminPickupRequest(
  id: string,
  reason: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/requests/${id}/reject`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function reassignAdminPickupRequest(
  id: string,
  operatorId: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/admin/requests/${id}/reassign`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operatorId }),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function deleteAdminPickupRequest(
  id: string
): Promise<{ deletedId: string }> {
  const res = await authorizedFetch(`${API_BASE}/admin/requests/${id}`, {
    method: "DELETE",
  });

  return parseResponse<{ deletedId: string }>(res);
}

export async function fetchOperatorPickupRequests(params?: {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}): Promise<{
  requests: PickupRequestRecord[];
  pagination: AdminRequestsPagination;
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
  if (params?.page) {
    query.set("page", String(params.page));
  }
  query.set("limit", "10");
  if (params?.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params?.sortOrder) {
    query.set("sortOrder", params.sortOrder);
  }

  const qs = query.toString();
  const url = `${API_BASE}/operator/requests${qs ? `?${qs}` : ""}`;

  const res = await authorizedFetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<{
    requests: PickupRequestRecord[];
    pagination: AdminRequestsPagination;
  }>(res);
}

export async function fetchOperatorPickupRequestById(
  id: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/operator/requests/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function scheduleOperatorPickupRequest(
  id: string,
  input: { confirmedDate: string; confirmedTimeSlot: string }
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(`${API_BASE}/operator/requests/${id}/schedule`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function recordOperatorWasteCollection(
  id: string,
  input: {
    items: Array<{ categoryId: string; actualWeightKg: number }>;
    collectionDate: string;
    notes?: string;
    proofImageUrl?: string;
    imageFile?: File | null;
  }
): Promise<PickupRequestRecord> {
  if (input.imageFile) {
    const formData = new FormData();
    formData.append("items", JSON.stringify(input.items));
    formData.append("collectionDate", input.collectionDate);
    if (input.notes?.trim()) {
      formData.append("notes", input.notes.trim());
    }
    formData.append("image", input.imageFile);

    const res = await authorizedFetch(`${API_BASE}/operator/requests/${id}/collect`, {
      method: "POST",
      body: formData,
    });

    const data = await parseResponse<{ request: PickupRequestRecord }>(res);
    return data.request;
  }

  const res = await authorizedFetch(`${API_BASE}/operator/requests/${id}/collect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: input.items,
      collectionDate: input.collectionDate,
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
      ...(input.proofImageUrl ? { proofImageUrl: input.proofImageUrl } : {}),
    }),
  });

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

export async function fetchOperatorFinalFee(
  id: string
): Promise<CalculatedFinalFeeSummary> {
  const res = await authorizedFetch(`${API_BASE}/operator/requests/${id}/final-fee`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{
    finalFeeSummary: CalculatedFinalFeeSummary;
  }>(res);
  return data.finalFeeSummary;
}

export async function confirmOperatorFinalFee(
  id: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(
    `${API_BASE}/operator/requests/${id}/confirm-final-fee`,
    {
      method: "POST",
    }
  );

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

/**
 * Operator "Mark as Completed" action.
 *
 * `PATCH /api/v1/operator/requests/:id/complete` (mounted behind
 * `requireAuth` + `requireRole('operator')`, see
 * EcoCycle_Server/src/modules/pickup-requests/pickup-request.route.ts)
 * answers `{ success, message, data: { request } }`.
 *
 * The backend owns every rule: only the assigned operator may call it
 * (403), payment must be Stripe-verified (`paymentStatus` PAID) while the
 * request status is still PAID, and every waste category must already be
 * processed. The atomic PAID -> COMPLETED transition stamps `completedAt`
 * and `completedBy` (the operator's own identity — never sent by the
 * client).
 */
export async function completeOperatorPickupRequest(
  id: string
): Promise<PickupRequestRecord> {
  const res = await authorizedFetch(
    `${API_BASE}/operator/requests/${id}/complete`,
    {
      method: "PATCH",
    }
  );

  const data = await parseResponse<{ request: PickupRequestRecord }>(res);
  return data.request;
}

/**
 * Client-side mirror of the backend eligibility rules, used only to decide
 * whether the "Mark as Completed" button is rendered. The backend still
 * performs (and remains authoritative for) the authorization and state
 * checks.
 */
export function canCompletePickupRequest(
  request: PickupRequestRecord
): boolean {
  return request.paymentStatus === "PAID" && request.status === "PAID";
}
