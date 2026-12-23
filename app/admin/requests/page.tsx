"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Tags,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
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
import { RequestTimeline } from "@/app/components/pickup/RequestTimeline";
import { fetchActiveAreas, type ServiceArea } from "@/lib/areas-api";
import {
  fetchActiveOperatorOptions,
  type OperatorOption,
} from "@/lib/operators-api";
import {
  INITIAL_PAGINATION,
  useDebouncedValue,
} from "@/lib/pagination";
import {
  approveAdminPickupRequest,
  deleteAdminPickupRequest,
  fetchAdminPickupRequestById,
  fetchAdminPickupRequests,
  reassignAdminPickupRequest,
  rejectAdminPickupRequest,
  type AdminRequestsPagination,
  type PickupRequestRecord,
  type PickupRequestStatus,
} from "@/lib/pickup-requests-api";

type ConfirmAction =
  | { type: "approve"; operatorId: string; operatorName: string }
  | { type: "reassign"; operatorId: string; operatorName: string }
  | { type: "reject"; reason: string }
  | { type: "delete"; request: PickupRequestRecord };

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

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<PickupRequestRecord[]>([]);
  const [pagination, setPagination] =
    useState<AdminRequestsPagination>(INITIAL_PAGINATION);

  // Backend query parameters
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [operatorFilter, setOperatorFilter] = useState("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Active operators & areas for filtering and assignment
  const [activeOperators, setActiveOperators] = useState<OperatorOption[]>([]);
  const [activeAreas, setActiveAreas] = useState<ServiceArea[]>([]);

  // Details & Management Modal
  const [viewingRequest, setViewingRequest] =
    useState<PickupRequestRecord | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  // Confirmation Modal
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null
  );

  // Load active operators and areas once
  useEffect(() => {
    let isCancelled = false;
    Promise.all([
      fetchActiveOperatorOptions().catch(() => [] as OperatorOption[]),
      fetchActiveAreas().catch(() => [] as ServiceArea[]),
    ]).then(([ops, areas]) => {
      if (!isCancelled) {
        setActiveOperators(ops);
        setActiveAreas(areas);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchAdminPickupRequests({
        search: debouncedSearch,
        status: statusFilter,
        paymentStatus: paymentFilter,
        operatorId: operatorFilter,
        areaId: areaFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        limit: 10,
        sortBy,
        sortOrder,
      });
      setRequests(data.requests);
      setPagination(data.pagination);
      if (data.pagination.page !== page) {
        setPage(data.pagination.page);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load collection requests."
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    debouncedSearch,
    statusFilter,
    paymentFilter,
    operatorFilter,
    areaFilter,
    startDate,
    endDate,
    page,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    let isCancelled = false;

    fetchAdminPickupRequests({
      search: debouncedSearch,
      status: statusFilter,
      paymentStatus: paymentFilter,
      operatorId: operatorFilter,
      areaId: areaFilter,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page,
      limit: 10,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (!isCancelled) {
          setRequests(data.requests);
          setPagination(data.pagination);
          setErrorMessage(null);
          if (data.pagination.page !== page) {
            setPage(data.pagination.page);
          }
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load collection requests."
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
  }, [
    debouncedSearch,
    statusFilter,
    paymentFilter,
    operatorFilter,
    areaFilter,
    startDate,
    endDate,
    page,
    sortBy,
    sortOrder,
  ]);

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    statusFilter !== "all" ||
    paymentFilter !== "all" ||
    operatorFilter !== "all" ||
    areaFilter !== "all" ||
    startDate !== "" ||
    endDate !== "" ||
    sortBy !== "createdAt" ||
    sortOrder !== "desc";

  const handleClearFilters = () => {
    setIsLoading(true);
    setSearchInput("");
    setStatusFilter("all");
    setPaymentFilter("all");
    setOperatorFilter("all");
    setAreaFilter("all");
    setStartDate("");
    setEndDate("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const openDetailsModal = async (req: PickupRequestRecord) => {
    setViewingRequest(req);
    setSelectedOperatorId(req.operatorId ?? "");
    setRejectReason("");
    setModalError(null);
    setIsLoadingDetail(true);

    try {
      const fresh = await fetchAdminPickupRequestById(req.id);
      setViewingRequest(fresh);
      setSelectedOperatorId(fresh.operatorId ?? "");
    } catch {
      // Keep row data if detail refresh fails
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const requestApproveConfirm = () => {
    setModalError(null);
    const operator = activeOperators.find((o) => o.id === selectedOperatorId);
    if (!operator) {
      setModalError("Please select an active operator before approving.");
      return;
    }
    setConfirmAction({
      type: "approve",
      operatorId: operator.id,
      operatorName: operator.name,
    });
  };

  const requestReassignConfirm = () => {
    setModalError(null);
    const operator = activeOperators.find((o) => o.id === selectedOperatorId);
    if (!operator) {
      setModalError("Please select another active operator to reassign.");
      return;
    }
    if (operator.id === viewingRequest?.operatorId) {
      setModalError(
        `Operator "${operator.name}" is already assigned to this request.`
      );
      return;
    }
    setConfirmAction({
      type: "reassign",
      operatorId: operator.id,
      operatorName: operator.name,
    });
  };

  const requestRejectConfirm = () => {
    setModalError(null);
    if (rejectReason.trim().length < 3) {
      setModalError("Rejection reason is mandatory (at least 3 characters).");
      return;
    }
    setConfirmAction({
      type: "reject",
      reason: rejectReason.trim(),
    });
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setIsMutating(true);
    setModalError(null);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (confirmAction.type === "delete") {
        await deleteAdminPickupRequest(confirmAction.request.id);
        setSuccessMessage(
          `Request ${confirmAction.request.requestNumber} was deleted.`
        );
        if (viewingRequest?.id === confirmAction.request.id) {
          setViewingRequest(null);
        }
        setConfirmAction(null);
        await loadRequests();
        return;
      }

      if (!viewingRequest) return;

      let updated: PickupRequestRecord;
      if (confirmAction.type === "approve") {
        updated = await approveAdminPickupRequest(
          viewingRequest.id,
          confirmAction.operatorId
        );
        setSuccessMessage(
          `Request ${updated.requestNumber} approved and assigned to ${confirmAction.operatorName}.`
        );
      } else if (confirmAction.type === "reassign") {
        updated = await reassignAdminPickupRequest(
          viewingRequest.id,
          confirmAction.operatorId
        );
        setSuccessMessage(
          `Request ${updated.requestNumber} reassigned to ${confirmAction.operatorName}.`
        );
      } else {
        updated = await rejectAdminPickupRequest(
          viewingRequest.id,
          confirmAction.reason
        );
        setSuccessMessage(`Request ${updated.requestNumber} has been rejected.`);
      }

      setViewingRequest(updated);
      setSelectedOperatorId(updated.operatorId ?? "");
      setRejectReason("");
      setConfirmAction(null);
      await loadRequests();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Action failed. Try again.";
      if (confirmAction.type === "delete") {
        setErrorMessage(msg);
      } else {
        setModalError(msg);
      }
      setConfirmAction(null);
    } finally {
      setIsMutating(false);
    }
  };

  const canApprove = viewingRequest?.status === "REQUESTED";
  const canReassign =
    viewingRequest !== null &&
    ["APPROVED", "ASSIGNED", "SCHEDULED"].includes(viewingRequest.status);
  const canReject =
    viewingRequest !== null &&
    ["REQUESTED", "APPROVED", "ASSIGNED", "SCHEDULED"].includes(
      viewingRequest.status
    );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Admin Dispatch</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Manage Collection Requests
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Search, filter, approve, assign or reassign operators, reject
            requests, and inspect full customer pickup details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRequests()}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#064E3B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Feedback Alerts */}
      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#047857]/25 bg-white px-4 py-3 text-sm text-[#064E3B] shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss message"
            className="rounded-lg p-1 text-[#065F46]/70 hover:bg-[#ECFDF5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-red-700 hover:bg-red-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search, Filters, Sort & Requests Table */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle>Collection Requests</CardTitle>
              <CardDescription>
                Search by Request ID, customer name, email, phone, pickup
                address, assigned operator, or status.
              </CardDescription>
            </div>
          </div>

          <SearchFilterBar
            searchValue={searchInput}
            onSearchChange={(val) => {
              setIsLoading(true);
              setSearchInput(val);
              setPage(1);
            }}
            searchPlaceholder="Search request #, customer, phone, address, operator, status..."
            totalResults={pagination.total}
            resultLabel="requests"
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
              aria-label="Filter by request status"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Request Statuses</option>
              <option value="REQUESTED">REQUESTED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="COLLECTED">COLLECTED</option>
              <option value="AWAITING_PAYMENT">AWAITING_PAYMENT</option>
              <option value="PAID">PAID</option>
              <option value="RECYCLING">RECYCLING</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>

            <select
              value={operatorFilter}
              onChange={(e) => {
                setIsLoading(true);
                setOperatorFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by assigned operator"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Operators</option>
              <option value="unassigned">Unassigned Only</option>
              {activeOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  Operator: {op.name}
                </option>
              ))}
            </select>

            <select
              value={areaFilter}
              onChange={(e) => {
                setIsLoading(true);
                setAreaFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by service area"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Service Areas</option>
              {activeAreas.map((area) => (
                <option key={area.id} value={area.id}>
                  Area: {area.name}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => {
                setIsLoading(true);
                setPaymentFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by payment status"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Payment Statuses</option>
              <option value="UNPAID">UNPAID</option>
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
              <option value="FAILED">FAILED</option>
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setIsLoading(true);
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Pickup date from"
              title="Pickup date from"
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
              aria-label="Pickup date to"
              title="Pickup date to"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            />

            <select
              value={sortBy}
              onChange={(e) => {
                setIsLoading(true);
                setSortBy(e.target.value);
                setPage(1);
              }}
              aria-label="Sort by field"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="createdAt">Sort: Created Date</option>
              <option value="preferredDate">Sort: Pickup Date</option>
              <option value="status">Sort: Request Status</option>
              <option value="totalEstimatedFee">Sort: Estimated Fee</option>
              <option value="totalEstimatedWeightKg">Sort: Weight (kg)</option>
              <option value="requestNumber">Sort: Request Number</option>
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
        </CardHeader>

        <CardContent className="space-y-4">
          {isLoading ? (
            <TableRowsSkeleton rows={5} cols={7} />
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <ClipboardList className="h-9 w-9 text-[#047857]" />
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No collection requests match your filters
              </p>
              <p className="mt-1 text-xs text-[#065F46]/75">
                Try clearing your search query or adjusting the status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#064E3B]/10">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#064E3B]/10 bg-[#ECFDF5]/60 text-[11px] font-semibold tracking-wider text-[#065F46]/80 uppercase">
                    <th className="px-4 py-3.5">Request</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Materials &amp; Pickup</th>
                    <th className="px-4 py-3.5">Operator</th>
                    <th className="px-4 py-3.5">Fee &amp; Payment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/10 bg-white">
                  {requests.map((req) => {
                    const customerInitials = (req.customer?.name ?? "C")
                      .split(" ")
                      .filter(Boolean)
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr
                        key={req.id}
                        className="align-middle transition-colors hover:bg-[#ECFDF5]/35"
                      >
                        {/* Request # & Created Date */}
                        <td className="px-4 py-4">
                          <p className="font-mono text-xs font-bold text-[#064E3B]">
                            {req.requestNumber}
                          </p>
                          <p className="mt-1 text-[11px] text-[#065F46]/70">
                            {new Date(req.createdAt).toLocaleDateString()}
                          </p>
                        </td>

                        {/* Customer */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[11px] font-bold text-[#047857] ring-1 ring-[#047857]/20">
                              {customerInitials}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#064E3B]">
                                {req.customer?.name}
                              </p>
                              <p className="truncate text-[11px] text-[#065F46]/75">
                                {req.customer?.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Materials & Pickup Info */}
                        <td className="px-4 py-4 text-xs">
                          <p className="font-semibold text-[#064E3B]">
                            {req.items.map((i) => i.categoryName).join(", ")}
                            <span className="ml-1.5 font-normal text-[#047857]">
                              ({req.totalEstimatedWeightKg} kg)
                            </span>
                          </p>
                          <p className="mt-1 text-[11px] text-[#065F46]/80">
                            {req.areaSnapshot?.areaName} • {req.preferredDate}
                          </p>
                        </td>

                        {/* Assigned Operator */}
                        <td className="px-4 py-4 text-xs">
                          {req.assignedOperator ? (
                            <div className="inline-flex flex-col">
                              <span className="font-semibold text-[#064E3B]">
                                {req.assignedOperator.name}
                              </span>
                              <span className="text-[11px] text-[#065F46]/70">
                                {req.assignedOperator.phone ||
                                  req.assignedOperator.email}
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                              Unassigned
                            </span>
                          )}
                        </td>

                        {/* Fee & Payment */}
                        <td className="px-4 py-4">
                          <p className="text-sm font-bold text-[#064E3B]">
                            ${req.totalEstimatedFee.toFixed(2)}
                          </p>
                          <div className="mt-1">
                            <Badge
                              variant={
                                req.paymentStatus === "PAID"
                                  ? "default"
                                  : "outline"
                              }
                            >
                              {req.paymentStatus}
                            </Badge>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-4">
                          <Badge
                            variant={STATUS_BADGE_MAP[req.status] ?? "outline"}
                          >
                            {req.status}
                          </Badge>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void openDetailsModal(req)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#064E3B] shadow-2xs transition-colors hover:bg-[#ECFDF5]"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#047857]" />
                              <span>Manage</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({
                                  type: "delete",
                                  request: req,
                                })
                              }
                              title="Delete request"
                              className="rounded-xl border border-red-200 bg-white p-1.5 text-red-600 transition-colors hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Numbered Backend Pagination Bar */}
          <NumberedPagination
            pagination={pagination}
            onPageChange={(nextPage) => {
              setIsLoading(true);
              setPage(nextPage);
            }}
            isLoading={isLoading}
            itemLabel="collection requests"
          />
        </CardContent>
      </Card>

      {/* Request Details & Management Modal */}
      {viewingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#064E3B]/15 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-[#064E3B]/10 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>#{viewingRequest.requestNumber}</Badge>
                  <Badge
                    variant={
                      STATUS_BADGE_MAP[viewingRequest.status] ?? "outline"
                    }
                  >
                    {viewingRequest.status}
                  </Badge>
                  <Badge
                    variant={
                      viewingRequest.paymentStatus === "PAID"
                        ? "default"
                        : "outline"
                    }
                  >
                    {viewingRequest.paymentStatus}
                  </Badge>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-[#064E3B]">
                  Collection Request Details
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setViewingRequest(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#065F46] hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {isLoadingDetail && (
                <div className="flex items-center gap-2 text-xs text-[#047857]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Refreshing latest request details...</span>
                </div>
              )}

              {modalError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Visual Horizontal Request Timeline */}
              <RequestTimeline request={viewingRequest} />

              {/* Customer & Pickup Information */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                  <h4 className="font-bold tracking-wider text-[#064E3B] uppercase">
                    Customer Details
                  </h4>
                  <p className="mt-2 text-sm font-bold text-[#064E3B]">
                    {viewingRequest.customer.name}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[#065F46]">
                    <Mail className="h-3.5 w-3.5 text-[#047857]" />
                    <span>{viewingRequest.customer.email}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[#065F46]">
                    <Phone className="h-3.5 w-3.5 text-[#047857]" />
                    <span>{viewingRequest.customer.phone || "Not provided"}</span>
                  </p>
                  <p className="mt-2 text-[11px] text-[#065F46]/75">
                    Created: {new Date(viewingRequest.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                  <h4 className="font-bold tracking-wider text-[#064E3B] uppercase">
                    Pickup Information
                  </h4>
                  <p className="mt-2 flex items-center gap-1.5 font-semibold text-[#064E3B]">
                    <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                    <span>
                      {viewingRequest.areaSnapshot.areaName} (
                      {viewingRequest.areaSnapshot.city})
                    </span>
                  </p>
                  <p className="mt-1 text-[#065F46]">
                    {viewingRequest.pickupAddress}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[#065F46]">
                    <Calendar className="h-3.5 w-3.5 text-[#047857]" />
                    <span>{viewingRequest.preferredDate}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[#065F46]">
                    <Clock className="h-3.5 w-3.5 text-[#047857]" />
                    <span>{viewingRequest.timeSlot}</span>
                  </p>
                </div>
              </div>

              {viewingRequest.instructions && (
                <div className="rounded-xl border border-[#064E3B]/10 bg-white px-4 py-3 text-xs text-[#065F46]">
                  <span className="font-bold text-[#064E3B]">
                    Customer Instructions:
                  </span>{" "}
                  {viewingRequest.instructions}
                </div>
              )}

              {/* Rejection Banner if Rejected */}
              {viewingRequest.status === "REJECTED" &&
                viewingRequest.rejectionReason && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                    <p className="font-bold">Rejection Reason</p>
                    <p className="mt-1">{viewingRequest.rejectionReason}</p>
                    {viewingRequest.rejectedBy && (
                      <p className="mt-1.5 text-[11px] text-red-700/80">
                        Rejected by {viewingRequest.rejectedBy.name} on{" "}
                        {new Date(
                          viewingRequest.rejectedBy.at
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}

              {/* Selected Waste Categories & Saved Price Snapshots */}
              <div>
                <h4 className="mb-2 text-xs font-bold tracking-wider text-[#065F46]/75 uppercase">
                  Waste Categories &amp; Saved Price Snapshots
                </h4>
                <div className="divide-y divide-[#064E3B]/10 rounded-xl border border-[#064E3B]/10">
                  {viewingRequest.items.map((item) => {
                    const img = item.wasteImageUrl || item.categoryImage;
                    return (
                      <div
                        key={item.categoryId}
                        className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          {img ? (
                            <img
                              src={img}
                              alt={item.categoryName}
                              className="h-12 w-12 rounded-lg object-cover ring-1 ring-[#064E3B]/10"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                              <Tags className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-[#064E3B]">
                              {item.categoryName}
                            </p>
                            <p className="text-xs text-[#065F46]/80">
                              {item.estimatedWeightKg} kg × ${item.pricePerKg}/kg
                            </p>
                            {item.description && (
                              <p className="text-[11px] text-[#065F46]/75">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <p className="text-sm font-bold text-[#064E3B]">
                          ${item.estimatedFee.toFixed(2)}
                        </p>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between bg-[#ECFDF5]/60 p-3.5">
                    <span className="text-xs font-semibold text-[#065F46]">
                      Total Estimated Fee (
                      {viewingRequest.totalEstimatedWeightKg} kg)
                    </span>
                    <span className="text-base font-bold text-[#047857]">
                      ${viewingRequest.totalEstimatedFee.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Assigned Operator & Admin Actions */}
              <div className="space-y-4 rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/35 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold tracking-wider text-[#064E3B] uppercase">
                      Assigned Operator
                    </h4>
                    <p className="mt-1 text-sm font-semibold text-[#064E3B]">
                      {viewingRequest.assignedOperator
                        ? `${viewingRequest.assignedOperator.name} (${viewingRequest.assignedOperator.email})`
                        : "No operator assigned yet"}
                    </p>
                  </div>
                  {viewingRequest.approvedBy && (
                    <p className="text-[11px] text-[#065F46]/75">
                      Approved by {viewingRequest.approvedBy.name}
                    </p>
                  )}
                </div>

                {(canApprove || canReassign) && (
                  <div className="flex flex-col gap-2.5 border-t border-[#064E3B]/10 pt-3 sm:flex-row sm:items-center">
                    <select
                      value={selectedOperatorId}
                      onChange={(e) => setSelectedOperatorId(e.target.value)}
                      className="flex-1 rounded-xl border border-[#064E3B]/20 bg-white px-3 py-2 text-xs font-medium text-[#064E3B] focus:border-[#047857] focus:outline-none"
                    >
                      <option value="">
                        {activeOperators.length === 0
                          ? "No active operators available"
                          : "Select an active operator..."}
                      </option>
                      {activeOperators.map((op) => (
                        <option key={op.id} value={op.id}>
                          {op.name} ({op.phone || op.email})
                        </option>
                      ))}
                    </select>

                    {canApprove && (
                      <button
                        type="button"
                        onClick={requestApproveConfirm}
                        disabled={isMutating}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Approve &amp; Assign</span>
                      </button>
                    )}

                    {canReassign && (
                      <button
                        type="button"
                        onClick={requestReassignConfirm}
                        disabled={isMutating}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Reassign Operator</span>
                      </button>
                    )}
                  </div>
                )}

                {canReject && (
                  <div className="space-y-2 border-t border-[#064E3B]/10 pt-3">
                    <label className="block text-xs font-semibold text-[#064E3B]">
                      Reject Request (Mandatory Reason)
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Explain why this request cannot be fulfilled..."
                        className="flex-1 rounded-xl border border-[#064E3B]/20 bg-white px-3 py-2 text-xs text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={requestRejectConfirm}
                        disabled={isMutating}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject Request</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Waste Sorting & Recycling Records */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold tracking-wider text-[#065F46]/75 uppercase">
                    Waste Sorting &amp; Recycling Records
                  </h4>
                  <Badge variant={STATUS_BADGE_MAP[viewingRequest.status] ?? "outline"}>
                    Overall: {viewingRequest.status}
                  </Badge>
                </div>

                {Array.isArray(viewingRequest.recyclingRecords) &&
                viewingRequest.recyclingRecords.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-[#064E3B]/10">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="bg-[#ECFDF5]/60 text-[11px] font-bold text-[#064E3B] uppercase">
                        <tr>
                          <th className="px-3.5 py-2.5">Category</th>
                          <th className="px-3.5 py-2.5 text-right">Actual (kg)</th>
                          <th className="px-3.5 py-2.5 text-right">Recyclable (kg)</th>
                          <th className="px-3.5 py-2.5 text-right">Non-Recyclable (kg)</th>
                          <th className="px-3.5 py-2.5">Recycling Center</th>
                          <th className="px-3.5 py-2.5">Notes</th>
                          <th className="px-3.5 py-2.5">Status</th>
                          <th className="px-3.5 py-2.5">Processed Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#064E3B]/10 bg-white">
                        {viewingRequest.recyclingRecords.map((rec) => (
                          <tr key={rec.categoryId}>
                            <td className="px-3.5 py-2.5 font-semibold text-[#064E3B]">
                              {rec.categoryName}
                            </td>
                            <td className="px-3.5 py-2.5 text-right text-[#065F46]">
                              {rec.actualCollectedWeightKg} kg
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-semibold text-[#047857]">
                              {rec.status === "PROCESSED"
                                ? `${rec.recycledWeightKg ?? 0} kg`
                                : "—"}
                            </td>
                            <td className="px-3.5 py-2.5 text-right text-[#065F46]">
                              {rec.status === "PROCESSED"
                                ? `${rec.nonRecycledWeightKg ?? 0} kg`
                                : "—"}
                            </td>
                            <td className="px-3.5 py-2.5 text-[#065F46]">
                              {rec.recyclingCenterName || "—"}
                            </td>
                            <td className="px-3.5 py-2.5 text-[#065F46]">
                              {rec.notes || "—"}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <Badge
                                variant={
                                  rec.status === "PROCESSED" ? "default" : "amber"
                                }
                              >
                                {rec.status}
                              </Badge>
                            </td>
                            <td className="px-3.5 py-2.5 text-[11px] text-[#065F46]/80">
                              {rec.processedAt
                                ? new Date(rec.processedAt).toLocaleString()
                                : "Pending"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/35 p-4 text-xs text-[#065F46]/80">
                    Recycling processing starts after customer payment is verified (status: PAID).
                  </div>
                )}
              </div>

              {/* Request Timeline */}
              {Array.isArray(viewingRequest.timeline) &&
                viewingRequest.timeline.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-bold tracking-wider text-[#065F46]/75 uppercase">
                      Request Timeline
                    </h4>
                    <ol className="space-y-2 rounded-xl border border-[#064E3B]/10 bg-white p-4">
                      {viewingRequest.timeline.map((entry, idx) => (
                        <li
                          key={`${entry.action}-${entry.timestamp}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <Badge variant="outline">{entry.action}</Badge>
                            <span className="ml-2 font-medium text-[#064E3B]">
                              {entry.note || `${entry.action} by ${entry.actorName}`}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#065F46]/70">
                            {new Date(entry.timestamp).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog (Approve / Reassign / Reject / Delete) */}
      {confirmAction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#064E3B]/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#064E3B]">
              {confirmAction.type === "approve" && "Confirm Approval & Assignment"}
              {confirmAction.type === "reassign" && "Confirm Operator Reassignment"}
              {confirmAction.type === "reject" && "Confirm Request Rejection"}
              {confirmAction.type === "delete" && "Confirm Request Deletion"}
            </h3>

            <p className="mt-2 text-sm text-[#065F46]/90">
              {confirmAction.type === "approve" &&
                `Approve request ${viewingRequest?.requestNumber} and assign it to ${confirmAction.operatorName}? Both the customer and operator will be notified.`}
              {confirmAction.type === "reassign" &&
                `Reassign request ${viewingRequest?.requestNumber} to ${confirmAction.operatorName}? The previous and new operators will be notified.`}
              {confirmAction.type === "reject" &&
                `Reject request ${viewingRequest?.requestNumber} with reason: "${confirmAction.reason}"? The customer will be notified.`}
              {confirmAction.type === "delete" &&
                `Permanently delete request ${confirmAction.request.requestNumber}? Requests with associated collection or payment records cannot be deleted.`}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={isMutating}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedAction()}
                disabled={isMutating}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
                  confirmAction.type === "reject" ||
                  confirmAction.type === "delete"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#047857] hover:bg-[#064E3B]"
                }`}
              >
                {isMutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
