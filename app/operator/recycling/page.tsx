"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Recycle,
  Scale,
  User,
  X,
} from "lucide-react";
import { NumberedPagination } from "@/app/components/ui/NumberedPagination";
import { SearchFilterBar } from "@/app/components/ui/SearchFilterBar";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import {
  INITIAL_PAGINATION,
  useDebouncedValue,
  type PaginationMeta,
} from "@/lib/pagination";
import type { PickupRequestStatus } from "@/lib/pickup-requests-api";
import {
  processCategoryRecycling,
  completeOperatorRecyclingRequest,
  fetchOperatorRecyclingRequests,
  type OperatorRecyclingDetail,
} from "@/lib/recycling-api";
import {
  fetchActiveRecyclingCentersList,
  type RecyclingCenter,
} from "@/lib/recycling-centers-api";

interface RequestFormDraft {
  recycledWeights: Record<string, string>;
  recyclingCenterId: string;
  notes: string;
}

const STATUS_BADGE_MAP: Partial<
  Record<
    PickupRequestStatus,
    "default" | "secondary" | "outline" | "amber" | "blue"
  >
> = {
  PAID: "secondary",
  COMPLETED: "default",
};

const cleanWeight = (value: number): number =>
  Math.round((value + Number.EPSILON) * 1e6) / 1e6;

function validateRecyclableInput(
  raw: string,
  actualCollectedWeightKg: number
): string | null {
  if (raw.trim() === "") {
    return null;
  }

  const recycled = Number(raw);
  if (!Number.isFinite(recycled) || recycled < 0) {
    return "Recyclable kg must be a valid non-negative number.";
  }

  if (recycled > actualCollectedWeightKg) {
    return `Recyclable kg (${recycled} kg) cannot exceed actual collected weight (${actualCollectedWeightKg} kg).`;
  }

  return null;
}

