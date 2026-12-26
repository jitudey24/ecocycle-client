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
  Inbox,
  Loader2,
  MapPin,
  PackageCheck,
  Recycle,
  RefreshCw,
} from "lucide-react";
import { OperatorCharts } from "@/app/components/dashboard/OperatorCharts";
import { DashboardCardsSkeleton } from "@/app/components/ui/Skeleton";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { CompleteRequestButton } from "@/app/components/pickup/CompleteRequestButton";
import {
  fetchOperatorAnalytics,
  type OperatorAnalyticsData,
  type OperatorOverviewRequestItem,
} from "@/lib/analytics-api";
import {
  fetchOperatorPickupRequests,
  type PickupRequestRecord,
} from "@/lib/pickup-requests-api";

const STATUS_BADGE_MAP: Record<string, string> = {
  APPROVED: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  ASSIGNED: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  SCHEDULED: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  COLLECTED: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  AWAITING_PAYMENT: "bg-orange-50 text-orange-800 ring-1 ring-orange-200",
  PAID: "bg-emerald-50 text-[#047857] ring-1 ring-[#047857]/25",
  RECYCLING: "bg-emerald-50 text-[#047857] ring-1 ring-[#047857]/25",
  COMPLETED: "bg-[#064E3B] text-white",
  REJECTED: "bg-red-50 text-red-700 ring-1 ring-red-200",
  CANCELLED: "bg-gray-100 text-gray-600 ring-1 ring-gray-200",
};

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ");
}

