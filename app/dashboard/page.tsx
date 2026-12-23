"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  PlusCircle,
  RefreshCw,
  Scale,
} from "lucide-react";
import { RequestPickupModal } from "@/app/components/pickup/RequestPickupModal";
import { DashboardCardsSkeleton } from "@/app/components/ui/Skeleton";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import {
  fetchCustomerAnalytics,
  type CustomerAnalyticsData,
} from "@/lib/analytics-api";

const STATUS_BADGE_MAP: Record<string, string> = {
  REQUESTED: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  APPROVED: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  ASSIGNED: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  SCHEDULED: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  COLLECTED: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
  AWAITING_PAYMENT: "bg-orange-50 text-orange-800 ring-1 ring-orange-200",
  PAID: "bg-emerald-50 text-[#047857] ring-1 ring-[#047857]/25",
  RECYCLING: "bg-emerald-50 text-[#047857] ring-1 ring-[#047857]/25",
  COMPLETED: "bg-[#064E3B] text-white",
  REJECTED: "bg-red-50 text-red-700 ring-1 ring-red-200",
  CANCELLED: "bg-gray-100 text-gray-600 ring-1 ring-gray-200",
};

const STATUS_BAR_COLOR: Record<string, string> = {
  REQUESTED: "bg-amber-500",
  APPROVED: "bg-sky-600",
  ASSIGNED: "bg-sky-600",
  SCHEDULED: "bg-indigo-600",
  COLLECTED: "bg-teal-600",
  AWAITING_PAYMENT: "bg-orange-500",
  PAID: "bg-emerald-600",
  RECYCLING: "bg-emerald-600",
  COMPLETED: "bg-[#047857]",
  REJECTED: "bg-red-500",
  CANCELLED: "bg-gray-400",
};

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ");
}