export default function OperatorRecyclingPage() {
  const [requests, setRequests] = useState<OperatorRecyclingDetail[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null
  );

  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState<
    "collectionDate" | "createdAt" | "updatedAt"
  >("collectionDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [centersError, setCentersError] = useState<string | null>(null);
  const [requestDrafts, setRequestDrafts] = useState<
    Record<string, RequestFormDraft>
  >({});
  const [isSavingRecords, setIsSavingRecords] = useState(false);
  const [isConfirmCompleteOpen, setIsConfirmCompleteOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const loadCenters = () => {
      fetchActiveRecyclingCentersList()
        .then((list) => {
          if (!isCancelled) {
            setCenters(list);
            setCentersError(null);
          }
        })
        .catch((error: unknown) => {
          if (!isCancelled) {
            setCentersError(
              error instanceof Error
                ? error.message
                : "Unable to load active recycling centers."
            );
          }
        });
    };

    loadCenters();
    window.addEventListener("focus", loadCenters);

    return () => {
      isCancelled = true;
      window.removeEventListener("focus", loadCenters);
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;

    fetchOperatorRecyclingRequests({
      search: debouncedSearch,
      status: statusFilter,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (isCancelled) return;
        setRequests(data.requests);
        setPagination(data.pagination);
        if (data.pagination.page !== page) {
          setPage(data.pagination.page);
        }
        setErrorMessage(null);
        setSelectedRequestId((prev) => {
          if (prev && data.requests.some((d) => d.request.id === prev)) {
            return prev;
          }
          return data.requests[0]?.request.id ?? null;
        });
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load eligible paid recycling requests."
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
  }, [debouncedSearch, statusFilter, startDate, endDate, page, sortBy, sortOrder]);

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    statusFilter !== "all" ||
    startDate !== "" ||
    endDate !== "" ||
    sortBy !== "collectionDate" ||
    sortOrder !== "desc";

  const handleClearFilters = () => {
    setIsLoading(true);
    setSearchInput("");
    setStatusFilter("all");
    setStartDate("");
    setEndDate("");
    setSortBy("collectionDate");
    setSortOrder("desc");
    setPage(1);
  };

  const selectedDetail =
    requests.find((r) => r.request.id === selectedRequestId) ?? null;

  const getRequestDraft = (requestId: string): RequestFormDraft => {
    return (
      requestDrafts[requestId] ?? {
        recycledWeights: {},
        recyclingCenterId: "",
        notes: "",
      }
    );
  };

  const updateRecyclableInput = (
    requestId: string,
    categoryId: string,
    value: string
  ) => {
    setRequestDrafts((prev) => {
      const current = prev[requestId] ?? {
        recycledWeights: {},
        recyclingCenterId: "",
        notes: "",
      };
      return {
        ...prev,
        [requestId]: {
          ...current,
          recycledWeights: {
            ...current.recycledWeights,
            [categoryId]: value,
          },
        },
      };
    });
  };

  const updateRequestField = (
    requestId: string,
    patch: Partial<Pick<RequestFormDraft, "recyclingCenterId" | "notes">>
  ) => {
    setRequestDrafts((prev) => {
      const current = prev[requestId] ?? {
        recycledWeights: {},
        recyclingCenterId: "",
        notes: "",
      };
      return {
        ...prev,
        [requestId]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const handleSaveRecyclingRecord = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedDetail || isSavingRecords) return;

    setActionError(null);
    setActionSuccess(null);

    const reqId = selectedDetail.request.id;
    const draft = getRequestDraft(reqId);
    const pendingItems = selectedDetail.recyclingRecords.filter(
      (rec) => rec.status === "PENDING"
    );

    if (pendingItems.length === 0) {
      setActionError("All waste categories have already been processed.");
      return;
    }

    const categoriesToSave: Array<{
      categoryId: string;
      categoryName: string;
      recycledWeightKg: number;
      nonRecycledWeightKg: number;
    }> = [];

    for (const rec of pendingItems) {
      const raw = (draft.recycledWeights[rec.categoryId] ?? "").trim();
      if (!raw) continue;

      const err = validateRecyclableInput(raw, rec.actualCollectedWeightKg);
      if (err) {
        setActionError(`${rec.categoryName}: ${err}`);
        return;
      }

      const recycledWeightKg = cleanWeight(Number(raw));
      const nonRecycledWeightKg = cleanWeight(
        rec.actualCollectedWeightKg - recycledWeightKg
      );

      categoriesToSave.push({
        categoryId: rec.categoryId,
        categoryName: rec.categoryName,
        recycledWeightKg,
        nonRecycledWeightKg,
      });
    }

    if (categoriesToSave.length === 0) {
      setActionError(
        "Please enter Recyclable kg for at least one pending category before saving."
      );
      return;
    }

    setIsSavingRecords(true);
    try {
      let latestDetail = selectedDetail;

      for (const item of categoriesToSave) {
        latestDetail = await processCategoryRecycling(reqId, item.categoryId, {
          recycledWeightKg: item.recycledWeightKg,
          nonRecycledWeightKg: item.nonRecycledWeightKg,
          ...(draft.recyclingCenterId
            ? { recyclingCenterId: draft.recyclingCenterId }
            : {}),
          ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
        });
      }

      setRequests((prev) =>
        prev.map((item) => (item.request.id === reqId ? latestDetail : item))
      );

      const savedNames = categoriesToSave.map((c) => c.categoryName).join(", ");
      setActionSuccess(
        `Saved recycling record for ${savedNames} (${latestDetail.summary.processedCategories}/${latestDetail.summary.totalCategories} processed).`
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to save recycling record."
      );
    } finally {
      setIsSavingRecords(false);
    }
  };

  const handleConfirmComplete = async () => {
    if (!selectedDetail || isCompleting) return;
    setIsCompleting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const updatedDetail = await completeOperatorRecyclingRequest(
        selectedDetail.request.id
      );
      setRequests((prev) =>
        prev.map((item) =>
          item.request.id === updatedDetail.request.id ? updatedDetail : item
        )
      );
      setIsConfirmCompleteOpen(false);
      setActionSuccess(
        `Request #${updatedDetail.request.requestNumber} marked as COMPLETED.`
      );
    } catch (error) {
      setIsConfirmCompleteOpen(false);
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to mark request as completed."
      );
    } finally {
      setIsCompleting(false);
    }
  };

  const selectedDraft = selectedDetail
    ? getRequestDraft(selectedDetail.request.id)
    : null;

  const hasAnyPendingValidationError =
    selectedDetail !== null &&
    selectedDraft !== null &&
    selectedDetail.recyclingRecords.some((rec) => {
      if (rec.status !== "PENDING") return false;
      const raw = selectedDraft.recycledWeights[rec.categoryId] ?? "";
      return (
        validateRecyclableInput(raw, rec.actualCollectedWeightKg) !== null
      );
    });

  const hasPendingCategories =
    selectedDetail !== null &&
    selectedDetail.recyclingRecords.some((rec) => rec.status === "PENDING");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:p-6">
        <Badge>Operator Recycling</Badge>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
          Waste Sorting &amp; Recycling Processing
        </h2>
        <p className="mt-1 text-sm text-[#065F46]/80">
          Record recyclable quantities for assigned paid pickups. Non-recyclable
          weight is calculated automatically from the verified collected weight.
        </p>
      </div>

      {/* Feedback Alerts */}
      {actionSuccess && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#047857]/25 bg-white px-4 py-3 text-sm text-[#064E3B] shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
            <span>{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            aria-label="Dismiss success message"
            className="rounded-lg p-1 text-[#065F46]/70 hover:bg-[#ECFDF5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error message"
            className="rounded-lg p-1 text-red-700 hover:bg-red-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <Card>
        <CardContent className="pt-5">
          <SearchFilterBar
            searchValue={searchInput}
            onSearchChange={(val) => {
              setIsLoading(true);
              setSearchInput(val);
              setPage(1);
            }}
            searchPlaceholder="Search request #, customer name, or pickup address..."
            totalResults={pagination.total}
            resultLabel="collection records"
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          >
            <select
              value={statusFilter}
              onChange={(e) => {
                setIsLoading(true);
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by collection status"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Collection Statuses</option>
              <option value="PAID">PAID (Ready for Recycling)</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setIsLoading(true);
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Collection date from"
              title="Collection date from"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            />

            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setIsLoading(true);
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="Collection date to"
              title="Collection date to"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            />

            <select
              value={sortBy}
              onChange={(e) => {
                setIsLoading(true);
                setSortBy(
                  e.target.value as "collectionDate" | "createdAt" | "updatedAt"
                );
                setPage(1);
              }}
              aria-label="Sort collection records by"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="collectionDate">Sort: Collection Date</option>
              <option value="createdAt">Sort: Created Date</option>
              <option value="updatedAt">Sort: Last Updated</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => {
                setIsLoading(true);
                setSortOrder(e.target.value as "asc" | "desc");
                setPage(1);
              }}
              aria-label="Sort direction"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </SearchFilterBar>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16 text-sm text-[#065F46]/80">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
            <span>Loading eligible paid collection requests...</span>
          </CardContent>
        </Card>
      ) : errorMessage ? (
        <Card>
          <CardContent className="flex items-center gap-2.5 py-10 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </CardContent>
        </Card>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
              <Recycle className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#064E3B]">
              No paid requests available for recycling
            </p>
            <p className="mt-1 max-w-md text-xs text-[#065F46]/75">
              Only assigned collection requests with verified{" "}
              <span className="font-semibold">PAID</span> status appear here
              for waste sorting and recycling processing.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Assigned Eligible Requests List */}
          <div className="space-y-3 lg:col-span-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Assigned Requests ({requests.length})
                </CardTitle>
                <CardDescription>
                  Select a request to enter recycling weights.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {requests.map((item) => {
                  const isSelected =
                    item.request.id === selectedDetail?.request.id;
                  return (
                    <button
                      key={item.request.id}
                      type="button"
                      onClick={() => {
                        setSelectedRequestId(item.request.id);
                        setActionError(null);
                      }}
                      className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                        isSelected
                          ? "border-[#047857] bg-[#ECFDF5]/70 ring-1 ring-[#047857]/30"
                          : "border-[#064E3B]/10 bg-white hover:border-[#047857]/40 hover:bg-[#ECFDF5]/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#064E3B]">
                          #{item.request.requestNumber}
                        </span>
                        <Badge
                          variant={
                            STATUS_BADGE_MAP[item.request.status] ?? "outline"
                          }
                        >
                          {item.request.status}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-[#064E3B]">
                        {item.request.customer.name}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#065F46]/80">
                        <span>
                          {item.summary.processedCategories} /{" "}
                          {item.summary.totalCategories} processed
                        </span>
                        <span>
                          {item.request.collection?.totalActualWeightKg ??
                            item.request.actualWeightKg ??
                            0}{" "}
                          kg
                        </span>
                      </div>
                    </button>
                  );
                })}

                <NumberedPagination
                  pagination={pagination}
                  onPageChange={(nextPage) => {
                    setIsLoading(true);
                    setPage(nextPage);
                  }}
                  isLoading={isLoading}
                  itemLabel="collection records"
                />
              </CardContent>
            </Card>
          </div>

          {/* Recycling Summary Workspace */}
          <div className="lg:col-span-8">
            {selectedDetail &&
              selectedDraft &&
              (() => {
                const isCompleted =
                  selectedDetail.request.status === "COMPLETED";
                const totalActualKg = cleanWeight(
                  selectedDetail.recyclingRecords.reduce(
                    (sum, rec) => sum + (rec.actualCollectedWeightKg ?? 0),
                    0
                  ) ||
                    selectedDetail.request.collection?.totalActualWeightKg ||
                    selectedDetail.request.actualWeightKg ||
                    0
                );

                const totalRecyclableKg = cleanWeight(
                  selectedDetail.recyclingRecords.reduce((sum, rec) => {
                    if (rec.status === "PROCESSED") {
                      return sum + (rec.recycledWeightKg ?? 0);
                    }
                    const draftRaw =
                      selectedDraft.recycledWeights[rec.categoryId] ?? "";
                    const parsed = Number(draftRaw);
                    if (
                      draftRaw.trim() !== "" &&
                      Number.isFinite(parsed) &&
                      parsed >= 0 &&
                      parsed <= rec.actualCollectedWeightKg
                    ) {
                      return sum + parsed;
                    }
                    return sum;
                  }, 0)
                );

                const totalNonRecyclableKg = cleanWeight(
                  selectedDetail.recyclingRecords.reduce((sum, rec) => {
                    if (rec.status === "PROCESSED") {
                      return sum + (rec.nonRecycledWeightKg ?? 0);
                    }
                    const draftRaw =
                      selectedDraft.recycledWeights[rec.categoryId] ?? "";
                    const parsed = Number(draftRaw);
                    if (
                      draftRaw.trim() !== "" &&
                      Number.isFinite(parsed) &&
                      parsed >= 0 &&
                      parsed <= rec.actualCollectedWeightKg
                    ) {
                      return sum + (rec.actualCollectedWeightKg - parsed);
                    }
                    return sum;
                  }, 0)
                );

                const recoveryPercent =
                  totalActualKg > 0
                    ? Math.min(
                        100,
                        Math.round((totalRecyclableKg / totalActualKg) * 100)
                      )
                    : 0;

                return (
                  <Card className="overflow-hidden border-[#064E3B]/12 shadow-sm">
                    {/* Polished Header Band */}
                    <div className="border-b border-[#064E3B]/10 bg-gradient-to-r from-[#ECFDF5]/85 via-white to-[#ECFDF5]/45 px-5 py-5 sm:px-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#064E3B]/8 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-[#065F46] uppercase">
                            <Recycle className="h-3 w-3 text-[#047857]" />
                            <span>Recycling Summary</span>
                          </div>
                          <h3 className="mt-2 font-mono text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
                            {selectedDetail.request.requestNumber}
                          </h3>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#065F46]/80 sm:text-sm">
                            <span className="font-semibold text-[#064E3B]">
                              {selectedDetail.request.customer.name}
                            </span>
                            <span className="text-[#065F46]/40">•</span>
                            <span>
                              {selectedDetail.request.areaSnapshot.areaName}
                              {selectedDetail.request.areaSnapshot.city
                                ? `, ${selectedDetail.request.areaSnapshot.city}`
                                : ""}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#064E3B]/12 bg-white px-3 py-1 text-xs font-semibold text-[#065F46]">
                            <Layers className="h-3.5 w-3.5 text-[#047857]" />
                            <span>
                              {selectedDetail.summary.processedCategories}/
                              {selectedDetail.summary.totalCategories} processed
                            </span>
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                              isCompleted
                                ? "bg-[#064E3B] text-white shadow-xs"
                                : "border border-[#047857]/25 bg-[#ECFDF5] text-[#047857]"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <span className="h-2 w-2 rounded-full bg-[#047857]" />
                            )}
                            <span>{isCompleted ? "Completed" : "Paid"}</span>
                          </span>
                        </div>
                      </div>

                      {/* 4-Metric KPI Strip */}
                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-[#064E3B]/10 bg-white/90 px-3.5 py-2.5">
                          <p className="text-[11px] font-medium text-[#065F46]/70">
                            Actual Collected
                          </p>
                          <p className="mt-0.5 text-base font-bold text-[#064E3B] tabular-nums">
                            {totalActualKg} kg
                          </p>
                        </div>

                        <div className="rounded-xl border border-emerald-200/80 bg-[#ECFDF5]/70 px-3.5 py-2.5">
                          <p className="text-[11px] font-medium text-[#047857]">
                            Recyclable
                          </p>
                          <p className="mt-0.5 text-base font-bold text-[#047857] tabular-nums">
                            {totalRecyclableKg} kg
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#064E3B]/10 bg-white/90 px-3.5 py-2.5">
                          <p className="text-[11px] font-medium text-[#065F46]/70">
                            Non-Recyclable
                          </p>
                          <p className="mt-0.5 text-base font-bold text-[#064E3B] tabular-nums">
                            {totalNonRecyclableKg} kg
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#064E3B]/10 bg-white/90 px-3.5 py-2.5">
                          <div className="flex items-center justify-between text-[11px] font-medium text-[#065F46]/70">
                            <span>Recovery Rate</span>
                            <span className="font-bold text-[#047857]">
                              {recoveryPercent}%
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#064E3B]/10">
                            <div
                              className="h-full rounded-full bg-[#047857] transition-all duration-300"
                              style={{ width: `${recoveryPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <CardContent className="space-y-6 p-5 sm:p-6">
                      {/* Structured Customer & Collection Info Grid */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-[#064E3B]/10 bg-[#F8FCF9] p-4">
                          <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#065F46]/75 uppercase">
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                              <User className="h-3.5 w-3.5" />
                            </span>
                            <span>Customer Information</span>
                          </div>
                          <p className="mt-3 text-sm font-bold text-[#064E3B]">
                            {selectedDetail.request.customer.name}
                          </p>
                          <div className="mt-2 space-y-1.5 text-xs text-[#065F46]">
                            <p className="flex items-center gap-2">
                              <Mail className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                              <span className="truncate">
                                {selectedDetail.request.customer.email}
                              </span>
                            </p>
                            {selectedDetail.request.customer.phone && (
                              <p className="flex items-center gap-2">
                                <Phone className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                                <span>
                                  {selectedDetail.request.customer.phone}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-[#064E3B]/10 bg-[#F8FCF9] p-4">
                          <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#065F46]/75 uppercase">
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                              <MapPin className="h-3.5 w-3.5" />
                            </span>
                            <span>Collection Summary</span>
                          </div>
                          <p className="mt-3 text-sm font-bold text-[#064E3B]">
                            {selectedDetail.request.areaSnapshot.areaName}
                            {selectedDetail.request.areaSnapshot.city
                              ? ` (${selectedDetail.request.areaSnapshot.city})`
                              : ""}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#065F46]">
                            {selectedDetail.request.pickupAddress}
                          </p>
                          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#047857] ring-1 ring-[#064E3B]/10">
                            <Scale className="h-3.5 w-3.5" />
                            <span>Total Collected: {totalActualKg} kg</span>
                          </div>
                        </div>
                      </div>

                      {/* Recycling Form & Breakdown */}
                      <form
                        onSubmit={handleSaveRecyclingRecord}
                        className="space-y-5"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-bold text-[#064E3B]">
                              Category Breakdown
                            </h4>
                            <p className="text-xs text-[#065F46]/75">
                              {hasPendingCategories
                                ? "Enter recyclable weight per pending category; non-recyclable weight updates automatically."
                                : "Verified category-wise sorting and recovery breakdown."}
                            </p>
                          </div>
                        </div>

                        {/* Category Cards */}
                        <div className="space-y-3">
                          {selectedDetail.recyclingRecords.map((rec) => {
                            const isProcessed = rec.status === "PROCESSED";
                            const rawInput =
                              selectedDraft.recycledWeights[rec.categoryId] ??
                              "";
                            const rowError = !isProcessed
                              ? validateRecyclableInput(
                                  rawInput,
                                  rec.actualCollectedWeightKg
                                )
                              : null;

                            let nonRecycledValue: number | null = null;
                            let nonRecycledDisplay = "—";
                            if (isProcessed) {
                              nonRecycledValue = rec.nonRecycledWeightKg ?? 0;
                              nonRecycledDisplay = `${nonRecycledValue} kg`;
                            } else if (
                              rawInput.trim() !== "" &&
                              rowError === null
                            ) {
                              nonRecycledValue = cleanWeight(
                                rec.actualCollectedWeightKg - Number(rawInput)
                              );
                              nonRecycledDisplay = `${nonRecycledValue} kg`;
                            }

                            const recycledNum = isProcessed
                              ? (rec.recycledWeightKg ?? 0)
                              : rawInput.trim() !== "" && rowError === null
                                ? Number(rawInput)
                                : 0;
                            const rowRecoveryPct =
                              rec.actualCollectedWeightKg > 0
                                ? Math.min(
                                    100,
                                    Math.round(
                                      (recycledNum /
                                        rec.actualCollectedWeightKg) *
                                        100
                                    )
                                  )
                                : 0;

                            return (
                              <div
                                key={rec.categoryId}
                                className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                                  isProcessed
                                    ? "border-[#064E3B]/12 bg-white"
                                    : "border-[#047857]/25 bg-[#ECFDF5]/20"
                                }`}
                              >
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                  {/* Left: Category Identity + Meta */}
                                  <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h5 className="text-sm font-bold text-[#064E3B]">
                                        {rec.categoryName}
                                      </h5>
                                      <Badge
                                        variant={
                                          isProcessed ? "default" : "amber"
                                        }
                                      >
                                        {rec.status}
                                      </Badge>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#065F46]/85">
                                      <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-0.5 font-semibold text-[#064E3B]">
                                        <Scale className="h-3 w-3 text-[#047857]" />
                                        {rec.actualCollectedWeightKg} kg
                                        collected
                                      </span>

                                      {isProcessed && rec.recyclingCenterName && (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-[#F8FCF9] px-2 py-0.5 text-[#065F46] ring-1 ring-[#064E3B]/10">
                                          <Building2 className="h-3 w-3 text-[#047857]" />
                                          {rec.recyclingCenterName}
                                        </span>
                                      )}
                                    </div>

                                    {isProcessed && rec.notes && (
                                      <p className="flex items-start gap-1.5 text-xs text-[#065F46]/80">
                                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" />
                                        <span>{rec.notes}</span>
                                      </p>
                                    )}
                                  </div>

                                  {/* Right: Structured Recyclable & Non-recyclable Metric Boxes */}
                                  <div className="grid grid-cols-2 gap-3 sm:flex sm:items-stretch sm:gap-3">
                                    <div className="rounded-xl border border-emerald-200/80 bg-[#ECFDF5]/60 px-3.5 py-2 sm:min-w-[132px]">
                                      <label className="block text-[11px] font-semibold text-[#047857]">
                                        Recyclable kg
                                      </label>
                                      {isProcessed ? (
                                        <p className="mt-1 text-base font-bold text-[#047857] tabular-nums">
                                          {rec.recycledWeightKg} kg
                                        </p>
                                      ) : (
                                        <div className="mt-1 flex items-center gap-1.5">
                                          <input
                                            type="number"
                                            step="any"
                                            min="0"
                                            max={rec.actualCollectedWeightKg}
                                            value={rawInput}
                                            onChange={(e) =>
                                              updateRecyclableInput(
                                                selectedDetail.request.id,
                                                rec.categoryId,
                                                e.target.value
                                              )
                                            }
                                            placeholder="0.0"
                                            aria-label={`Recyclable kg for ${rec.categoryName}`}
                                            className="w-24 rounded-lg border border-[#064E3B]/20 bg-white px-2.5 py-1.5 text-sm font-bold text-[#064E3B] focus:border-[#047857] focus:outline-none"
                                          />
                                          <span className="text-xs font-semibold text-[#065F46]/70">
                                            kg
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    <div className="rounded-xl border border-[#064E3B]/10 bg-[#F8FCF9] px-3.5 py-2 sm:min-w-[132px]">
                                      <span className="block text-[11px] font-semibold text-[#065F46]/75">
                                        Non-recyclable kg
                                      </span>
                                      <p className="mt-1 text-base font-bold text-[#064E3B] tabular-nums">
                                        {nonRecycledDisplay}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Subtle per-category recovery bar */}
                                {(isProcessed ||
                                  (rawInput.trim() !== "" &&
                                    rowError === null)) && (
                                  <div className="mt-3.5 flex items-center gap-3 border-t border-[#064E3B]/8 pt-3">
                                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#064E3B]/10">
                                      <div
                                        className="h-full rounded-full bg-[#047857] transition-all duration-300"
                                        style={{
                                          width: `${rowRecoveryPct}%`,
                                        }}
                                      />
                                    </div>
                                    <span className="text-[11px] font-semibold text-[#047857] tabular-nums">
                                      {rowRecoveryPct}% recycled
                                    </span>
                                  </div>
                                )}

                                {rowError && (
                                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                                    <span>{rowError}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Processing Notes & Active Recycling Center Selector (when pending items exist) */}
                        {hasPendingCategories && (
                          <div className="space-y-4 rounded-2xl border border-[#064E3B]/10 bg-[#F8FCF9] p-4 sm:p-5">
                            <div>
                              <label className="block text-xs font-semibold text-[#064E3B]">
                                Processing notes
                              </label>
                              <textarea
                                rows={3}
                                value={selectedDraft.notes}
                                onChange={(e) =>
                                  updateRequestField(
                                    selectedDetail.request.id,
                                    {
                                      notes: e.target.value,
                                    }
                                  )
                                }
                                placeholder="Sorted for local recovery and reuse."
                                className="mt-1.5 w-full rounded-xl border border-[#064E3B]/18 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] placeholder:text-[#065F46]/45 focus:border-[#047857] focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-[#064E3B]">
                                Recycling center
                              </label>
                              <select
                                value={selectedDraft.recyclingCenterId}
                                onChange={(e) =>
                                  updateRequestField(
                                    selectedDetail.request.id,
                                    {
                                      recyclingCenterId: e.target.value,
                                    }
                                  )
                                }
                                aria-label="Recycling center"
                                className="mt-1.5 w-full rounded-xl border border-[#064E3B]/18 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                              >
                                <option value="">
                                  {centers.length === 0
                                    ? "No active recycling centers available (Optional)"
                                    : "Select a recycling center (Optional)"}
                                </option>
                                {centers.map((center) => (
                                  <option key={center.id} value={center.id}>
                                    {center.name}
                                    {center.city ? ` (${center.city})` : ""}
                                  </option>
                                ))}
                              </select>
                              {centersError ? (
                                <p className="mt-1.5 text-xs text-red-700">
                                  {centersError}
                                </p>
                              ) : centers.length === 0 ? (
                                <p className="mt-1.5 text-xs text-[#065F46]/75">
                                  No active recycling centers found. Activate a
                                  center in Admin → Recycling Centers to select
                                  one here.
                                </p>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                              <button
                                type="submit"
                                disabled={
                                  isSavingRecords ||
                                  hasAnyPendingValidationError
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isSavingRecords ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4 stroke-[2.5]" />
                                )}
                                <span>
                                  {isSavingRecords
                                    ? "Saving..."
                                    : "Save recycling record"}
                                </span>
                              </button>

                              {selectedDetail.summary.allProcessed &&
                                selectedDetail.request.status !==
                                  "COMPLETED" && (
                                  <button
                                    type="button"
                                    disabled={isCompleting}
                                    onClick={() =>
                                      setIsConfirmCompleteOpen(true)
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#064E3B] disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>Mark as Completed</span>
                                  </button>
                                )}
                            </div>
                          </div>
                        )}

                        {/* Completion Bar once all categories are PROCESSED */}
                        {!hasPendingCategories && !isCompleted && (
                          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#064E3B]/15 bg-[#ECFDF5]/60 p-4 sm:flex-row sm:items-center">
                            <div className="text-xs text-[#065F46]">
                              <p className="font-bold text-[#064E3B]">
                                All Categories Processed
                              </p>
                              <p className="mt-0.5">
                                Every waste category in this request has status
                                PROCESSED. You can now mark this request as
                                COMPLETED.
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={
                                !selectedDetail.summary.allProcessed ||
                                isCompleting
                              }
                              onClick={() => setIsConfirmCompleteOpen(true)}
                              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Mark as Completed</span>
                            </button>
                          </div>
                        )}

                        {isCompleted && (
                          <div className="flex items-center gap-3 rounded-2xl border border-[#047857]/20 bg-[#ECFDF5]/65 px-4 py-3 text-xs text-[#064E3B]">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
                            <p className="font-medium">
                              All categories have been sorted, recorded, and
                              marked <span className="font-bold">COMPLETED</span>.
                            </p>
                          </div>
                        )}
                      </form>
                    </CardContent>
                  </Card>
                );
              })()}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Request Completion */}
      {isConfirmCompleteOpen && selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#064E3B]">
              Mark Request as Completed
            </h3>
            <p className="mt-2 text-sm text-[#065F46]/90">
              All {selectedDetail.summary.totalCategories} categories for
              request{" "}
              <span className="font-mono font-bold">
                #{selectedDetail.request.requestNumber}
              </span>{" "}
              have been processed. Confirm completion to update the request
              status to <span className="font-semibold">COMPLETED</span>?
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsConfirmCompleteOpen(false)}
                disabled={isCompleting}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmComplete()}
                disabled={isCompleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
              >
                {isCompleting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {isCompleting ? "Completing..." : "Confirm Completion"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