function RequestPreviewList({
  title,
  subtitle,
  items,
  emptyMessage,
  isLoading,
  viewAllHref,
  showWeight = false,
}: {
  title: string;
  subtitle: string;
  items: OperatorOverviewRequestItem[];
  emptyMessage: string;
  isLoading: boolean;
  viewAllHref: string;
  showWeight?: boolean;
}) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-[#064E3B]/10 pb-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <p className="mt-1 text-xs text-[#065F46]/75">{subtitle}</p>
        </div>
        <Link
          href={viewAllHref}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#064E3B]"
        >
          <span>View all</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1 p-5 sm:p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-xs text-[#065F46]/75">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
            <span>Loading...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-6 text-center text-xs text-[#065F46]/80">
            {emptyMessage}
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const badgeStyle =
                STATUS_BADGE_MAP[item.status.toUpperCase()] ??
                "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15";

              return (
                <li key={item.id}>
                  <Link
                    href={`/operator/requests/${item.id}`}
                    className="group block rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-3.5 transition-all hover:border-[#047857]/35 hover:bg-[#ECFDF5] hover:shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#064E3B] group-hover:text-[#047857]">
                        {item.requestNumber}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${badgeStyle}`}
                      >
                        {formatStatusLabel(item.status)}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-[#064E3B]">
                      {item.customerName}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#065F46]/80">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                        <span className="truncate max-w-[180px]">
                          {item.location}
                        </span>
                      </span>

                      {item.scheduledDate && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                          <span>
                            {item.scheduledDate}
                            {item.timeSlot ? ` • ${item.timeSlot}` : ""}
                          </span>
                        </span>
                      )}

                      {showWeight && item.totalWeightKg > 0 && (
                        <span className="font-semibold text-[#047857]">
                          {item.totalWeightKg} kg
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function OperatorDashboardPage() {
  const [analytics, setAnalytics] = useState<OperatorAnalyticsData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchOperatorAnalytics();
      setAnalytics(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load operator dashboard overview."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    fetchOperatorAnalytics()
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
              : "Unable to load operator dashboard overview."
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
  }, []);

  const cards = analytics?.cards;
  const totalAssignedCount = cards?.totalAssigned ?? 0;

  const computePercent = (count: number) => {
    if (totalAssignedCount <= 0) return 0;
    return Math.min(100, Math.round((count / totalAssignedCount) * 100));
  };

  const operatorStats = [
    {
      title: "Total Assigned Requests",
      stageTag: "All Assigned",
      numericValue: cards?.totalAssigned ?? 0,
      percent: totalAssignedCount > 0 ? 100 : 0,
      subtitle: "Total requests assigned to your account",
      href: "/operator/requests",
      actionLabel: "Manage queue",
      icon: ClipboardList,
      accentBorder: "border-t-[#064E3B]",
      iconBox: "bg-[#064E3B] text-white",
      tagStyle: "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15",
      barColor: "bg-[#064E3B]",
    },
    {
      title: "New Assigned Requests",
      stageTag: "Newly Assigned",
      numericValue: cards?.pendingRequests ?? cards?.newAssigned ?? 0,
      percent: computePercent(cards?.pendingRequests ?? cards?.newAssigned ?? 0),
      subtitle: "Newly assigned & awaiting pickup schedule",
      href: "/operator/requests",
      actionLabel: "Schedule pickup",
      icon: Inbox,
      accentBorder: "border-t-sky-600",
      iconBox: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      tagStyle: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      barColor: "bg-sky-600",
    },
    {
      title: "Scheduled Pickups",
      stageTag: "Confirmed",
      numericValue: cards?.scheduledPickups ?? 0,
      percent: computePercent(cards?.scheduledPickups ?? 0),
      subtitle: "Ready for doorstep waste collection",
      href: "/operator/requests",
      actionLabel: "View routes",
      icon: CalendarClock,
      accentBorder: "border-t-indigo-600",
      iconBox: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
      tagStyle: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
      barColor: "bg-indigo-600",
    },
    {
      title: "Collected Requests",
      stageTag: "Awaiting Payment",
      numericValue: cards?.collectedRequests ?? 0,
      percent: computePercent(cards?.collectedRequests ?? 0),
      subtitle: "Collected & awaiting fee settlement",
      href: "/operator/requests",
      actionLabel: "Check status",
      icon: PackageCheck,
      accentBorder: "border-t-amber-500",
      iconBox: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
      tagStyle: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      barColor: "bg-amber-500",
    },
    {
      title: "Awaiting Recycling",
      stageTag: "Paid • Pending",
      numericValue: cards?.awaitingRecycling ?? 0,
      percent: computePercent(cards?.awaitingRecycling ?? 0),
      subtitle: "Paid requests needing sorting records",
      href: "/operator/recycling",
      actionLabel: "Record sorting",
      icon: Recycle,
      accentBorder: "border-t-teal-600",
      iconBox: "bg-teal-50 text-teal-700 ring-1 ring-teal-200",
      tagStyle: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
      barColor: "bg-teal-600",
    },
    {
      title: "Completed Requests",
      stageTag: "Completed",
      numericValue: cards?.completedRequests ?? 0,
      percent: computePercent(cards?.completedRequests ?? 0),
      subtitle: "Sorted, recycled & verified requests",
      href: "/operator/recycling",
      actionLabel: "View records",
      icon: CheckCircle2,
      accentBorder: "border-t-[#047857]",
      iconBox: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25",
      tagStyle: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25",
      barColor: "bg-[#047857]",
    },
  ];

  const lists = analytics?.lists;

  // Paid requests assigned to this operator that are ready to be completed.
  const [readyRequests, setReadyRequests] = useState<PickupRequestRecord[]>([]);
  const [isReadyLoading, setIsReadyLoading] = useState(true);
  const [readyError, setReadyError] = useState<string | null>(null);

  const loadReadyRequests = useCallback(async () => {
    setIsReadyLoading(true);
    setReadyError(null);
    try {
      const data = await fetchOperatorPickupRequests({
        status: "PAID",
        page: 1,
      });
      setReadyRequests(data.requests);
    } catch (error) {
      setReadyError(
        error instanceof Error
          ? error.message
          : "Unable to load requests ready for completion."
      );
    } finally {
      setIsReadyLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    // Initial load only: state updates happen in the async callbacks so the
    // effect itself stays synchronous (see loadReadyRequests for refreshes).
    fetchOperatorPickupRequests({ status: "PAID", page: 1 })
      .then((data) => {
        if (!isCancelled) {
          setReadyRequests(data.requests);
          setReadyError(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setReadyError(
            error instanceof Error
              ? error.message
              : "Unable to load requests ready for completion."
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsReadyLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Operator Overview</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Collection Operations &amp; Performance
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Real-time statistics scoped strictly to your assigned pickup
            requests, collections, and recycling tasks.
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

          <Link
            href="/operator/requests"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            <ClipboardList className="h-4 w-4" />
            <span>My Assigned Requests</span>
          </Link>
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
      <section aria-label="Operator overview metrics">
        {isLoading && !analytics ? (
          <DashboardCardsSkeleton count={6} />
        ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {operatorStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.title}
                className={`flex flex-col justify-between rounded-2xl border border-[#064E3B]/10 border-t-4 ${stat.accentBorder} bg-white p-5 shadow-sm shadow-[#064E3B]/5 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#064E3B]/10`}
              >
                <div>
                  {/* Card Header Row */}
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

                  {/* Metric Row */}
                  <p className="mt-4 text-xs font-semibold tracking-wider text-[#065F46]/80 uppercase">
                    {stat.title}
                  </p>

                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-3xl font-extrabold tracking-tight tabular-nums text-[#064E3B]">
                      {isLoading || !cards ? "—" : stat.numericValue}
                    </p>
                    {!isLoading && cards && (
                      <span className="text-xs font-semibold tabular-nums text-[#065F46]/75">
                        {stat.percent}% of total
                      </span>
                    )}
                  </div>
                </div>

                {/* Structured Progress & Footer Strip */}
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

      {/* Graphs & Request Status Distribution */}
      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#064E3B]/10 bg-white py-16 text-sm text-[#065F46]/80">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
          <span>Loading operator statistics...</span>
        </div>
      ) : (
        analytics && <OperatorCharts charts={analytics.charts} />
      )}

      {/* Requests ready for completion */}
      <section aria-label="Requests ready for completion">
        <Card>
          <CardHeader className="flex flex-col justify-between gap-3 border-b border-[#064E3B]/10 pb-4 sm:flex-row sm:items-center">
            <div>
              <CardTitle>Ready to Complete</CardTitle>
              <p className="mt-1 text-xs text-[#065F46]/75">
                Paid collection requests assigned to you that can be marked as
                completed.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="default">
                {isReadyLoading ? "—" : `${readyRequests.length} pending`}
              </Badge>
              <button
                type="button"
                onClick={() => void loadReadyRequests()}
                disabled={isReadyLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isReadyLoading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            {isReadyLoading ? (
              <div className="flex items-center justify-center py-10 text-xs text-[#065F46]/75">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
                <span>Loading...</span>
              </div>
            ) : readyError ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{readyError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void loadReadyRequests()}
                  className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200"
                >
                  Retry
                </button>
              </div>
            ) : readyRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#064E3B]/15 bg-[#ECFDF5]/40 p-6 text-center text-xs text-[#065F46]/80">
                No paid requests are waiting for completion right now.
              </div>
            ) : (
              <ul className="space-y-3">
                {readyRequests.map((req) => (
                  <li
                    key={req.id}
                    className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/operator/requests/${req.id}`}
                            className="font-mono text-xs font-bold text-[#064E3B] hover:text-[#047857]"
                          >
                            {req.requestNumber}
                          </Link>
                          <Badge
                            variant={
                              req.paymentStatus === "PAID"
                                ? "default"
                                : "outline"
                            }
                          >
                            {req.paymentStatus}
                          </Badge>
                          <Badge variant="secondary">{req.status}</Badge>
                        </div>

                        <p className="mt-1.5 text-sm font-semibold text-[#064E3B]">
                          {req.customer?.name}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#065F46]/80">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                            <span className="truncate max-w-[240px]">
                              {req.pickupAddress}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                            <span>
                              {req.collection?.collectionDate ??
                                req.preferredDate}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <PackageCheck className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                            <span>
                              {req.items.map((item) => item.categoryName).join(", ")}
                            </span>
                          </span>
                        </div>
                      </div>

                      <CompleteRequestButton
                        request={req}
                        onCompleted={() => loadReadyRequests()}
                        className="shrink-0"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Operational Request Lists */}
      <section
        aria-label="Operator assigned request queues"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <RequestPreviewList
          title="Recent Assigned Requests"
          subtitle="Latest collection requests assigned to you"
          items={lists?.recentAssigned ?? []}
          emptyMessage="No requests have been assigned to you yet."
          isLoading={isLoading}
          viewAllHref="/operator/requests"
        />

        <RequestPreviewList
          title="Recent Completed Work"
          subtitle="Recently recycled and completed collections"
          items={lists?.recentCompleted ?? []}
          emptyMessage="No completed collections recorded yet."
          isLoading={isLoading}
          viewAllHref="/operator/recycling"
          showWeight
        />
      </section>
    </div>
  );
}
