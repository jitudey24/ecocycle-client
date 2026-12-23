"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ClipboardList,
  Eye,
  PlusCircle,
} from "lucide-react";
import { RequestPickupModal } from "@/app/components/pickup/RequestPickupModal";
import { NumberedPagination } from "@/app/components/ui/NumberedPagination";
import { SearchFilterBar } from "@/app/components/ui/SearchFilterBar";
import { TableRowsSkeleton } from "@/app/components/ui/Skeleton";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import {
  FIXED_PAGE_LIMIT,
  useDebouncedValue,
  type PaginationMeta,
} from "@/lib/pagination";
import {
  fetchMyPickupRequests,
  type PickupRequestRecord,
  type PickupRequestStatus,
} from "@/lib/pickup-requests-api";

const STATUS_BADGE_MAP: Record<
  PickupRequestStatus,
  "default" | "secondary" | "outline" | "amber" | "blue"
> = {
  REQUESTED: "amber",
  APPROVED: "blue",
  ASSIGNED: "blue",
  SCHEDULED: "blue",
  COLLECTED: "secondary",
  AWAITING_PAYMENT: "amber",
  PAID: "secondary",
  RECYCLING: "blue",
  COMPLETED: "default",
  REJECTED: "outline",
  CANCELLED: "outline",
};

const CUSTOMER_STATUS_OPTIONS: Array<{
  value: "all" | PickupRequestStatus;
  label: string;
}> = [
  { value: "all", label: "All Statuses" },
  { value: "REQUESTED", label: "REQUESTED" },
  { value: "APPROVED", label: "APPROVED" },
  { value: "SCHEDULED", label: "SCHEDULED" },
  { value: "COLLECTED", label: "COLLECTED" },
  { value: "AWAITING_PAYMENT", label: "AWAITING_PAYMENT" },
  { value: "PAID", label: "PAID" },
  { value: "COMPLETED", label: "COMPLETED" },
  { value: "REJECTED", label: "REJECTED" },
  { value: "CANCELLED", label: "CANCELLED" },
];

