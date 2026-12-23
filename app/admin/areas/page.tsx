"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Trash2,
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
  AreaApiError,
  createAdminArea,
  deleteAdminArea,
  fetchAdminAreaById,
  fetchAdminAreas,
  updateAdminArea,
  updateAdminAreaStatus,
  type AreaStatus,
  type ServiceArea,
} from "@/lib/areas-api";

type StatusFilter = "all" | AreaStatus;

interface AreaFormState {
  name: string;
  city: string;
  description: string;
  status: AreaStatus;
}

const initialFormState: AreaFormState = {
  name: "",
  city: "",
  description: "",
  status: "active",
};

export default function AdminAreasPage() {
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebouncedValue(searchTerm.trim(), 350);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "name">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);
  const [formState, setFormState] = useState<AreaFormState>(initialFormState);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Modal
  const [viewingArea, setViewingArea] = useState<ServiceArea | null>(null);
  const [isLoadingView, setIsLoadingView] = useState(false);

  // Status toggle loading
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete / Deactivate Modal
  const [deletingArea, setDeletingArea] = useState<ServiceArea | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAreas = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchAdminAreas({
        search: debouncedSearch,
        status: statusFilter,
        page,
        sortBy,
        sortOrder,
      });
      setAreas(data.areas);
      setPagination(data.pagination);
      if (data.pagination.page !== page) {
        setPage(data.pagination.page);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load service areas."
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, sortBy, sortOrder]);

  useEffect(() => {
    let isCancelled = false;

    fetchAdminAreas({
      search: debouncedSearch,
      status: statusFilter,
      page,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (isCancelled) return;
        setAreas(data.areas);
        setPagination(data.pagination);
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
              : "Unable to load service areas."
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
  }, [debouncedSearch, statusFilter, page, sortBy, sortOrder]);

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    statusFilter !== "all" ||
    sortBy !== "createdAt" ||
    sortOrder !== "desc";

  const handleClearFilters = () => {
    setIsLoading(true);
    setSearchTerm("");
    setStatusFilter("all");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingArea(null);
    setFormState(initialFormState);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (area: ServiceArea) => {
    setEditingArea(area);
    setFormState({
      name: area.name,
      city: area.city,
      description: area.description,
      status: area.status,
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingArea(null);
    setFormError(null);
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const name = formState.name.trim();
    const city = formState.city.trim();
    const description = formState.description.trim();

    if (name.length < 2) {
      setFormError("Area name must be at least 2 characters.");
      return;
    }

    if (city.length < 2) {
      setFormError("City / District must be at least 2 characters.");
      return;
    }

    if (description.length < 5) {
      setFormError("Short description must be at least 5 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingArea) {
        const updated = await updateAdminArea(editingArea.id, {
          name,
          city,
          description,
          status: formState.status,
        });
        setSuccessMessage(
          `Service area "${updated.name}" updated successfully.`
        );
      } else {
        const created = await createAdminArea({
          name,
          city,
          description,
          status: formState.status,
        });
        setSuccessMessage(
          `Service area "${created.name}" created successfully.`
        );
      }
      closeFormModal();
      await loadAreas();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Failed to save service area."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewArea = async (area: ServiceArea) => {
    setViewingArea(area);
    setIsLoadingView(true);
    try {
      const fresh = await fetchAdminAreaById(area.id);
      setViewingArea(fresh);
    } catch {
      // Keep row snapshot if refresh fails
    } finally {
      setIsLoadingView(false);
    }
  };

  const handleToggleStatus = async (area: ServiceArea) => {
    const nextStatus: AreaStatus =
      area.status === "active" ? "inactive" : "active";

    setTogglingId(area.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateAdminAreaStatus(area.id, nextStatus);
      setAreas((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(
        `Service area "${updated.name}" has been ${
          updated.status === "active" ? "activated" : "deactivated"
        }.`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update service area status."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingArea) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await deleteAdminArea(deletingArea.id);
      setSuccessMessage(
        `Service area "${deletingArea.name}" was permanently deleted.`
      );
      setDeletingArea(null);
      await loadAreas();
    } catch (error) {
      if (error instanceof AreaApiError && error.statusCode === 409) {
        setDeletingArea({ ...deletingArea, isUsed: true });
      }
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete service area."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateFromModal = async () => {
    if (!deletingArea) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await updateAdminAreaStatus(deletingArea.id, "inactive");
      setSuccessMessage(
        `Service area "${deletingArea.name}" has been deactivated. Historical collection requests retain their saved area details.`
      );
      setDeletingArea(null);
      await loadAreas();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to deactivate service area."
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
          <Badge>Admin Coverage</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Manage Service Areas
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Configure covered neighborhoods and districts. Only active service
            areas appear in customer pickup requests.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Area</span>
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
            onClick={() => void loadAreas()}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search, Filter & Areas Table */}
      <Card>
        <CardHeader className="space-y-4">
          <div>
            <CardTitle>Service Areas</CardTitle>
            <CardDescription>
              Inactive areas are excluded from new customer pickup requests.
            </CardDescription>
          </div>

          <SearchFilterBar
            searchValue={searchTerm}
            onSearchChange={(val) => {
              setIsLoading(true);
              setSearchTerm(val);
              setPage(1);
            }}
            searchPlaceholder="Search area name, code/ID, or location..."
            totalResults={pagination.total}
            resultLabel="areas"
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
              aria-label="Filter by area status"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setIsLoading(true);
                setSortBy(e.target.value as "createdAt" | "name");
                setPage(1);
              }}
              aria-label="Sort areas by"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="createdAt">Sort: Created Date</option>
              <option value="name">Sort: Area Name</option>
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
          ) : areas.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <MapPin className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No service areas found
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#065F46]/75">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your search or status filter."
                  : "Create your first service area so customers can select it when scheduling pickups."}
              </p>
              {!searchTerm && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Area</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#064E3B]/10 text-xs font-semibold tracking-wide text-[#065F46]/75 uppercase">
                    <th className="py-3 pr-4">Area Name</th>
                    <th className="py-3 pr-4">City / District</th>
                    <th className="py-3 pr-4">Description</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Created Date</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/10">
                  {areas.map((area) => {
                    const isToggling = togglingId === area.id;
                    return (
                      <tr
                        key={area.id}
                        className="transition-colors hover:bg-[#ECFDF5]/40"
                      >
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#064E3B]">
                            {area.name}
                          </p>
                          {area.isUsed && (
                            <p className="text-[11px] font-medium text-[#047857]">
                              {area.usageCount} linked request
                              {area.usageCount === 1 ? "" : "s"}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-medium text-[#065F46]">
                          {area.city}
                        </td>
                        <td className="max-w-xs py-3.5 pr-4 text-xs leading-relaxed text-[#065F46]/85">
                          <p className="line-clamp-2">{area.description}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge
                            variant={
                              area.status === "active" ? "default" : "amber"
                            }
                            className="capitalize"
                          >
                            {area.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#065F46]/80">
                          {new Date(area.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleViewArea(area)}
                              title="View details"
                              className="rounded-lg border border-[#064E3B]/15 p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5] hover:text-[#064E3B]"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(area)}
                              title="Edit area"
                              className="rounded-lg border border-[#064E3B]/15 p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5] hover:text-[#064E3B]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleStatus(area)}
                              disabled={isToggling}
                              title={
                                area.status === "active"
                                  ? "Deactivate area"
                                  : "Activate area"
                              }
                              className={`rounded-lg border p-1.5 transition-colors disabled:opacity-50 ${
                                area.status === "active"
                                  ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                  : "border-[#047857]/25 text-[#047857] hover:bg-[#ECFDF5]"
                              }`}
                            >
                              {isToggling ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : area.status === "active" ? (
                                <PowerOff className="h-4 w-4" />
                              ) : (
                                <Power className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeletingArea(area);
                                setDeleteError(null);
                              }}
                              title="Delete area"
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
            itemLabel="areas"
          />
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                {editingArea ? "Edit Service Area" : "Create Service Area"}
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
                  Area Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Dhanmondi"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  City / District *
                </label>
                <input
                  type="text"
                  required
                  value={formState.city}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, city: e.target.value }))
                  }
                  placeholder="e.g. Dhaka"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Short Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Describe coverage boundaries and pickup notes..."
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Status
                </label>
                <select
                  value={formState.status}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      status: e.target.value as AreaStatus,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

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
                  <span>{editingArea ? "Save Changes" : "Create Area"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Area Details Modal */}
      {viewingArea && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                Service Area Details
              </h3>
              <button
                type="button"
                onClick={() => setViewingArea(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#065F46] hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-lg font-bold text-[#064E3B]">
                    {viewingArea.name}
                  </h4>
                  <p className="text-xs font-medium text-[#047857]">
                    {viewingArea.city}
                  </p>
                </div>
                <Badge
                  variant={
                    viewingArea.status === "active" ? "default" : "amber"
                  }
                  className="capitalize"
                >
                  {viewingArea.status}
                </Badge>
              </div>

              <p className="text-sm leading-relaxed text-[#065F46]/85">
                {viewingArea.description}
              </p>

              <dl className="divide-y divide-[#064E3B]/10 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 px-4">
                <div className="flex items-center justify-between py-2.5 text-xs">
                  <dt className="font-medium text-[#065F46]/80">
                    Collection Requests
                  </dt>
                  <dd className="font-semibold text-[#064E3B]">
                    {isLoadingView
                      ? "Checking..."
                      : `${viewingArea.usageCount} linked`}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 text-xs">
                  <dt className="font-medium text-[#065F46]/80">
                    Created Date
                  </dt>
                  <dd className="font-medium text-[#064E3B]">
                    {new Date(viewingArea.createdAt).toLocaleDateString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 text-xs">
                  <dt className="font-medium text-[#065F46]/80">
                    Last Updated
                  </dt>
                  <dd className="font-medium text-[#064E3B]">
                    {new Date(viewingArea.updatedAt).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingArea;
                    setViewingArea(null);
                    openEditModal(target);
                  }}
                  className="rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  Edit Area
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deletingArea && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                {deletingArea.isUsed
                  ? "Cannot Permanently Delete Area"
                  : "Delete Service Area"}
              </h3>
              <button
                type="button"
                onClick={() => setDeletingArea(null)}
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

              {deletingArea.isUsed ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                  <p className="font-semibold">
                    &ldquo;{deletingArea.name}&rdquo; is referenced by{" "}
                    {deletingArea.usageCount > 0
                      ? `${deletingArea.usageCount} existing collection request${
                          deletingArea.usageCount === 1 ? "" : "s"
                        }`
                      : "existing collection requests"}
                    .
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
                    Permanent deletion is blocked to preserve historical
                    collection request details. You can deactivate this service
                    area instead so it no longer appears in new pickup requests.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#065F46]/90">
                  Are you sure you want to permanently delete{" "}
                  <span className="font-semibold text-[#064E3B]">
                    &ldquo;{deletingArea.name}&rdquo; ({deletingArea.city})
                  </span>
                  ? This action cannot be undone.
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingArea(null)}
                  disabled={isDeleting}
                  className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                >
                  Cancel
                </button>

                {deletingArea.isUsed ? (
                  deletingArea.status === "active" && (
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
                      <span>Deactivate Area</span>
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
