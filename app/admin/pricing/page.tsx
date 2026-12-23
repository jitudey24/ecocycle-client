"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  Search,
  Tags,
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
  fetchAdminCategories,
  resolveCategoryImageUrl,
  updateAdminCategoryPrice,
  type WasteCategory,
} from "@/lib/categories-api";
import {
  INITIAL_PAGINATION,
  useDebouncedValue,
  type PaginationMeta,
} from "@/lib/pagination";

export default function AdminPricingPage() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebouncedValue(searchTerm.trim(), 350);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    fetchAdminCategories({
      search: debouncedSearch,
      status: "all",
      page,
    })
      .then((data) => {
        if (isCancelled) return;
        setCategories(data.categories);
        setPagination(data.pagination);
        if (data.pagination.page !== page) {
          setPage(data.pagination.page);
        }
        setDraftPrices((prev) => {
          const next: Record<string, string> = {};
          for (const cat of data.categories) {
            next[cat.id] = prev[cat.id] ?? String(cat.pricePerKg);
          }
          return next;
        });
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load category pricing."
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
  }, [debouncedSearch, page]);

  const handleDraftChange = (id: string, value: string) => {
    setDraftPrices((prev) => ({ ...prev, [id]: value }));
  };

  const handleSavePrice = async (category: WasteCategory) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const rawValue = draftPrices[category.id] ?? "";
    const parsedPrice = Number(rawValue);

    if (!rawValue.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMessage(
        `Please enter a valid positive price ($/kg) for "${category.name}".`
      );
      return;
    }

    setSavingId(category.id);
    try {
      const updated = await updateAdminCategoryPrice(category.id, parsedPrice);
      setCategories((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setDraftPrices((prev) => ({
        ...prev,
        [updated.id]: String(updated.pricePerKg),
      }));
      setSuccessMessage(
        `Updated "${updated.name}" price to ${updated.pricePerKg} / kg.`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : `Failed to update price for "${category.name}".`
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:p-6">
        <Badge>Admin Pricing</Badge>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
          Waste Category Pricing Management
        </h2>
        <p className="mt-1 text-sm text-[#065F46]/80">
          Update per-kilogram collection rates ($/kg) directly. Changes apply
          immediately to public pricing and new pickup requests while preserving
          historical request snapshots.
        </p>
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

      {/* Pricing Table */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Category Rates ($/ kg)</CardTitle>
            <CardDescription>
              Edit the rate in the New Price column and click Save to update
              MongoDB.
            </CardDescription>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#065F46]/60" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setIsLoading(true);
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search category..."
              className="w-full rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/40 py-2 pr-3 pl-9 text-sm text-[#064E3B] placeholder:text-[#065F46]/55 focus:border-[#047857] focus:bg-white focus:outline-none sm:w-64"
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {isLoading ? (
            <TableRowsSkeleton rows={5} cols={6} />
          ) : categories.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
                <Tags className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No waste categories found
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#065F46]/75">
                {searchTerm
                  ? "No categories match your search query."
                  : "Create waste categories first to manage their pricing here."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#064E3B]/10 text-xs font-semibold tracking-wide text-[#065F46]/75 uppercase">
                    <th className="py-3 pr-4">Category Image</th>
                    <th className="py-3 pr-4">Category Name</th>
                    <th className="py-3 pr-4">Current Price ($/kg)</th>
                    <th className="py-3 pr-4">New Price</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/10">
                  {categories.map((category) => {
                    const imgSrc = resolveCategoryImageUrl(category.imageUrl);
                    const draftValue =
                      draftPrices[category.id] ?? String(category.pricePerKg);
                    const parsedDraft = Number(draftValue);
                    const isUnchanged =
                      Number.isFinite(parsedDraft) &&
                      Math.round(parsedDraft * 100) / 100 ===
                        category.pricePerKg;
                    const isSaving = savingId === category.id;

                    return (
                      <tr
                        key={category.id}
                        className="transition-colors hover:bg-[#ECFDF5]/40"
                      >
                        <td className="py-3.5 pr-4">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={category.name}
                              className="h-11 w-11 rounded-xl object-cover ring-1 ring-[#064E3B]/10"
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/15">
                              <Tags className="h-5 w-5" />
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#064E3B]">
                            {category.name}
                          </p>
                        </td>

                        <td className="py-3.5 pr-4 font-semibold text-[#047857]">
                          ${category.pricePerKg} / kg
                        </td>

                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#065F46]">
                              $
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              value={draftValue}
                              onChange={(e) =>
                                handleDraftChange(category.id, e.target.value)
                              }
                              aria-label={`New price for ${category.name}`}
                              className="w-28 rounded-xl border border-[#064E3B]/20 bg-white px-3 py-1.5 text-sm font-medium text-[#064E3B] focus:border-[#047857] focus:outline-none"
                            />
                          </div>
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
                          <button
                            type="button"
                            onClick={() => void handleSavePrice(category)}
                            disabled={isSaving || isUnchanged}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isSaving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Save className="h-3.5 w-3.5" />
                            )}
                            <span>{isSaving ? "Saving..." : "Save"}</span>
                          </button>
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
    </div>
  );
}
