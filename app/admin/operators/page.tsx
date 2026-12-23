"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Trash2,
  Users,
  X,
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
import {
  INITIAL_PAGINATION,
  useDebouncedValue,
  type PaginationMeta,
} from "@/lib/pagination";
import {
  createOperator,
  deleteOperator,
  fetchOperatorById,
  fetchOperators,
  OperatorApiError,
  updateOperator,
  updateOperatorStatus,
  type OperatorAccountStatus,
  type OperatorDetail,
  type OperatorRecord,
} from "@/lib/operators-api";

type StatusFilter = "all" | OperatorAccountStatus;

interface OperatorFormState {
  name: string;
  email: string;
  phone: string;
  password: string;
}

const initialFormState: OperatorFormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
};

export default function AdminOperatorsPage() {
  const [operators, setOperators] = useState<OperatorRecord[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebouncedValue(searchTerm.trim(), 350);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [serviceAreaFilter, setServiceAreaFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "name">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOperator, setEditingOperator] =
    useState<OperatorRecord | null>(null);
  const [formState, setFormState] =
    useState<OperatorFormState>(initialFormState);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Modal
  const [viewingOperator, setViewingOperator] = useState<OperatorDetail | null>(
    null
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Status toggle loading
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete / Deactivate Modal
  const [deletingOperator, setDeletingOperator] =
    useState<OperatorRecord | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadOperators = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchOperators({
        search: debouncedSearch,
        status: statusFilter,
        serviceArea: serviceAreaFilter,
        page,
        sortBy,
        sortOrder,
      });
      setOperators(data.operators);
      setPagination(data.pagination);
      setServiceAreas(data.serviceAreas);
      if (data.pagination.page !== page) {
        setPage(data.pagination.page);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load operator accounts."
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, serviceAreaFilter, page, sortBy, sortOrder]);

  useEffect(() => {
    let isCancelled = false;

    fetchOperators({
      search: debouncedSearch,
      status: statusFilter,
      serviceArea: serviceAreaFilter,
      page,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (isCancelled) return;
        setOperators(data.operators);
        setPagination(data.pagination);
        setServiceAreas(data.serviceAreas);
        setErrorMessage(null);
        if (data.pagination.page !== page) {
          setPage(data.pagination.page);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load operator accounts."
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
  }, [debouncedSearch, statusFilter, serviceAreaFilter, page, sortBy, sortOrder]);

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    statusFilter !== "all" ||
    serviceAreaFilter !== "all" ||
    sortBy !== "createdAt" ||
    sortOrder !== "desc";

  const handleClearFilters = () => {
    setIsLoading(true);
    setSearchTerm("");
    setStatusFilter("all");
    setServiceAreaFilter("all");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingOperator(null);
    setFormState(initialFormState);
    setShowPassword(false);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (operator: OperatorRecord) => {
    setEditingOperator(operator);
    setFormState({
      name: operator.name,
      email: operator.email,
      phone: operator.phone,
      password: "",
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingOperator(null);
    setFormError(null);
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const name = formState.name.trim();
    const email = formState.email.trim().toLowerCase();
    const phone = formState.phone.trim();

    if (name.length < 2 || name.length > 80) {
      setFormError("Full name must be between 2 and 80 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9+\-\s()]{6,20}$/.test(phone)) {
      setFormError("Please enter a valid phone number (6–20 digits).");
      return;
    }

    if (!editingOperator && formState.password.length < 8) {
      setFormError("Temporary password must be at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingOperator) {
        const updated = await updateOperator(editingOperator.id, {
          name,
          email,
          phone,
        });
        setSuccessMessage(`Operator "${updated.name}" updated successfully.`);
      } else {
        const created = await createOperator({
          name,
          email,
          phone,
          password: formState.password,
        });
        setSuccessMessage(
          `Operator account for "${created.name}" created successfully.`
        );
      }
      closeFormModal();
      await loadOperators();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Failed to save operator."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewOperator = async (operator: OperatorRecord) => {
    setViewingOperator({ ...operator, requests: [] });
    setIsLoadingDetail(true);
    try {
      const detail = await fetchOperatorById(operator.id);
      setViewingOperator(detail);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load operator details."
      );
      setViewingOperator(null);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleToggleStatus = async (operator: OperatorRecord) => {
    const nextStatus: OperatorAccountStatus =
      operator.status === "active" ? "inactive" : "active";

    setTogglingId(operator.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateOperatorStatus(operator.id, nextStatus);
      setOperators((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(
        `Operator "${updated.name}" has been ${
          updated.status === "active" ? "activated" : "deactivated"
        }.`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update operator status."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingOperator) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await deleteOperator(deletingOperator.id);
      setSuccessMessage(
        `Operator "${deletingOperator.name}" was permanently deleted.`
      );
      setDeletingOperator(null);
      await loadOperators();
    } catch (error) {
      if (error instanceof OperatorApiError && error.statusCode === 409) {
        setDeletingOperator({
          ...deletingOperator,
          assignedRequests: Math.max(deletingOperator.assignedRequests, 1),
        });
      }
      setDeleteError(
        error instanceof Error ? error.message : "Unable to delete operator."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateFromModal = async () => {
    if (!deletingOperator) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await updateOperatorStatus(deletingOperator.id, "inactive");
      setSuccessMessage(
        `Operator "${deletingOperator.name}" has been deactivated. Historical collection records remain preserved.`
      );
      setDeletingOperator(null);
      await loadOperators();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to deactivate operator."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Create Button */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Admin Workforce</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Manage Operators
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Create operator accounts, inspect collection workloads, and manage
            account access.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Operator</span>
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
            onClick={() => void loadOperators()}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search, Filter & Operators Table */}
      <Card>
        <CardHeader className="space-y-4">
          <div>
            <CardTitle>Operator Directory</CardTitle>
            <CardDescription>
              Deactivated operators are immediately signed out and blocked from
              accessing operator routes.
            </CardDescription>
          </div>

          <SearchFilterBar
            searchValue={searchTerm}
            onSearchChange={(val) => {
              setIsLoading(true);
              setSearchTerm(val);
              setPage(1);
            }}
            searchPlaceholder="Search name, email, phone, operator ID, service area..."
            totalResults={pagination.total}
            resultLabel="operators"
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          >
            <select
              value={statusFilter}
              onChange={(e) => {
                setIsLoading(true);
                setStatusFilter(e.target.value as StatusFilter);
                setPage(1);
              }}
              aria-label="Filter by account status"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Account Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <select
              value={serviceAreaFilter}
              onChange={(e) => {
                setIsLoading(true);
                setServiceAreaFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by service area"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Service Areas</option>
              {serviceAreas.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setIsLoading(true);
                setSortBy(e.target.value as "createdAt" | "name");
                setPage(1);
              }}
              aria-label="Sort by field"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="createdAt">Sort: Created Date</option>
              <option value="name">Sort: Operator Name</option>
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
            <TableRowsSkeleton rows={5} cols={6} />
          ) : operators.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <Users className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No operators found
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#065F46]/75">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your search or status filter."
                  : "Create your first operator account to assign waste collection routes."}
              </p>
              {!searchTerm && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Operator</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#064E3B]/10 text-xs font-semibold tracking-wide text-[#065F46]/75 uppercase">
                    <th className="py-3 pr-4">Operator Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Phone Number</th>
                    <th className="py-3 pr-4">Account Status</th>
                    <th className="py-3 pr-4">Assigned Requests</th>
                    <th className="py-3 pr-4">Completed Collections</th>
                    <th className="py-3 pr-4">Joined Date</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/10">
                  {operators.map((operator) => {
                    const isToggling = togglingId === operator.id;
                    return (
                      <tr
                        key={operator.id}
                        className="transition-colors hover:bg-[#ECFDF5]/40"
                      >
                        <td className="py-3.5 pr-4 font-semibold text-[#064E3B]">
                          {operator.name}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/85">
                          {operator.email}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/85">
                          {operator.phone || "—"}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge
                            variant={
                              operator.status === "active"
                                ? "default"
                                : "amber"
                            }
                            className="capitalize"
                          >
                            {operator.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#064E3B]">
                          {operator.assignedRequests}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#047857]">
                          {operator.completedCollections}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/80">
                          {new Date(operator.joinedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleViewOperator(operator)}
                              title="View details"
                              className="rounded-lg border border-[#064E3B]/15 p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5] hover:text-[#064E3B]"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(operator)}
                              title="Edit operator"
                              className="rounded-lg border border-[#064E3B]/15 p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5] hover:text-[#064E3B]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleStatus(operator)}
                              disabled={isToggling}
                              title={
                                operator.status === "active"
                                  ? "Deactivate operator"
                                  : "Activate operator"
                              }
                              className={`rounded-lg border p-1.5 transition-colors disabled:opacity-50 ${
                                operator.status === "active"
                                  ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                  : "border-[#047857]/25 text-[#047857] hover:bg-[#ECFDF5]"
                              }`}
                            >
                              {isToggling ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : operator.status === "active" ? (
                                <PowerOff className="h-4 w-4" />
                              ) : (
                                <Power className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeletingOperator(operator);
                                setDeleteError(null);
                              }}
                              title="Delete operator"
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 transition-colors hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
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

          <NumberedPagination
            pagination={pagination}
            onPageChange={(nextPage) => {
              setIsLoading(true);
              setPage(nextPage);
            }}
            isLoading={isLoading}
            itemLabel="operators"
          />
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                {editingOperator ? "Edit Operator" : "Create Operator Account"}
              </h3>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#065F46] hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Rahim Uddin"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={formState.email}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="operator@ecocycle.com"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={formState.phone}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="e.g. +8801712345678"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              {!editingOperator && (
                <div>
                  <label className="block text-xs font-semibold text-[#064E3B]">
                    Temporary Password *
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={formState.password}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          password: e.target.value,
                        }))
                      }
                      placeholder="Minimum 8 characters"
                      className="w-full rounded-xl border border-[#064E3B]/20 py-2.5 pr-10 pl-3.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-[#065F46]/70 hover:text-[#064E3B]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#064E3B]/10 pt-4">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={isSubmitting}
                  className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
                >
                  {isSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {editingOperator ? "Save Changes" : "Create Operator"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Operator Details Modal */}
      {viewingOperator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-[#064E3B]">
                  {viewingOperator.name}
                </h3>
                <Badge
                  variant={
                    viewingOperator.status === "active" ? "default" : "amber"
                  }
                  className="capitalize"
                >
                  {viewingOperator.status}
                </Badge>
              </div>
              <button
                type="button"
                onClick={() => setViewingOperator(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#065F46] hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {/* Personal Info */}
              <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="font-medium text-[#065F46]/75">Email</dt>
                  <dd className="mt-0.5 font-semibold text-[#064E3B]">
                    {viewingOperator.email}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#065F46]/75">
                    Phone Number
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#064E3B]">
                    {viewingOperator.phone || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#065F46]/75">Joined Date</dt>
                  <dd className="mt-0.5 font-semibold text-[#064E3B]">
                    {new Date(viewingOperator.joinedAt).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              {/* Collection Metrics */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#064E3B]/10 bg-white p-4">
                  <p className="text-xs font-medium text-[#065F46]/80">
                    Total Assigned Requests
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[#064E3B]">
                    {viewingOperator.assignedRequests}
                  </p>
                </div>
                <div className="rounded-xl border border-[#064E3B]/10 bg-white p-4">
                  <p className="text-xs font-medium text-[#065F46]/80">
                    Completed Collections
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[#047857]">
                    {viewingOperator.completedCollections}
                  </p>
                </div>
                <div className="rounded-xl border border-[#064E3B]/10 bg-white p-4">
                  <p className="text-xs font-medium text-[#065F46]/80">
                    Pending / In-Progress
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-amber-600">
                    {viewingOperator.pendingCollections}
                  </p>
                </div>
              </div>

              {/* Assigned Collection Requests */}
              <div>
                <h4 className="text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
                  Assigned Collection Requests
                </h4>
                {isLoadingDetail ? (
                  <div className="flex items-center justify-center py-8 text-xs text-[#065F46]/80">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
                    <span>Loading assigned requests...</span>
                  </div>
                ) : viewingOperator.requests.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 p-4 text-center text-xs text-[#065F46]/80">
                    No collection requests assigned to this operator yet.
                  </p>
                ) : (
                  <div className="mt-2 overflow-x-auto rounded-xl border border-[#064E3B]/10">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#064E3B]/10 bg-[#ECFDF5]/50 text-[#065F46]/80 uppercase">
                          <th className="px-3 py-2">Category</th>
                          <th className="px-3 py-2">Area / Address</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Created</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#064E3B]/10">
                        {viewingOperator.requests.map((req) => (
                          <tr key={req.id}>
                            <td className="px-3 py-2.5 font-semibold text-[#064E3B]">
                              {req.categoryName}
                            </td>
                            <td className="px-3 py-2.5 text-[#065F46]/85">
                              {req.areaName}
                            </td>
                            <td className="px-3 py-2.5 capitalize">
                              <Badge variant="outline">{req.status}</Badge>
                            </td>
                            <td className="px-3 py-2.5 text-[#065F46]/75">
                              {new Date(req.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deletingOperator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                {deletingOperator.assignedRequests > 0
                  ? "Cannot Permanently Delete Operator"
                  : "Delete Operator Account"}
              </h3>
              <button
                type="button"
                onClick={() => setDeletingOperator(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#065F46] hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {deleteError && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              {deletingOperator.assignedRequests > 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                  <p className="font-semibold">
                    &ldquo;{deletingOperator.name}&rdquo; has{" "}
                    {deletingOperator.assignedRequests} existing collection
                    record{deletingOperator.assignedRequests === 1 ? "" : "s"}.
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
                    Permanent deletion is blocked to preserve historical
                    collection records and references. You can deactivate this
                    operator account instead.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#065F46]/90">
                  Are you sure you want to permanently delete{" "}
                  <span className="font-semibold text-[#064E3B]">
                    &ldquo;{deletingOperator.name}&rdquo;
                  </span>
                  ? This action cannot be undone.
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingOperator(null)}
                  disabled={isDeleting}
                  className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                >
                  Cancel
                </button>

                {deletingOperator.assignedRequests > 0 ? (
                  deletingOperator.status === "active" && (
                    <button
                      type="button"
                      onClick={() => void handleDeactivateFromModal()}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <PowerOff className="h-3.5 w-3.5" />
                      )}
                      <span>Deactivate Operator</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleConfirmDelete()}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>Delete Permanently</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
