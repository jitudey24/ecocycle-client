"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  dispatchNotificationsUpdated,
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  resolveNotificationHref,
  type NotificationItem,
  type NotificationsPagination,
} from "@/lib/notifications-api";
import type { UserRole } from "@/lib/roles";

export function NotificationsPageContent({ role }: { role: UserRole }) {
  const router = useRouter();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<NotificationsPagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPage = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchNotifications({
        page,
        limit: 10,
        unreadOnly,
      });
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setPagination(data.pagination);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load your notifications."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    let isCancelled = false;

    fetchNotifications({
      page,
      limit: 10,
      unreadOnly,
    })
      .then((data) => {
        if (!isCancelled) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
          setPagination(data.pagination);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load your notifications."
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [page, unreadOnly]);

  const handleMarkOneRead = async (
    event: React.MouseEvent,
    item: NotificationItem
  ) => {
    event.stopPropagation();
    if (item.isRead) return;

    try {
      await markNotificationAsRead(item.id);
      setNotifications((prev) =>
        unreadOnly
          ? prev.filter((n) => n.id !== item.id)
          : prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      dispatchNotificationsUpdated();
    } catch {
      // Keep UI unchanged on failure
    }
  };

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await markNotificationAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
        dispatchNotificationsUpdated();
      } catch {
        // Still allow navigation
      }
    }

    const href = resolveNotificationHref(role, item);
    if (href) {
      router.push(href);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await markAllNotificationsAsRead();
      setUnreadCount(0);
      dispatchNotificationsUpdated();
      await loadPage();
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
            <Bell className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#064E3B]">
              In-App Notifications
            </h2>
            <p className="text-xs text-[#065F46]/80">
              {unreadCount} unread • {pagination.total} total{" "}
              {pagination.total === 1 ? "notification" : "notifications"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/60 p-1">
            <button
              type="button"
              onClick={() => {
                if (unreadOnly || page !== 1) {
                  setIsLoading(true);
                  setUnreadOnly(false);
                  setPage(1);
                }
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                !unreadOnly
                  ? "bg-[#064E3B] text-white"
                  : "text-[#064E3B] hover:bg-white/70"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                if (!unreadOnly || page !== 1) {
                  setIsLoading(true);
                  setUnreadOnly(true);
                  setPage(1);
                }
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                unreadOnly
                  ? "bg-[#064E3B] text-white"
                  : "text-[#064E3B] hover:bg-white/70"
              }`}
            >
              Unread
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadPage()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0 || isMarkingAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>{isMarkingAll ? "Marking..." : "Mark All Read"}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="overflow-hidden rounded-2xl border border-[#064E3B]/10 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-sm text-[#065F46]/80">
            <Loader2 className="h-6 w-6 animate-spin text-[#047857]" />
            <p className="mt-3 font-medium">Loading notifications...</p>
          </div>
        ) : errorMessage ? (
          <div className="flex flex-col items-center p-10 text-center">
            <AlertCircle className="h-8 w-8 text-red-600" />
            <p className="mt-3 text-sm font-semibold text-[#064E3B]">
              Could not load notifications
            </p>
            <p className="mt-1 text-xs text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void loadPage()}
              className="mt-4 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
            >
              Try Again
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
              <Bell className="h-6 w-6" />
            </div>
            <p className="mt-4 text-sm font-bold text-[#064E3B]">
              {unreadOnly ? "No unread notifications" : "No notifications yet"}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#065F46]/75">
              {unreadOnly
                ? "All your notifications have been read."
                : "Activity updates for your EcoCycle requests, pickups, and payments will appear here."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#064E3B]/10">
            {notifications.map((item) => {
              const target = resolveNotificationHref(role, item);
              const formattedTime = new Date(item.createdAt).toLocaleString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                }
              );

              return (
                <li
                  key={item.id}
                  onClick={() => void handleOpenNotification(item)}
                  className={`flex flex-col justify-between gap-4 p-5 transition-colors sm:flex-row sm:items-center ${
                    target ? "cursor-pointer" : ""
                  } ${
                    item.isRead
                      ? "bg-white hover:bg-[#ECFDF5]/40"
                      : "bg-[#ECFDF5]/60 hover:bg-[#ECFDF5]"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#047857]" />
                      )}
                      <p
                        className={`text-sm ${
                          item.isRead
                            ? "font-semibold text-[#064E3B]/90"
                            : "font-bold text-[#064E3B]"
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.requestNumber && (
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#047857] ring-1 ring-[#064E3B]/10">
                          {item.requestNumber}
                        </span>
                      )}
                      {!item.isRead && (
                        <span className="rounded-full bg-[#047857] px-2 py-0.5 text-[10px] font-bold text-white">
                          Unread
                        </span>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-[#065F46]/90 sm:text-sm">
                      {item.message}
                    </p>

                    <p className="text-[11px] text-[#065F46]/65">
                      {formattedTime}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={(e) => void handleMarkOneRead(e, item)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#047857]/25 bg-white px-3 py-2 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark Read</span>
                      </button>
                    )}

                    {target && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#064E3B] px-3 py-2 text-xs font-semibold text-white">
                        <span>View</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#064E3B]/10 bg-[#ECFDF5]/40 px-5 py-3.5 text-xs text-[#065F46] sm:flex-row">
            <p>
              Page <strong>{pagination.page}</strong> of{" "}
              <strong>{pagination.totalPages}</strong> ({pagination.total} total)
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => Math.max(1, p - 1));
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#064E3B]/15 bg-white px-3 py-1.5 font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages || isLoading}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => Math.min(pagination.totalPages, p + 1));
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#064E3B]/15 bg-white px-3 py-1.5 font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
