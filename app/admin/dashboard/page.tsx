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
  DollarSign,
  Loader2,
  Recycle,
  RefreshCw,
  Scale,
  Truck,
  Users,
} from "lucide-react";
import { AdminCharts } from "@/app/components/dashboard/AdminCharts";
import { DashboardCardsSkeleton } from "@/app/components/ui/Skeleton";
import { Badge } from "@/app/components/ui/card";
import {
  fetchAdminAnalytics,
  type AdminAnalyticsData,
} from "@/lib/analytics-api";

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchAdminAnalytics();
      setAnalytics(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load admin analytics."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    fetchAdminAnalytics()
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
              : "Unable to load admin analytics."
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
  const totalRequests = cards?.totalCollectionRequests ?? 0;
  const totalCollectedKg = cards?.totalWasteCollectedKg ?? 0;
  const totalUsers =
    (cards?.totalCustomers ?? 0) + (cards?.totalOperators ?? 0);

  const computePercent = (value: number, total: number) => {
    if (total <= 0) return 0;
    return Math.min(100, Math.round((value / total) * 100));
  };

  const adminStats = [
    {
      title: "Total Customers",
      stageTag: "Customers",
      displayValue: cards ? String(cards.totalCustomers) : "—",
      badgeNote:
        cards && totalUsers > 0
          ? `${computePercent(cards.totalCustomers, totalUsers)}% of users`
          : "Platform users",
      percent: cards ? computePercent(cards.totalCustomers, totalUsers) : 0,
      subtitle: "Registered customer accounts",
      href: "/admin/requests",
      actionLabel: "View requests",
      icon: Users,
      accentBorder: "border-t-[#064E3B]",
      iconBox: "bg-[#064E3B] text-white",
      tagStyle: "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15",
      barColor: "bg-[#064E3B]",
    },
    {
      title: "Total Operators",
      stageTag: "Field Team",
      displayValue: cards ? String(cards.totalOperators) : "—",
      badgeNote:
        cards && totalUsers > 0
          ? `${computePercent(cards.totalOperators, totalUsers)}% of users`
          : "Collection staff",
      percent: cards ? computePercent(cards.totalOperators, totalUsers) : 0,
      subtitle: "Registered collection operators",
      href: "/admin/operators",
      actionLabel: "Manage team",
      icon: Truck,
      accentBorder: "border-t-sky-600",
      iconBox: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      tagStyle: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      barColor: "bg-sky-600",
    },
    {
      title: "Total Collection Requests",
      stageTag: "All Requests",
      displayValue: cards ? String(cards.totalCollectionRequests) : "—",
      badgeNote: totalRequests > 0 ? "100% tracked" : "No requests yet",
      percent: totalRequests > 0 ? 100 : 0,
      subtitle: "Platform-wide pickup requests",
      href: "/admin/requests",
      actionLabel: "Manage queue",
      icon: ClipboardList,
      accentBorder: "border-t-[#064E3B]",
      iconBox: "bg-[#064E3B] text-white",
      tagStyle: "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15",
      barColor: "bg-[#064E3B]",
    },
    {
      title: "Pending Requests",
      stageTag: "Needs Review",
      displayValue: cards ? String(cards.pendingRequests) : "—",
      badgeNote: `${cards ? computePercent(cards.pendingRequests, totalRequests) : 0}% of total`,
      percent: cards
        ? computePercent(cards.pendingRequests, totalRequests)
        : 0,
      subtitle: "Awaiting operator assignment",
      href: "/admin/requests",
      actionLabel: "Assign operator",
      icon: Clock,
      accentBorder: "border-t-amber-500",
      iconBox: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
      tagStyle: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      barColor: "bg-amber-500",
    },
    {
      title: "Scheduled Pickups",
      stageTag: "Active Routes",
      displayValue: cards ? String(cards.scheduledPickups) : "—",
      badgeNote: `${cards ? computePercent(cards.scheduledPickups, totalRequests) : 0}% of total`,
      percent: cards
        ? computePercent(cards.scheduledPickups, totalRequests)
        : 0,
      subtitle: "Approved & scheduled pickups",
      href: "/admin/requests",
      actionLabel: "Track pickups",
      icon: CalendarClock,
      accentBorder: "border-t-indigo-600",
      iconBox: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
      tagStyle: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
      barColor: "bg-indigo-600",
    },
    {
      title: "Completed Requests",
      stageTag: "Completed",
      displayValue: cards ? String(cards.completedRequests) : "—",
      badgeNote: `${cards ? computePercent(cards.completedRequests, totalRequests) : 0}% of total`,
      percent: cards
        ? computePercent(cards.completedRequests, totalRequests)
        : 0,
      subtitle: "Successfully completed collections",
      href: "/admin/requests",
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
      badgeNote: totalCollectedKg > 0 ? "Verified weight" : "No weight yet",
      percent: totalCollectedKg > 0 ? 100 : 0,
      subtitle: "Total collected waste weight",
      href: "/admin/categories",
      actionLabel: "Waste categories",
      icon: Scale,
      accentBorder: "border-t-teal-600",
      iconBox: "bg-teal-50 text-teal-700 ring-1 ring-teal-200",
      tagStyle: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
      barColor: "bg-teal-600",
    },
    {
      title: "Total Recycled Waste",
      stageTag: "Recovery",
      displayValue: cards ? `${cards.totalRecycledWasteKg} kg` : "— kg",
      badgeNote: `${cards ? computePercent(cards.totalRecycledWasteKg, totalCollectedKg) : 0}% recovery`,
      percent: cards
        ? computePercent(cards.totalRecycledWasteKg, totalCollectedKg)
        : 0,
      subtitle: "Verified recycled material",
      href: "/admin/recycling-centers",
      actionLabel: "Recycling centers",
      icon: Recycle,
      accentBorder: "border-t-[#047857]",
      iconBox: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25",
      tagStyle: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/25",
      barColor: "bg-[#047857]",
    },
    {
      title: "Total Revenue",
      stageTag: "USD Verified",
      displayValue: cards ? `$${cards.totalRevenue.toFixed(2)}` : "—",
      badgeNote:
        cards && cards.totalRevenue > 0 ? "Paid collections" : "No payments yet",
      percent: cards && cards.totalRevenue > 0 ? 100 : 0,
      subtitle: "Cumulative platform revenue",
      href: "/admin/pricing",
      actionLabel: "Manage pricing",
      icon: DollarSign,
      accentBorder: "border-t-[#064E3B]",
      iconBox: "bg-[#064E3B] text-white",
      tagStyle: "bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#064E3B]/15",
      barColor: "bg-[#064E3B]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Admin Overview</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Platform Operations &amp; Analytics
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Live MongoDB aggregation metrics across customers, operators,
            collection requests, recycling, and revenue.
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
            href="/admin/requests"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            <ClipboardList className="h-4 w-4" />
            <span>Manage Requests</span>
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

      {/* 9 Structured Overview Summary Cards */}
      <section aria-label="Admin overview metrics">
        {isLoading && !analytics ? (
          <DashboardCardsSkeleton count={9} />
        ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {adminStats.map((stat) => {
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

      {/* 5 Analytics Charts + Area & Recycling Center Tables */}
      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#064E3B]/10 bg-white py-16 text-sm text-[#065F46]/80">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
          <span>Running MongoDB analytics aggregations...</span>
        </div>
      ) : (
        analytics && <AdminCharts charts={analytics.charts} />
      )}
    </div>
  );
}