export default function CustomerRequestsPage() {
  // Full list returned by GET /pickup-requests/my (the endpoint has no
  // server-side pagination); search/filter/sort/page are applied below.
  const [requests, setRequests] = useState<PickupRequestRecord[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "preferredDate" | "status">(
    "createdAt"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPickupModalOpen, setIsPickupModalOpen] = useState(false);

  const [reloadTick, setReloadTick] = useState(0);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      statusFilter !== "all" ||
      sortBy !== "createdAt" ||
      sortOrder !== "desc"
  );

  const filteredRequests = useMemo(() => {
    const query = debouncedSearch.toLowerCase();
    return requests.filter((req) => {
      const matchesSearch =
        !query || req.requestNumber.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "all" || req.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [requests, debouncedSearch, statusFilter]);

  const sortedRequests = useMemo(() => {
    const direction = sortOrder === "asc" ? 1 : -1;
    return [...filteredRequests].sort((a, b) => {
      if (sortBy === "preferredDate") {
        return a.preferredDate.localeCompare(b.preferredDate) * direction;
      }
      if (sortBy === "status") {
        return a.status.localeCompare(b.status) * direction;
      }
      return (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * direction;
    });
  }, [filteredRequests, sortBy, sortOrder]);

  // Always-defined pagination meta: total reflects the filtered result set and
  // the current page is clamped when filters shrink the list.
  const pagination = useMemo<PaginationMeta>(() => {
    const total = sortedRequests.length;
    const totalPages = Math.max(1, Math.ceil(total / FIXED_PAGE_LIMIT));
    return {
      page: Math.min(Math.max(page, 1), totalPages),
      limit: FIXED_PAGE_LIMIT,
      total,
      totalPages,
    };
  }, [sortedRequests, page]);

  const visibleRequests = useMemo(
    () =>
      sortedRequests.slice(
        (pagination.page - 1) * pagination.limit,
        pagination.page * pagination.limit
      ),
    [sortedRequests, pagination]
  );

  useEffect(() => {
    let isCancelled = false;

    fetchMyPickupRequests({
      search: debouncedSearch,
      status: statusFilter,
      page,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (!isCancelled) {
          setRequests(data.requests);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load your collection requests."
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
  }, [debouncedSearch, statusFilter, page, sortBy, sortOrder, reloadTick]);

  useEffect(() => {
    const handleUpdated = () => {
      setIsLoading(true);
      setReloadTick((t) => t + 1);
    };
    window.addEventListener("ecocycle:requests-updated", handleUpdated);
    return () => {
      window.removeEventListener("ecocycle:requests-updated", handleUpdated);
    };
  }, []);

  const handleClearFilters = () => {
    setIsLoading(true);
    setSearchInput("");
    setStatusFilter("all");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>My Requests</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            My Collection Requests
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Track your submitted waste pickup requests, saved category prices,
            and collection status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsPickupModalOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          <PlusCircle className="h-4 w-4" />
          <span>New Pickup Request</span>
        </button>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Submitted Requests</CardTitle>
          <CardDescription>
            Search by request number, filter by status, or sort by request date.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <SearchFilterBar
            searchValue={searchInput}
            onSearchChange={(val) => {
              setIsLoading(true);
              setSearchInput(val);
              setPage(1);
            }}
            searchPlaceholder="Search by request number (e.g. ECO-2026...)"
            totalResults={pagination.total}
            resultLabel={
              pagination.total === 1 ? "request found" : "requests found"
            }
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          >
            <div>
              <label
                htmlFor="customer-status-filter"
                className="mb-1 block text-[11px] font-semibold tracking-wider text-[#065F46]/75 uppercase"
              >
                Status
              </label>
              <select
                id="customer-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setIsLoading(true);
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-medium text-[#064E3B] focus:border-[#047857] focus:outline-none"
              >
                {CUSTOMER_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="customer-sort-by"
                className="mb-1 block text-[11px] font-semibold tracking-wider text-[#065F46]/75 uppercase"
              >
                Sort By
              </label>
              <select
                id="customer-sort-by"
                value={sortBy}
                onChange={(e) => {
                  setIsLoading(true);
                  setSortBy(
                    e.target.value as "createdAt" | "preferredDate" | "status"
                  );
                  setPage(1);
                }}
                className="w-full rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-medium text-[#064E3B] focus:border-[#047857] focus:outline-none"
              >
                <option value="createdAt">Request Date</option>
                <option value="preferredDate">Preferred Pickup Date</option>
                <option value="status">Status</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="customer-sort-order"
                className="mb-1 block text-[11px] font-semibold tracking-wider text-[#065F46]/75 uppercase"
              >
                Sort Order
              </label>
              <select
                id="customer-sort-order"
                value={sortOrder}
                onChange={(e) => {
                  setIsLoading(true);
                  setSortOrder(e.target.value as "asc" | "desc");
                  setPage(1);
                }}
                className="w-full rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-medium text-[#064E3B] focus:border-[#047857] focus:outline-none"
              >
                <option value="desc">Newest / Descending</option>
                <option value="asc">Oldest / Ascending</option>
              </select>
            </div>
          </SearchFilterBar>

          {isLoading ? (
            <TableRowsSkeleton rows={5} />
          ) : sortedRequests.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <ClipboardList className="h-8 w-8 text-[#047857]" />
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                {hasActiveFilters
                  ? "No collection requests match your filters"
                  : "No collection requests yet"}
              </p>
              <p className="mt-1 text-xs text-[#065F46]/80">
                {hasActiveFilters
                  ? "Try clearing your search query or selecting a different status."
                  : "Submit your first waste collection request to see it tracked here."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 rounded-xl border border-[#064E3B]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#064E3B]/10 text-xs font-semibold text-[#065F46]/75 uppercase">
                      <th className="py-3 pr-4">Request #</th>
                      <th className="py-3 pr-4">Request Date</th>
                      <th className="py-3 pr-4">Categories</th>
                      <th className="py-3 pr-4">Area</th>
                      <th className="py-3 pr-4">Preferred Date</th>
                      <th className="py-3 pr-4">Collection Fee (USD)</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#064E3B]/10">
                    {visibleRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-[#ECFDF5]/40">
                        <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#064E3B]">
                          {req.requestNumber}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/85">
                          {new Date(req.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-medium text-[#064E3B]">
                          {req.items.map((i) => i.categoryName).join(", ")}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/85">
                          {req.areaSnapshot?.areaName} ({req.areaSnapshot?.city})
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/85">
                          {req.preferredDate} • {req.timeSlot}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-[#047857]">
                          {req.finalFee !== undefined ? (
                            <div>
                              <p className="font-bold text-[#047857]">
                                Final: ${req.finalFee.toFixed(2)}
                              </p>
                              <p className="text-[11px] font-normal text-[#065F46]/70">
                                Est: ${req.totalEstimatedFee.toFixed(2)}
                              </p>
                            </div>
                          ) : (
                            <div>
                              <p>Est: ${req.totalEstimatedFee.toFixed(2)}</p>
                              <p className="text-[11px] font-normal text-[#065F46]/70">
                                Final pending
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge
                            variant={STATUS_BADGE_MAP[req.status] ?? "amber"}
                          >
                            {req.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            href={`/dashboard/requests/${req.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#064E3B]/15 px-3 py-1.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <NumberedPagination
                pagination={pagination}
                onPageChange={(nextPage) => {
                  setIsLoading(true);
                  setPage(nextPage);
                }}
                isLoading={isLoading}
                itemLabel="collection requests"
              />
            </>
          )}
        </CardContent>
      </Card>

      <RequestPickupModal
        isOpen={isPickupModalOpen}
        onClose={() => setIsPickupModalOpen(false)}
        onSuccess={() => {
          setIsLoading(true);
          setPage(1);
          setReloadTick((t) => t + 1);
        }}
      />
    </div>
  );
}
