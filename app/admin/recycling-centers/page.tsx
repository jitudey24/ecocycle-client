"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  PowerOff,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { NumberedPagination } from "@/app/components/ui/NumberedPagination";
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
  createAdminRecyclingCenter,
  deleteAdminRecyclingCenter,
  fetchAdminRecyclingCenterById,
  fetchAdminRecyclingCenters,
  RecyclingCenterApiError,
  updateAdminRecyclingCenter,
  updateAdminRecyclingCenterStatus,
  type RecyclingCenter,
  type RecyclingCentersPagination,
  type RecyclingCenterStatus,
} from "@/lib/recycling-centers-api";

type StatusFilter = "all" | RecyclingCenterStatus;

interface CenterFormState {
  name: string;
  address: string;
  city: string;
  contactPerson: string;
  phone: string;
  description: string;
  status: RecyclingCenterStatus;
}

const initialFormState: CenterFormState = {
  name: "",
  address: "",
  city: "",
  contactPerson: "",
  phone: "",
  description: "",
  status: "active",
};

export default function AdminRecyclingCentersPage() {
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [pagination, setPagination] = useState<RecyclingCentersPagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState<RecyclingCenter | null>(
    null
  );
  const [formState, setFormState] = useState<CenterFormState>(initialFormState);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Details Modal
  const [viewingCenter, setViewingCenter] = useState<RecyclingCenter | null>(
    null
  );
  const [isLoadingView, setIsLoadingView] = useState(false);

  // Status toggle loading
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete / Deactivate Modal
  const [deletingCenter, setDeletingCenter] = useState<RecyclingCenter | null>(
    null
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    let isCancelled = false;

    fetchAdminRecyclingCenters({
      search: debouncedSearch,
      status: statusFilter,
      page,
      limit: 10,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (isCancelled) return;
        setCenters(data.centers);
        setPagination(data.pagination);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load recycling centers."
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
  }, [debouncedSearch, statusFilter, page, sortBy, sortOrder, reloadNonce]);

  const triggerReload = () => {
    setIsLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const openCreateModal = () => {
    setEditingCenter(null);
    setFormState(initialFormState);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (center: RecyclingCenter) => {
    setEditingCenter(center);
    setFormState({
      name: center.name,
      address: center.address,
      city: center.city,
      contactPerson: center.contactPerson ?? "",
      phone: center.phone ?? "",
      description: center.description ?? "",
      status: center.status,
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingCenter(null);
    setFormError(null);
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const name = formState.name.trim();
    const address = formState.address.trim();
    const city = formState.city.trim();
    const contactPerson = formState.contactPerson.trim();
    const phone = formState.phone.trim();
    const description = formState.description.trim();

    if (name.length < 2) {
      setFormError("Center name must be at least 2 characters.");
      return;
    }

    if (address.length < 3) {
      setFormError("Address must be at least 3 characters.");
      return;
    }

    if (city.length < 2) {
      setFormError("City / Area must be at least 2 characters.");
      return;
    }

    if (contactPerson && contactPerson.length < 2) {
      setFormError("Contact person name must be at least 2 characters.");
      return;
    }

    if (phone && phone.length < 5) {
      setFormError("Phone number must be at least 5 characters.");
      return;
    }

    if (description && description.length < 3) {
      setFormError("Description must be at least 3 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCenter) {
        const updated = await updateAdminRecyclingCenter(editingCenter.id, {
          name,
          address,
          city,
          contactPerson,
          phone,
          description,
          status: formState.status,
        });
        setSuccessMessage(
          `Recycling center "${updated.name}" updated successfully.`
        );
      } else {
        const created = await createAdminRecyclingCenter({
          name,
          address,
          city,
          ...(contactPerson ? { contactPerson } : {}),
          ...(phone ? { phone } : {}),
          ...(description ? { description } : {}),
          status: formState.status,
        });
        setSuccessMessage(
          `Recycling center "${created.name}" created successfully.`
        );
      }
      closeFormModal();
      triggerReload();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Failed to save recycling center."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewCenter = async (center: RecyclingCenter) => {
    setViewingCenter(center);
    setIsLoadingView(true);
    try {
      const fresh = await fetchAdminRecyclingCenterById(center.id);
      setViewingCenter(fresh);
    } catch {
      // Keep row snapshot if refresh fails
    } finally {
      setIsLoadingView(false);
    }
  };

  const handleToggleStatus = async (center: RecyclingCenter) => {
    const nextStatus: RecyclingCenterStatus =
      center.status === "active" ? "inactive" : "active";

    setTogglingId(center.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateAdminRecyclingCenterStatus(
        center.id,
        nextStatus
      );
      setCenters((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(
        `Recycling center "${updated.name}" has been ${
          updated.status === "active" ? "activated" : "deactivated"
        }.`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update recycling center status."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCenter) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await deleteAdminRecyclingCenter(deletingCenter.id);
      setSuccessMessage(
        `Recycling center "${deletingCenter.name}" was permanently deleted.`
      );
      setDeletingCenter(null);
      triggerReload();
    } catch (error) {
      if (error instanceof RecyclingCenterApiError && error.statusCode === 409) {
        setDeletingCenter({ ...deletingCenter, isUsed: true });
      }
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete recycling center."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateFromModal = async () => {
    if (!deletingCenter) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await updateAdminRecyclingCenterStatus(deletingCenter.id, "inactive");
      setSuccessMessage(
        `Recycling center "${deletingCenter.name}" has been deactivated. Historical recycling records preserve its saved name.`
      );
      setDeletingCenter(null);
      triggerReload();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to deactivate recycling center."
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
          <Badge>Admin Facilities</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Manage Recycling Centers
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Configure partner recycling centers. Only ACTIVE centers are
            selectable by operators during recycling processing.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Center</span>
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

      {/* Search, Filter, Sort & Table Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Recycling Centers ({pagination.total})</CardTitle>
              <CardDescription>
                Search by center name, address, or city/area and manage facility
                availability.
              </CardDescription>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#065F46]/60" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search center or location..."
                className="w-full rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/40 py-2 pr-3 pl-9 text-sm text-[#064E3B] placeholder:text-[#065F46]/55 focus:border-[#047857] focus:bg-white focus:outline-none sm:w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setIsLoading(true);
                setStatusFilter(e.target.value as StatusFilter);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">ACTIVE</option>
              <option value="inactive">INACTIVE</option>
            </select>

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
              <option value="name">Sort: Center Name</option>
              <option value="city">Sort: City / Area</option>
              <option value="status">Sort: Status</option>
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
              <option value="desc">Newest / Z–A</option>
              <option value="asc">Oldest / A–Z</option>
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <TableRowsSkeleton rows={5} cols={6} />
          ) : centers.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <Building2 className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No recycling centers found
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#065F46]/75">
                {searchTerm || statusFilter !== "all"
                  ? "No centers match your current search or filter."
                  : "Create your first recycling center so operators can link processed batches."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#064E3B]/10 text-xs font-semibold tracking-wide text-[#065F46]/75 uppercase">
                      <th className="py-3 pr-4">Center Name</th>
                      <th className="py-3 pr-4">City / Area &amp; Address</th>
                      <th className="py-3 pr-4">Contact</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Created</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#064E3B]/10">
                    {centers.map((center) => {
                      const isToggling = togglingId === center.id;
                      return (
                        <tr
                          key={center.id}
                          className="transition-colors hover:bg-[#ECFDF5]/40"
                        >
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#064E3B]">
                              {center.name}
                            </p>
                            {center.description && (
                              <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-[#065F46]/75">
                                {center.description}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 pr-4">
                            <p className="font-medium text-[#064E3B]">
                              {center.city}
                            </p>
                            <p className="mt-0.5 max-w-xs truncate text-xs text-[#065F46]/75">
                              {center.address}
                            </p>
                          </td>

                          <td className="py-3.5 pr-4 text-xs text-[#065F46]">
                            <p className="font-medium text-[#064E3B]">
                              {center.contactPerson || "—"}
                            </p>
                            <p className="mt-0.5 text-[#065F46]/75">
                              {center.phone || "No phone"}
                            </p>
                          </td>

                          <td className="py-3.5 pr-4">
                            <Badge
                              variant={
                                center.status === "active"
                                  ? "default"
                                  : "outline"
                              }
                            >
                              {center.status.toUpperCase()}
                            </Badge>
                          </td>

                          <td className="py-3.5 pr-4 text-xs text-[#065F46]/80">
                            {new Date(center.createdAt).toLocaleDateString()}
                          </td>

                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleViewCenter(center)}
                                title="View center details"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#064E3B]/15 px-2.5 py-1.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(center)}
                                title="Edit center"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#064E3B]/15 px-2.5 py-1.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                disabled={isToggling}
                                onClick={() => void handleToggleStatus(center)}
                                title={
                                  center.status === "active"
                                    ? "Deactivate center"
                                    : "Activate center"
                                }
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                                  center.status === "active"
                                    ? "border-amber-200 text-amber-800 hover:bg-amber-50"
                                    : "border-[#047857]/25 text-[#047857] hover:bg-[#ECFDF5]"
                                }`}
                              >
                                {isToggling ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : center.status === "active" ? (
                                  <PowerOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Power className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  {center.status === "active"
                                    ? "Deactivate"
                                    : "Activate"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError(null);
                                  setDeletingCenter(center);
                                }}
                                title="Delete center"
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <NumberedPagination
                pagination={pagination}
                onPageChange={(nextPage) => {
                  setIsLoading(true);
                  setPage(nextPage);
                }}
                isLoading={isLoading}
                itemLabel="centers"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#064E3B]">
                  {editingCenter
                    ? "Edit Recycling Center"
                    : "Create Recycling Center"}
                </h3>
                <p className="text-xs text-[#065F46]/75">
                  {editingCenter
                    ? "Update facility details and operational status."
                    : "Add a new recycling center for waste sorting operations."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#065F46]/70 hover:bg-[#ECFDF5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Center Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. GreenCycle Processing Hub"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#064E3B]">
                    City / Area *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.city}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        city: e.target.value,
                      }))
                    }
                    placeholder="e.g. Dhaka North"
                    className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#064E3B]">
                    Status *
                  </label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        status: e.target.value as RecyclingCenterStatus,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                  >
                    <option value="active">ACTIVE</option>
                    <option value="inactive">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  value={formState.address}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  placeholder="e.g. Plot 42, Industrial Zone Road"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#064E3B]">
                    Contact Person (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.contactPerson}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        contactPerson: e.target.value,
                      }))
                    }
                    placeholder="e.g. Tariq Hasan"
                    className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#064E3B]">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    placeholder="e.g. +880 1711-000000"
                    className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Accepted recyclable materials, sorting capabilities, or operating notes..."
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
                >
                  {isSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {isSubmitting
                      ? "Saving..."
                      : editingCenter
                        ? "Save Changes"
                        : "Create Center"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Center Details Modal */}
      {viewingCenter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#064E3B]/10 pb-3">
              <div>
                <Badge
                  variant={
                    viewingCenter.status === "active" ? "default" : "outline"
                  }
                >
                  {viewingCenter.status.toUpperCase()}
                </Badge>
                <h3 className="mt-2 text-lg font-bold text-[#064E3B]">
                  {viewingCenter.name}
                </h3>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#065F46]/80">
                  <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                  <span>{viewingCenter.city}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingCenter(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#065F46]/70 hover:bg-[#ECFDF5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isLoadingView ? (
              <div className="flex items-center justify-center py-8 text-xs text-[#065F46]/80">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
                <span>Refreshing details...</span>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-3.5">
                  <p className="font-semibold text-[#064E3B]">Address</p>
                  <p className="mt-0.5 text-[#065F46]">
                    {viewingCenter.address}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#064E3B]/10 bg-white p-3.5">
                    <p className="flex items-center gap-1 font-semibold text-[#064E3B]">
                      <User className="h-3.5 w-3.5 text-[#047857]" />
                      <span>Contact Person</span>
                    </p>
                    <p className="mt-0.5 text-[#065F46]">
                      {viewingCenter.contactPerson || "Not specified"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#064E3B]/10 bg-white p-3.5">
                    <p className="flex items-center gap-1 font-semibold text-[#064E3B]">
                      <Phone className="h-3.5 w-3.5 text-[#047857]" />
                      <span>Phone Number</span>
                    </p>
                    <p className="mt-0.5 text-[#065F46]">
                      {viewingCenter.phone || "Not specified"}
                    </p>
                  </div>
                </div>

                {viewingCenter.description && (
                  <div className="rounded-xl border border-[#064E3B]/10 bg-white p-3.5">
                    <p className="font-semibold text-[#064E3B]">Description</p>
                    <p className="mt-0.5 leading-relaxed text-[#065F46]">
                      {viewingCenter.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#064E3B]/10 bg-white p-3.5">
                  <div>
                    <p className="text-[#065F46]/75">Linked Recycling Records</p>
                    <p className="mt-0.5 font-semibold text-[#064E3B]">
                      {viewingCenter.usageCount} record(s)
                    </p>
                  </div>
                  <div>
                    <p className="text-[#065F46]/75">Created Date</p>
                    <p className="mt-0.5 font-semibold text-[#064E3B]">
                      {new Date(viewingCenter.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-[#064E3B]/10 pt-4">
              <button
                type="button"
                onClick={() => setViewingCenter(null)}
                className="rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deletingCenter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#064E3B]">
              {deletingCenter.isUsed
                ? "Cannot Permanently Delete Center"
                : "Confirm Permanent Deletion"}
            </h3>

            {deletingCenter.isUsed ? (
              <p className="mt-2 text-sm text-[#065F46]/90">
                Recycling center{" "}
                <span className="font-bold text-[#064E3B]">
                  &quot;{deletingCenter.name}&quot;
                </span>{" "}
                is already referenced by{" "}
                <span className="font-bold">{deletingCenter.usageCount}</span>{" "}
                existing recycling record(s). To preserve historical recycling
                records, permanent deletion is disabled. You can deactivate it
                instead.
              </p>
            ) : (
              <p className="mt-2 text-sm text-[#065F46]/90">
                Permanently delete recycling center{" "}
                <span className="font-bold text-[#064E3B]">
                  &quot;{deletingCenter.name}&quot;
                </span>
                ? This action cannot be undone.
              </p>
            )}

            {deleteError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingCenter(null)}
                disabled={isDeleting}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>

              {deletingCenter.isUsed ? (
                deletingCenter.status === "active" && (
                  <button
                    type="button"
                    onClick={() => void handleDeactivateFromModal()}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    {isDeleting && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Deactivate Instead</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => void handleConfirmDelete()}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {isDeleting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Delete Permanently</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
