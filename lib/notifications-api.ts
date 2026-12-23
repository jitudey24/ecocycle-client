import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { UserRole } from "./roles";

export type NotificationType =
  | "NEW_REQUEST"
  | "REQUEST_APPROVED"
  | "REQUEST_ASSIGNED"
  | "REQUEST_REJECTED"
  | "REQUEST_REASSIGNED"
  | "REQUEST_CANCELLED"
  | "PICKUP_SCHEDULED"
  | "WASTE_COLLECTED"
  | "PAYMENT_COMPLETED"
  | "RECYCLING_COMPLETED"
  | "REQUEST_SCHEDULED"
  | "REQUEST_COLLECTED"
  | "REQUEST_FINAL_FEE_CONFIRMED"
  | "REQUEST_COMPLETED"
  | "PAYMENT_SUCCEEDED";

export interface NotificationItem {
  id: string;
  userId: string;
  recipientRole: UserRole;
  type: NotificationType;
  title: string;
  message: string;
  relatedRequestId: string | null;
  requestNumber: string | null;
  eventKey: string;
  isRead: boolean;
  createdAt: string;
  readAt?: string;
}

export interface NotificationsPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NotificationsListResponse {
  notifications: NotificationItem[];
  unreadCount: number;
  pagination: NotificationsPagination;
}

const API_BASE = getApiBaseUrl();

async function parseResponse<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: T;
  } | null;

  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message ?? "Notification request failed.");
  }

  return payload.data as T;
}

export async function fetchNotifications(options?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<NotificationsListResponse> {
  const params = new URLSearchParams();
  params.set("page", String(options?.page ?? 1));
  params.set("limit", String(options?.limit ?? 10));
  if (options?.unreadOnly) {
    params.set("unreadOnly", "true");
  }

  const res = await authorizedFetch(`${API_BASE}/notifications?${params.toString()}`, {
    method: "GET",
  });

  return parseResponse<NotificationsListResponse>(res);
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const res = await authorizedFetch(`${API_BASE}/notifications/unread-count`, {
    method: "GET",
  });

  const data = await parseResponse<{ unreadCount: number }>(res);
  return data.unreadCount;
}

export async function markNotificationAsRead(
  notificationId: string
): Promise<NotificationItem> {
  const res = await authorizedFetch(`${API_BASE}/notifications/${notificationId}/read`, {
    method: "PATCH",
  });

  const data = await parseResponse<{ notification: NotificationItem }>(res);
  return data.notification;
}

export async function markAllNotificationsAsRead(): Promise<{
  modifiedCount: number;
  unreadCount: number;
}> {
  const res = await authorizedFetch(`${API_BASE}/notifications/read-all`, {
    method: "PATCH",
  });

  return parseResponse<{ modifiedCount: number; unreadCount: number }>(res);
}

export function getNotificationsPageHref(role: UserRole): string {
  if (role === "admin") return "/admin/notifications";
  if (role === "operator") return "/operator/notifications";
  return "/dashboard/notifications";
}

export function resolveNotificationHref(
  role: UserRole,
  notification: NotificationItem
): string | null {
  if (!notification.relatedRequestId) return null;
  if (role === "admin") return "/admin/requests";
  if (role === "operator") {
    return `/operator/requests/${notification.relatedRequestId}`;
  }
  return `/dashboard/requests/${notification.relatedRequestId}`;
}

export function formatNotificationDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

export function dispatchNotificationsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("ecocycle:notifications-updated"));
  }
}