export default function CustomerDashboardPage() {
  const [analytics, setAnalytics] = useState<CustomerAnalyticsData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPickupModalOpen, setIsPickupModalOpen] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchCustomerAnalytics();
      setAnalytics(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load customer dashboard metrics."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    fetchCustomerAnalytics()
      .then((data) => {
        if (!isCancelled) {
          setAnalytics(data);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load customer dashboard metrics."
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    const handleRefresh = () => {
      fetchCustomerAnalytics()
        .then((data) => {
          if (!isCancelled) {
            setAnalytics(data);
            setErrorMessage(null);
          }
        })
        .catch(() => {
          // Keep current state on background refresh
        });
    };

    window.addEventListener("ecocycle:requests-updated", handleRefresh);

    return () => {
      isCancelled = true;
      window.removeEventListener("ecocycle:requests-updated", handleRefresh);
    };
  }, []);

  const cards = analytics?.cards;
  const totalRequests = cards?.totalRequests ?? 0;

  const computePercent = (value: number, total: number) => {
    if (total <= 0) return 0;
    return Math.min(100, Math.round((value / total) * 100));
  };

  const customerStats = [
    {
      title: "Total Requests",
      stageTag: "All Submitted",
      displayValue: cards ? String(cards.totalRequests) : "—",
      badgeNote: totalRequests > 0 ? "100% tracked" : "No requests yet",
      percent: totalRequests > 0 ? 100 : 0,
      subtitle: "All pickup requests submitted",
      href: "/dashboard/requests",
      actionLabel: "View all",
      icon: ClipboardList,
      accentBorder: "border-t-[#064E3B]",
      iconBox: "bg-[#064E3B] text-white",
      tagStyle: "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15",
      barColor: "bg-[#064E3B]",
    },
    {
      title: "Pending Requests",
      stageTag: "Awaiting Review",
      displayValue: cards ? String(cards.pendingRequests) : "—",
      badgeNote: `${cards ? computePercent(cards.pendingRequests, totalRequests) : 0}% of total`,
      percent: cards
        ? computePercent(cards.pendingRequests, totalRequests)
        : 0,
      subtitle: "Awaiting admin approval",
      href: "/dashboard/requests",
      actionLabel: "Track status",
      icon: Clock,
      accentBorder: "border-t-amber-500",
      iconBox: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
      tagStyle: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      barColor: "bg-amber-500",
    },
    {
      title: "Scheduled Pickups",
      stageTag: "Active",
      displayValue: cards ? String(cards.scheduledPickups) : "—",
      badgeNote: `${cards ? computePercent(cards.scheduledPickups, totalRequests) : 0}% of total`,
      percent: cards
        ? computePercent(cards.scheduledPickups, totalRequests)
        : 0,
      subtitle: "Approved & scheduled pickups",
      href: "/dashboard/requests",
      actionLabel: "View schedule",
      icon: CalendarClock,
      accentBorder: "border-t-indigo-600",
      iconBox: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
      tagStyle: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
      barColor: "bg-indigo-600",
    },
    {
      title: "Completed Collections",
      stageTag: "Completed",
      displayValue: cards ? String(cards.completedCollections) : "—",
      badgeNote: `${cards ? computePercent(cards.completedCollections, totalRequests) : 0}% of total`,
      percent: cards
        ? computePercent(cards.completedCollections, totalRequests)
        : 0,
      subtitle: "Completed & recycled pickups",
      href: "/dashboard/requests",
      actionLabel: "View history",
      icon: CheckCircle2,
      accentBorder: "border-t-[#047857]",
      iconBox: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25",
      tagStyle: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25",
      barColor: "bg-[#047857]",
    },
    {
      title: "Total Waste Collected",
      stageTag: "Weight",
      displayValue: cards ? `${cards.totalWasteCollectedKg} kg` : "— kg",
      badgeNote:
        cards && cards.totalWasteCollectedKg > 0
          ? "Verified weight"
          : "No collections yet",
      percent: cards && cards.totalWasteCollectedKg > 0 ? 100 : 0,
      subtitle: "Cumulative collected waste",
      href: "/dashboard/requests",
      actionLabel: "View details",
      icon: Scale,
      accentBorder: "border-t-teal-600",
      iconBox: "bg-teal-50 text-teal-700 ring-1 ring-teal-200",
      tagStyle: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
      barColor: "bg-teal-600",
    },
    {
      title: "Total Amount Paid",
      stageTag: "USD Paid",
      displayValue: cards ? `$${cards.totalAmountPaid.toFixed(2)}` : "—",
      badgeNote:
        cards && cards.totalAmountPaid > 0
          ? "Verified payments"
          : "No payments yet",
      percent: cards && cards.totalAmountPaid > 0 ? 100 : 0,
      subtitle: "Completed service payments",
      href: "/dashboard/payments",
      actionLabel: "Payment history",
      icon: CreditCard,
      accentBorder: "border-t-[#064E3B]",
      iconBox: "bg-[#064E3B] text-white",
      tagStyle: "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15",
      barColor: "bg-[#064E3B]",
    },
  ];

  const statusItems = analytics?.statusDistribution ?? [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Customer Overview</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Smart Waste Collection Summary
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Request waste pickups, track active collection stages, make
            payments, and review your history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPickupModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Request Pickup</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white hover:bg-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* 6 Structured Summary Cards */}
      <section aria-label="Customer overview metrics">
        {isLoading && !analytics ? (
          <DashboardCardsSkeleton count={6} />
        ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {customerStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.title}
                className={`flex flex-col justify-between rounded-2xl border border-[#064E3B]/10 border-t-4 ${stat.accentBorder} bg-white p-5 shadow-sm shadow-[#064E3B]/5 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#064E3B]/10`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${stat.tagStyle}`}
                    >
                      {stat.stageTag}
                    </span>

                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.iconBox}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-semibold tracking-wider text-[#065F46]/80 uppercase">
                    {stat.title}
                  </p>

                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-3xl font-extrabold tracking-tight tabular-nums text-[#064E3B]">
                      {isLoading || !cards ? "—" : stat.displayValue}
                    </p>
                    {!isLoading && cards && (
                      <span className="text-xs font-semibold tabular-nums text-[#065F46]/75">
                        {stat.badgeNote}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#064E3B]/10 pt-3.5">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECFDF5]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${stat.barColor}`}
                      style={{
                        width: `${isLoading || !cards ? 0 : stat.percent}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-[#065F46]/80">
                      {stat.subtitle}
                    </span>
                    <Link
                      href={stat.href}
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#047857] hover:text-[#064E3B]"
                    >
                      <span>{stat.actionLabel}</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Recent Collection Requests & Request Status Overview */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Collection Requests */}
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-[#064E3B]/10 pb-4">
            <div>
              <CardTitle>Recent Collection Requests</CardTitle>
              <CardDescription>
                Latest pickup requests and their current status
              </CardDescription>
            </div>
            <Link
              href="/dashboard/requests"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#064E3B]"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="flex-1 p-5 sm:p-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-[#065F46]/75">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
                <span>Loading your recent collection requests...</span>
              </div>
            ) : !analytics || analytics.recentRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-8 text-center">
                <p className="text-sm font-semibold text-[#064E3B]">
                  No collection requests submitted yet
                </p>
                <p className="mt-1 text-xs text-[#065F46]/75">
                  Create your first pickup request to start tracking collections.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPickupModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Request Pickup</span>
                </button>
              </div>
            ) : (
              <ul className="space-y-3">
                {analytics.recentRequests.map((req) => {
                  const statusUpper = req.status.toUpperCase();
                  const badgeStyle =
                    STATUS_BADGE_MAP[statusUpper] ??
                    "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15";

                  return (
                    <li key={req.id}>
                      <Link
                        href={`/dashboard/requests/${req.id}`}
                        className="group flex flex-col justify-between gap-3 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/35 p-4 transition-all hover:border-[#047857]/35 hover:bg-[#ECFDF5] sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#064E3B] group-hover:text-[#047857]">
                              {req.requestNumber}
                            </span>
                            <span className="text-xs font-semibold text-[#065F46]">
                              {req.categoryName}
                            </span>
                            {req.totalWeightKg > 0 && (
                              <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#047857] ring-1 ring-[#064E3B]/10">
                                {req.totalWeightKg} kg
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#065F46]/80">
                            {req.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                                <span className="max-w-[200px] truncate">
                                  {req.location}
                                </span>
                              </span>
                            )}
                            {req.scheduledDate && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                                <span>
                                  {req.scheduledDate}
                                  {req.timeSlot ? ` • ${req.timeSlot}` : ""}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase ${badgeStyle}`}
                          >
                            {formatStatusLabel(req.status)}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#065F46]/60 transition-transform group-hover:translate-x-0.5 group-hover:text-[#064E3B]" />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Request Status Overview */}
        <Card className="flex flex-col">
          <CardHeader className="border-b border-[#064E3B]/10 pb-4">
            <CardTitle>Request Status Overview</CardTitle>
            <CardDescription>
              Breakdown by collection workflow stage
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-3 p-5 sm:p-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-[#065F46]/75">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
                <span>Loading status breakdown...</span>
              </div>
            ) : statusItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-6 text-center text-xs text-[#065F46]/80">
                Status breakdown will appear after your first request.
              </div>
            ) : (
              statusItems.map((item) => {
                const statusUpper = item.status.toUpperCase();
                const pct = computePercent(item.count, totalRequests);
                const pillStyle =
                  STATUS_BADGE_MAP[statusUpper] ??
                  "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15";
                const barStyle =
                  STATUS_BAR_COLOR[statusUpper] ?? "bg-[#047857]";

                return (
                  <div
                    key={item.status}
                    className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${pillStyle}`}
                      >
                        {formatStatusLabel(item.status)}
                      </span>
                      <span className="text-sm font-bold tabular-nums text-[#064E3B]">
                        {item.count}{" "}
                        <span className="text-[11px] font-medium text-[#065F46]/70">
                          ({pct}%)
                        </span>
                      </span>
                    </div>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full rounded-full ${barStyle}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>

      <RequestPickupModal
        isOpen={isPickupModalOpen}
        onClose={() => setIsPickupModalOpen(false)}
        onSuccess={() => void loadAnalytics()}
      />
    </div>
  );
}
