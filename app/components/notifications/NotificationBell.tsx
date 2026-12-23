"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  CalendarCheck2,
  Check,
  CheckCheck,
  CircleDollarSign,
  ClipboardList,
  Loader2,
  Recycle,
  ShieldAlert,
  Truck,
} from "lucide-react";

import {
  dispatchNotificationsUpdated,
  fetchNotifications,
  fetchUnreadNotificationCount,
  formatNotificationDate,
  getNotificationsPageHref,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  resolveNotificationHref,
  type NotificationItem,
  type NotificationType,
} from "@/lib/notifications-api";
import type { UserRole } from "@/lib/roles";

const POLL_INTERVAL_MS = 30000;

function NotificationTypeIcon({ type }: { type: NotificationType }) {
  if (type === "REQUEST_REJECTED") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-red-200">
        <ShieldAlert className="h-4 w-4" />
      </span>
    );
  }
  if (type === "PAYMENT_COMPLETED" || type === "PAYMENT_SUCCEEDED") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#047857] ring-1 ring-[#047857]/20">
        <CircleDollarSign className="h-4 w-4" />
      </span>
    );
  }
  if (type === "RECYCLING_COMPLETED" || type === "REQUEST_COMPLETED") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25">
        <Recycle className="h-4 w-4" />
      </span>
    );
  }
  if (type === "PICKUP_SCHEDULED" || type === "REQUEST_SCHEDULED") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 ring-1 ring-sky-200">
        <CalendarCheck2 className="h-4 w-4" />
      </span>
    );
  }
  if (
    type === "WASTE_COLLECTED" ||
    type === "REQUEST_COLLECTED" ||
    type === "REQUEST_ASSIGNED" ||
    type === "REQUEST_REASSIGNED"
  ) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15">
        <Truck className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20">
      <ClipboardList className="h-4 w-4" />
    </span>
  );
}

export function NotificationBell({ role }: { role: UserRole }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadRecentNotifications = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchNotifications({ page: 1, limit: 8 });
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load notifications."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const syncUnreadCount = () => {
      fetchUnreadNotificationCount()
        .then((count) => {
          if (!isCancelled) {
            setUnreadCount(count);
          }
        })
        .catch(() => {
          // Keep last known count on background poll failure
        });
    };

    syncUnreadCount();

    const interval = setInterval(syncUnreadCount, POLL_INTERVAL_MS);

    const handleRefresh = () => {
      syncUnreadCount();
      if (isOpen) {
        fetchNotifications({ page: 1, limit: 8 })
          .then((data) => {
            if (!isCancelled) {
              setNotifications(data.notifications);
              setUnreadCount(data.unreadCount);
            }
          })
          .catch(() => {
            // Keep existing dropdown data on background refresh failure
          });
      }
    };

    window.addEventListener("focus", handleRefresh);
    window.addEventListener("ecocycle:requests-updated", handleRefresh);
    window.addEventListener("ecocycle:notifications-updated", handleRefresh);

    return () => {
      isCancelled = true;
      clearInterval(interval);
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("ecocycle:requests-updated", handleRefresh);
      window.removeEventListener(
        "ecocycle:notifications-updated",
        handleRefresh
      );
    };
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      void loadRecentNotifications();
    }
  };

  const handleMarkOneRead = async (
    event: React.MouseEvent,
    item: NotificationItem
  ) => {
    event.stopPropagation();
    if (item.isRead) return;

    try {
      await markNotificationAsRead(item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      dispatchNotificationsUpdated();
    } catch {
      // Keep UI unchanged on failure
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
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

    setIsOpen(false);
    const target = resolveNotificationHref(role, item);
    if (target) {
      router.push(target);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      dispatchNotificationsUpdated();
    } finally {
      setIsMarkingAll(false);
    }
  };

  const viewAllHref = getNotificationsPageHref(role);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#064E3B]/15 bg-white text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#047857] px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Recent notifications"
          className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#064E3B]/15 bg-white shadow-2xl shadow-[#064E3B]/15 sm:w-96"
        >
          {/* Dropdown Header */}
          <div className="flex items-center justify-between border-b border-[#064E3B]/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-[#064E3B]">Notifications</p>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#047857] ring-1 ring-[#047857]/20">
                  {unreadCount} new
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || isMarkingAll}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>{isMarkingAll ? "Marking..." : "Mark all read"}</span>
            </button>
          </div>

          {/* List Area */}
          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-10 text-xs text-[#065F46]/80">
                <Loader2 className="h-5 w-5 animate-spin text-[#047857]" />
                <p className="mt-2">Loading notifications...</p>
              </div>
            ) : errorMessage ? (
              <div className="flex flex-col items-center p-6 text-center">
                <AlertCircle className="h-6 w-6 text-red-600" />
                <p className="mt-2 text-xs text-red-700">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => void loadRecentNotifications()}
                  className="mt-3 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                  <Bell className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs font-semibold text-[#064E3B]">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-[11px] text-[#065F46]/75">
                  Updates about requests, pickups, and payments will appear
                  here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#064E3B]/10">
                {notifications.map((item) => {
                  const target = resolveNotificationHref(role, item);
                  return (
                    <li
                      key={item.id}
                      onClick={() => void handleNotificationClick(item)}
                      className={`group flex items-start gap-3 px-4 py-3 transition-colors ${
                        target ? "cursor-pointer" : ""
                      } ${
                        item.isRead
                          ? "bg-white hover:bg-[#ECFDF5]/40"
                          : "bg-[#ECFDF5]/65 hover:bg-[#ECFDF5]"
                      }`}
                    >
                      <NotificationTypeIcon type={item.type} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-xs leading-snug ${
                              item.isRead
                                ? "font-semibold text-[#064E3B]/85"
                                : "font-bold text-[#064E3B]"
                            }`}
                          >
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-[#065F46]/65">
                            {formatNotificationDate(item.createdAt)}
                          </span>
                        </div>

                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#065F46]/85">
                          {item.message}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          {item.requestNumber ? (
                            <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#047857] ring-1 ring-[#064E3B]/10">
                              {item.requestNumber}
                            </span>
                          ) : (
                            <span />
                          )}

                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={(e) => void handleMarkOneRead(e, item)}
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#047857] hover:bg-white"
                            >
                              <Check className="h-3 w-3" />
                              <span>Mark read</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {!item.isRead && (
                        <span
                          aria-label="Unread"
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#047857]"
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Dropdown Footer */}
          <div className="border-t border-[#064E3B]/10 bg-[#ECFDF5]/40 px-4 py-2.5 text-center">
            <Link
              href={viewAllHref}
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-[#047857] transition-colors hover:text-[#064E3B]"
            >
              View All Notifications &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
