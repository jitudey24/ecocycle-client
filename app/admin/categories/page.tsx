"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  PowerOff,
  Tags,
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
  ApiRequestError,
  createAdminCategory,
  deactivateAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  fetchAdminCategoryById,
  resolveCategoryImageUrl,
  updateAdminCategory,
  uploadCategoryImage,
  type CategoryStatus,
  type WasteCategory,
} from "@/lib/categories-api";

type StatusFilter = "all" | CategoryStatus;

interface CategoryFormState {
  name: string;
  description: string;
  pricePerKg: string;
  status: CategoryStatus;
  imageUrl: string;
  examplesText: string;
}

const initialFormState: CategoryFormState = {
  name: "",
  description: "",
  pricePerKg: "",
  status: "active",
  imageUrl: "",
  examplesText: "",
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebouncedValue(searchTerm.trim(), 350);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "name" | "pricePerKg">(
    "createdAt"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<WasteCategory | null>(
    null
  );
  const [formState, setFormState] =
    useState<CategoryFormState>(initialFormState);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Modal
  const [viewingCategory, setViewingCategory] = useState<WasteCategory | null>(
    null
  );
  const [isLoadingView, setIsLoadingView] = useState(false);

  // Delete / Deactivate Modal
  const [deletingCategory, setDeletingCategory] =
    useState<WasteCategory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchAdminCategories({
        search: debouncedSearch,
        status: statusFilter,
        page,
        sortBy,
        sortOrder,
      });
      setCategories(data.categories);
      setPagination(data.pagination);
      if (data.pagination.page !== page) {
        setPage(data.pagination.page);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load waste categories."
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, sortBy, sortOrder]);

  useEffect(() => {
    let isCancelled = false;

    fetchAdminCategories({
      search: debouncedSearch,
      status: statusFilter,
      page,
      sortBy,
      sortOrder,
    })
      .then((data) => {
        if (isCancelled) return;
        setCategories(data.categories);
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
              : "Unable to load waste categories."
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

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormState(initialFormState);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (category: WasteCategory) => {
    setEditingCategory(category);
    setFormState({
      name: category.name,
      description: category.description,
      pricePerKg: String(category.pricePerKg),
      status: category.status,
      imageUrl: category.imageUrl,
      examplesText: (category.examples ?? []).join(", "),
    });
    setSelectedFile(null);
    setPreviewUrl(resolveCategoryImageUrl(category.imageUrl));
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setIsFormOpen(false);
    setEditingCategory(null);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormError(null);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];
    if (!allowedTypes.includes(file.type)) {
      setFormError(
        "Invalid image format. Please choose a JPEG, PNG, WebP, or GIF file."
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image size must not exceed 5 MB.");
      return;
    }

    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setFormError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const trimmedName = formState.name.trim();
    const trimmedDescription = formState.description.trim();
    const parsedPrice = Number(formState.pricePerKg);

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError("Category name must be between 2 and 80 characters.");
      return;
    }

    if (
      !trimmedDescription ||
      trimmedDescription.length < 5 ||
      trimmedDescription.length > 500
    ) {
      setFormError("Description must be between 5 and 500 characters.");
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError("Price per kg must be a positive number.");
      return;
    }

    const parsedExamples = formState.examplesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (parsedExamples.length > 20) {
      setFormError("You can add at most 20 accepted waste examples.");
      return;
    }

    if (parsedExamples.some((item) => item.length > 60)) {
      setFormError(
        "Each accepted waste example must not exceed 60 characters."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      let finalImageUrl = formState.imageUrl.trim();
      if (selectedFile) {
        finalImageUrl = await uploadCategoryImage(selectedFile);
      }

      const payload = new FormData();
      payload.append("name", trimmedName);
      payload.append("description", trimmedDescription);
      payload.append("pricePerKg", String(parsedPrice));
      payload.append("status", formState.status);
      payload.append("examples", JSON.stringify(parsedExamples));
      if (finalImageUrl) {
        payload.append("imageUrl", finalImageUrl);
      }

      if (editingCategory) {
        await updateAdminCategory(editingCategory.id, payload);
        setSuccessMessage(`Category "${trimmedName}" updated successfully.`);
      } else {
        await createAdminCategory(payload);
        setSuccessMessage(`Category "${trimmedName}" created successfully.`);
      }
      closeFormModal();
      await loadCategories();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Failed to save category."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewCategory = async (category: WasteCategory) => {
    setViewingCategory(category);
    setIsLoadingView(true);
    try {
      const fresh = await fetchAdminCategoryById(category.id);
      setViewingCategory(fresh);
    } catch {
      // Keep existing row data if refresh fails
    } finally {
      setIsLoadingView(false);
    }
  };

  const openDeleteModal = (category: WasteCategory) => {
    setDeletingCategory(category);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await deleteAdminCategory(deletingCategory.id);
      setSuccessMessage(
        `Category "${deletingCategory.name}" was permanently deleted.`
      );
      setDeletingCategory(null);
      await loadCategories();
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 409) {
        setDeletingCategory({ ...deletingCategory, isUsed: true });
      }
      setDeleteError(
        error instanceof Error ? error.message : "Unable to delete category."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeactivateCategory = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await deactivateAdminCategory(deletingCategory.id);
      setSuccessMessage(
        `Category "${deletingCategory.name}" has been deactivated. Existing collection requests retain their saved snapshot.`
      );
      setDeletingCategory(null);
      await loadCategories();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to deactivate category."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Action */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Admin Catalog</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Manage Waste Categories
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Configure waste types, per-kg pricing, images, and active status.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Category</span>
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
            onClick={() => void loadCategories()}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search, Filter & Categories Table */}
      <Card>
        <CardHeader className="space-y-4">
          <div>
            <CardTitle>Waste Categories</CardTitle>
            <CardDescription>
              Inactive categories are hidden from new customer pickup requests.
            </CardDescription>
          </div>

          <SearchFilterBar
            searchValue={searchTerm}
            onSearchChange={(val) => {
              setIsLoading(true);
              setSearchTerm(val);
              setPage(1);
            }}
            searchPlaceholder="Search category name or description..."
            totalResults={pagination.total}
            resultLabel="categories"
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
              aria-label="Filter by category status"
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
                setSortBy(
                  e.target.value as "createdAt" | "name" | "pricePerKg"
                );
                setPage(1);
              }}
              aria-label="Sort categories by"
              className="rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
            >
              <option value="createdAt">Sort: Created Date</option>
              <option value="name">Sort: Category Name</option>
              <option value="pricePerKg">Sort: Price per kg</option>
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
            <TableRowsSkeleton rows={5} cols={5} />
          ) : categories.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <Tags className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No waste categories found
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#065F46]/75">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your search or status filter."
                  : "Create your first waste category to make it available for pickup scheduling."}
              </p>
              {!searchTerm && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Category</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#064E3B]/10 text-xs font-semibold tracking-wide text-[#065F46]/75 uppercase">
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Description</th>
                    <th className="py-3 pr-4">Price / kg</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/10">
                  {categories.map((category) => {
                    const imgSrc = resolveCategoryImageUrl(category.imageUrl);
                    return (
                      <tr
                        key={category.id}
                        className="transition-colors hover:bg-[#ECFDF5]/40"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={category.name}
                                className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-[#064E3B]/10"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/15">
                                <Tags className="h-5 w-5" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#064E3B]">
                                {category.name}
                              </p>
                              {category.isUsed && (
                                <p className="text-[11px] font-medium text-[#047857]">
                                  Used in {category.usageCount} request
                                  {category.usageCount === 1 ? "" : "s"}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="max-w-xs py-3.5 pr-4 text-xs leading-relaxed text-[#065F46]/85">
                          <p className="line-clamp-2">{category.description}</p>
                        </td>

                        <td className="py-3.5 pr-4 font-semibold text-[#064E3B]">
                          ${category.pricePerKg.toFixed(2)} / kg
                        </td>

                        <td className="py-3.5 pr-4">
                          <Badge
                            variant={
                              category.status === "active"
                                ? "default"
                                : "amber"
                            }
                            className="capitalize"
                          >
                            {category.status}
                          </Badge>
                        </td>

                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleViewCategory(category)}
                              title="View details"
                              className="rounded-lg border border-[#064E3B]/15 p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5] hover:text-[#064E3B]"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(category)}
                              title="Edit category"
                              className="rounded-lg border border-[#064E3B]/15 p-1.5 text-[#065F46] transition-colors hover:bg-[#ECFDF5] hover:text-[#064E3B]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(category)}
                              title={
                                category.isUsed
                                  ? "Deactivate category"
                                  : "Delete category"
                              }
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
            itemLabel="categories"
          />
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                {editingCategory ? "Edit Waste Category" : "Create Waste Category"}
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
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Plastic Bottles"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Description *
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
                  placeholder="Describe accepted materials and sorting instructions..."
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Accepted Waste Examples
                </label>
                <input
                  type="text"
                  value={formState.examplesText}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      examplesText: e.target.value,
                    }))
                  }
                  placeholder="e.g. Plastic bottles, Food containers, Packaging film"
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#065F46]/70">
                  Separate multiple accepted items with commas (shown on the public Waste Categories page).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#064E3B]">
                    Price per kg ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formState.pricePerKg}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        pricePerKg: e.target.value,
                      }))
                    }
                    placeholder="e.g. 1.50"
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
                        status: e.target.value as CategoryStatus,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#064E3B]">
                  Category Image
                </label>
                <div className="mt-1.5 flex items-center gap-4">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Category preview"
                      className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#064E3B]/15"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                  )}

                  <label className="flex-1 cursor-pointer rounded-xl border border-dashed border-[#064E3B]/25 bg-[#ECFDF5]/40 px-4 py-3 text-center text-xs font-medium text-[#065F46] transition-colors hover:bg-[#ECFDF5]">
                    <span>
                      {selectedFile
                        ? selectedFile.name
                        : editingCategory
                        ? "Click to replace category image (JPEG, PNG, WebP, GIF up to 5 MB)"
                        : "Click to upload category image (JPEG, PNG, WebP, GIF up to 5 MB)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                <input
                  type="url"
                  value={formState.imageUrl}
                  onChange={(e) => {
                    const url = e.target.value;
                    setFormState((prev) => ({ ...prev, imageUrl: url }));
                    if (!selectedFile) {
                      setPreviewUrl(url.trim());
                    }
                  }}
                  placeholder="Or paste an image URL (fallback if ImgBB is under maintenance)"
                  className="mt-2.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2 text-xs text-[#064E3B] placeholder:text-[#065F46]/55 focus:border-[#047857] focus:outline-none"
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
                  className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
                >
                  {isSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {editingCategory ? "Save Changes" : "Create Category"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                Category Details
              </h3>
              <button
                type="button"
                onClick={() => setViewingCategory(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#065F46] hover:bg-[#ECFDF5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {viewingCategory.imageUrl ? (
                <img
                  src={resolveCategoryImageUrl(viewingCategory.imageUrl)}
                  alt={viewingCategory.name}
                  className="h-44 w-full rounded-2xl object-cover ring-1 ring-[#064E3B]/10"
                />
              ) : (
                <div className="flex h-36 w-full items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                  <Tags className="h-10 w-10" />
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <h4 className="text-lg font-bold text-[#064E3B]">
                  {viewingCategory.name}
                </h4>
                <Badge
                  variant={
                    viewingCategory.status === "active" ? "default" : "amber"
                  }
                  className="capitalize"
                >
                  {viewingCategory.status}
                </Badge>
              </div>

              <p className="text-sm leading-relaxed text-[#065F46]/85">
                {viewingCategory.description}
              </p>

              {viewingCategory.examples &&
                viewingCategory.examples.length > 0 && (
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/35 p-3">
                    <p className="text-[11px] font-semibold tracking-wider text-[#065F46]/80 uppercase">
                      Accepted Waste Examples
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {viewingCategory.examples.map((ex) => (
                        <span
                          key={ex}
                          className="inline-flex items-center rounded-lg border border-[#064E3B]/12 bg-white px-2.5 py-1 text-xs font-medium text-[#064E3B]"
                        >
                          {ex}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              <dl className="divide-y divide-[#064E3B]/10 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 px-4">
                <div className="flex items-center justify-between py-2.5 text-xs">
                  <dt className="font-medium text-[#065F46]/80">Price per kg</dt>
                  <dd className="font-bold text-[#064E3B]">
                    ${viewingCategory.pricePerKg.toFixed(2)} / kg
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 text-xs">
                  <dt className="font-medium text-[#065F46]/80">
                    Collection Requests
                  </dt>
                  <dd className="font-semibold text-[#064E3B]">
                    {isLoadingView
                      ? "Checking..."
                      : `${viewingCategory.usageCount} linked`}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 text-xs">
                  <dt className="font-medium text-[#065F46]/80">Last Updated</dt>
                  <dd className="font-medium text-[#064E3B]">
                    {new Date(viewingCategory.updatedAt).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingCategory;
                    setViewingCategory(null);
                    openEditModal(target);
                  }}
                  className="rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  Edit Category
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deletingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#064E3B]/10 pb-3">
              <h3 className="text-lg font-bold text-[#064E3B]">
                {deletingCategory.isUsed
                  ? "Cannot Permanently Delete Category"
                  : "Delete Waste Category"}
              </h3>
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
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

              {deletingCategory.isUsed ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                  <p className="font-semibold">
                    &ldquo;{deletingCategory.name}&rdquo; is already used in{" "}
                    {deletingCategory.usageCount > 0
                      ? `${deletingCategory.usageCount} existing collection request${
                          deletingCategory.usageCount === 1 ? "" : "s"
                        }`
                      : "existing collection requests"}
                    .
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
                    Permanent deletion is unavailable to preserve historical
                    request snapshots and saved prices. You can deactivate this
                    category so it no longer appears in new customer pickup
                    requests.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#065F46]/90">
                  Are you sure you want to permanently delete{" "}
                  <span className="font-semibold text-[#064E3B]">
                    &ldquo;{deletingCategory.name}&rdquo;
                  </span>
                  ? This action cannot be undone.
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingCategory(null)}
                  disabled={isDeleting}
                  className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                >
                  Cancel
                </button>

                {deletingCategory.isUsed ? (
                  deletingCategory.status === "active" && (
                    <button
                      type="button"
                      onClick={() => void handleDeactivateCategory()}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <PowerOff className="h-3.5 w-3.5" />
                      )}
                      <span>Deactivate Category</span>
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
