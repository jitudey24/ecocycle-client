"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Send,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/app/components/ui/card";
import { fetchActiveAreas, type ServiceArea } from "@/lib/areas-api";
import {
  fetchActiveCategories,
  resolveCategoryImageUrl,
  type WasteCategory,
} from "@/lib/categories-api";
import {
  createPickupRequest,
  PICKUP_TIME_SLOTS,
  uploadWasteItemImage,
  type PickupRequestRecord,
} from "@/lib/pickup-requests-api";

interface CategoryItemDraft {
  estimatedWeightKg: string;
  description: string;
  wasteImageUrl: string;
  uploadingImage: boolean;
  uploadError: string | null;
}

const MODAL_STEPS = [
  { number: 1, title: "Materials" },
  { number: 2, title: "Pickup details" },
  { number: 3, title: "Review" },
] as const;

interface RequestPickupModalProps {
  isOpen: boolean;
  initialCategoryId?: string;
  onClose: () => void;
  onSuccess?: (request: PickupRequestRecord) => void;
}

export function RequestPickupModal({
  isOpen,
  initialCategoryId,
  onClose,
  onSuccess,
}: RequestPickupModalProps) {
  if (!isOpen) return null;

  return (
    <RequestPickupModalInner
      key={initialCategoryId ?? "default"}
      initialCategoryId={initialCategoryId}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function RequestPickupModalInner({
  initialCategoryId,
  onClose,
  onSuccess,
}: Omit<RequestPickupModalProps, "isOpen">) {
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Step 1: Materials
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialCategoryId ? [initialCategoryId] : []
  );
  const [itemDrafts, setItemDrafts] = useState<Record<string, CategoryItemDraft>>(
    () =>
      initialCategoryId
        ? {
            [initialCategoryId]: {
              estimatedWeightKg: "5",
              description: "",
              wasteImageUrl: "",
              uploadingImage: false,
              uploadError: null,
            },
          }
        : {}
  );

  // Step 2: Pickup details
  const [pickupAddress, setPickupAddress] = useState("");
  const [areaId, setAreaId] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState<string>(PICKUP_TIME_SLOTS[0]);
  const [instructions, setInstructions] = useState("");

  // Submit & Feedback
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] =
    useState<PickupRequestRecord | null>(null);

  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([fetchActiveCategories(), fetchActiveAreas()])
      .then(([activeCategories, activeAreas]) => {
        if (isCancelled) return;
        const validCats = activeCategories.filter((c) => c.status === "active");
        const validAreas = activeAreas.filter((a) => a.status === "active");
        setCategories(validCats);
        setAreas(validAreas);

        if (
          initialCategoryId &&
          !validCats.some((c) => c.id === initialCategoryId)
        ) {
          setSelectedIds([]);
          setItemDrafts({});
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load active categories and service areas."
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingData(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [initialCategoryId]);

  const selectedCategories = useMemo(
    () => categories.filter((c) => selectedIds.includes(c.id)),
    [categories, selectedIds]
  );

  const selectedArea = useMemo(
    () => areas.find((a) => a.id === areaId) ?? null,
    [areas, areaId]
  );

  const toggleCategory = (categoryId: string) => {
    setStepError(null);
    setSelectedIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );

    setItemDrafts((prev) => {
      if (prev[categoryId]) return prev;
      return {
        ...prev,
        [categoryId]: {
          estimatedWeightKg: "5",
          description: "",
          wasteImageUrl: "",
          uploadingImage: false,
          uploadError: null,
        },
      };
    });
  };

  const updateDraft = (
    categoryId: string,
    patch: Partial<CategoryItemDraft>
  ) => {
    setItemDrafts((prev) => ({
      ...prev,
      [categoryId]: {
        ...(prev[categoryId] ?? {
          estimatedWeightKg: "5",
          description: "",
          wasteImageUrl: "",
          uploadingImage: false,
          uploadError: null,
        }),
        ...patch,
      },
    }));
  };

  const handleWasteImageUpload = async (
    categoryId: string,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];
    if (!allowedTypes.includes(file.type)) {
      updateDraft(categoryId, {
        uploadError: "Only JPEG, PNG, WebP, or GIF images are allowed.",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      updateDraft(categoryId, {
        uploadError: "Image size must not exceed 5 MB.",
      });
      return;
    }

    updateDraft(categoryId, { uploadingImage: true, uploadError: null });
    try {
      const imageUrl = await uploadWasteItemImage(file);
      updateDraft(categoryId, {
        wasteImageUrl: imageUrl,
        uploadingImage: false,
        uploadError: null,
      });
    } catch (error) {
      updateDraft(categoryId, {
        uploadingImage: false,
        uploadError:
          error instanceof Error ? error.message : "Image upload failed.",
      });
    }
  };

  const reviewItems = useMemo(() => {
    return selectedCategories.map((cat) => {
      const draft = itemDrafts[cat.id];
      const weight = Number(draft?.estimatedWeightKg ?? 0);
      const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0;
      const estimatedFee = Math.round(safeWeight * cat.pricePerKg * 100) / 100;
      return {
        category: cat,
        weight: safeWeight,
        description: draft?.description?.trim() ?? "",
        wasteImageUrl: draft?.wasteImageUrl?.trim() ?? "",
        estimatedFee,
      };
    });
  }, [selectedCategories, itemDrafts]);

  const totalEstimatedWeight = useMemo(
    () =>
      Math.round(
        reviewItems.reduce((sum, item) => sum + item.weight, 0) * 100
      ) / 100,
    [reviewItems]
  );

  const totalEstimatedFee = useMemo(
    () =>
      Math.round(
        reviewItems.reduce((sum, item) => sum + item.estimatedFee, 0) * 100
      ) / 100,
    [reviewItems]
  );

  const handleNextStep = () => {
    setStepError(null);

    if (step === 1) {
      if (selectedCategories.length === 0) {
        setStepError("Please select at least one waste category.");
        return;
      }

      for (const cat of selectedCategories) {
        const draft = itemDrafts[cat.id];
        if (draft?.uploadingImage) {
          setStepError(
            `Please wait for the image upload for "${cat.name}" to finish.`
          );
          return;
        }
        const weight = Number(draft?.estimatedWeightKg);
        if (!Number.isFinite(weight) || weight <= 0) {
          setStepError(
            `Please enter an estimated weight greater than 0 kg for "${cat.name}".`
          );
          return;
        }
      }

      setStep(2);
      return;
    }

    if (step === 2) {
      if (pickupAddress.trim().length < 5) {
        setStepError("Pickup address must be at least 5 characters.");
        return;
      }
      if (!areaId || !selectedArea) {
        setStepError("Please select an active service area.");
        return;
      }
      if (!preferredDate || preferredDate < todayDate) {
        setStepError("Please select a preferred pickup date (today or later).");
        return;
      }
      if (!timeSlot) {
        setStepError("Please select a preferred time slot.");
        return;
      }

      setStep(3);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting || submittedRequest) return;
    setStepError(null);
    setIsSubmitting(true);

    try {
      const created = await createPickupRequest({
        items: reviewItems.map((item) => ({
          categoryId: item.category.id,
          estimatedWeightKg: item.weight,
          ...(item.description ? { description: item.description } : {}),
          ...(item.wasteImageUrl ? { wasteImageUrl: item.wasteImageUrl } : {}),
        })),
        areaId,
        pickupAddress: pickupAddress.trim(),
        preferredDate,
        timeSlot,
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
      });
      setSubmittedRequest(created);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("ecocycle:requests-updated"));
      }
      onSuccess?.(created);
    } catch (error) {
      setStepError(
        error instanceof Error
          ? error.message
          : "Unable to submit pickup request."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-3 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#064E3B]/15 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#064E3B]/10 px-5 py-4 sm:px-6">
          <div>
            <Badge>Request Waste Collection</Badge>
            <h3 className="mt-1.5 text-lg font-bold text-[#064E3B]">
              {submittedRequest
                ? "Pickup Request Confirmed"
                : `Step ${step} of 3: ${MODAL_STEPS[step - 1].title}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#065F46] hover:bg-[#ECFDF5] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3-Step Indicator */}
        {!submittedRequest && !isLoadingData && !loadError && (
          <div className="shrink-0 border-b border-[#064E3B]/10 bg-[#ECFDF5]/40 px-5 py-3 sm:px-6">
            <ol className="grid grid-cols-3 gap-2">
              {MODAL_STEPS.map((s) => {
                const isCurrent = step === s.number;
                const isCompleted = step > s.number;
                return (
                  <li
                    key={s.number}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      isCurrent
                        ? "border-[#047857] bg-white text-[#064E3B] shadow-xs"
                        : isCompleted
                        ? "border-[#047857]/30 bg-[#047857] text-white"
                        : "border-[#064E3B]/10 bg-white/60 text-[#065F46]/65"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isCurrent
                          ? "bg-[#064E3B] text-white"
                          : isCompleted
                          ? "bg-white text-[#047857]"
                          : "bg-[#ECFDF5] text-[#065F46]"
                      }`}
                    >
                      {isCompleted ? <Check className="h-3 w-3" /> : s.number}
                    </span>
                    <span className="truncate">{s.title}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {isLoadingData ? (
            <div className="flex flex-col items-center justify-center py-16 text-sm text-[#065F46]/80">
              <Loader2 className="h-7 w-7 animate-spin text-[#047857]" />
              <p className="mt-3 font-medium">
                Loading active materials and service areas...
              </p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center py-10 text-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <p className="mt-3 text-sm font-semibold text-red-700">
                {loadError}
              </p>
            </div>
          ) : submittedRequest ? (
            /* Success Screen Inside Same Modal */
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h4 className="mt-4 text-xl font-bold text-[#064E3B]">
                Pickup Request Submitted!
              </h4>
              <p className="mt-1.5 max-w-md text-sm text-[#065F46]/85">
                Your waste collection request has been created and is now
                awaiting operator assignment.
              </p>

              <div className="mt-5 rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/60 px-6 py-4">
                <p className="text-[11px] font-semibold text-[#065F46]/75 uppercase">
                  Request Number
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#064E3B]">
                  {submittedRequest.requestNumber}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#047857]">
                  Estimated Fee: ${submittedRequest.totalEstimatedFee.toFixed(2)}{" "}
                  ({submittedRequest.totalEstimatedWeightKg} kg)
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  Done
                </button>
                <Link
                  href={`/dashboard/requests/${submittedRequest.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 px-4 py-2.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                >
                  <span>View Request Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {stepError && (
                <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{stepError}</span>
                </div>
              )}

              {/* STEP 1 — Materials (Select Categories + Weight + Optional Notes/Photo) */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
                      Select Waste Categories
                    </p>
                    {categories.length === 0 ? (
                      <div className="mt-2 rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 p-8 text-center text-xs text-[#065F46]/80">
                        No active waste categories available right now.
                      </div>
                    ) : (
                      <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {categories.map((cat) => {
                          const isSelected = selectedIds.includes(cat.id);
                          const imgSrc = resolveCategoryImageUrl(cat.imageUrl);
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => toggleCategory(cat.id)}
                              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                                isSelected
                                  ? "border-[#047857] bg-[#ECFDF5]/70 ring-2 ring-[#047857]/20"
                                  : "border-[#064E3B]/15 bg-white hover:border-[#047857]/40"
                              }`}
                            >
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={cat.name}
                                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                                  <Tags className="h-5 w-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="truncate text-sm font-bold text-[#064E3B]">
                                    {cat.name}
                                  </p>
                                  <span className="shrink-0 text-xs font-bold text-[#047857]">
                                    ${cat.pricePerKg}/kg
                                  </span>
                                </div>
                                <p className="mt-0.5 line-clamp-1 text-xs text-[#065F46]/75">
                                  {cat.description}
                                </p>
                              </div>
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  isSelected
                                    ? "bg-[#047857] text-white"
                                    : "bg-[#ECFDF5] text-[#064E3B]"
                                }`}
                              >
                                {isSelected ? (
                                  <Check className="h-3 w-3" />
                                ) : (
                                  "+"
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Quantity & Optional Photo per Selected Material */}
                  {selectedCategories.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
                        Estimated Quantity &amp; Optional Photo
                      </p>
                      {selectedCategories.map((cat) => {
                        const draft = itemDrafts[cat.id] ?? {
                          estimatedWeightKg: "5",
                          description: "",
                          wasteImageUrl: "",
                          uploadingImage: false,
                          uploadError: null,
                        };
                        const weightNum = Number(draft.estimatedWeightKg);
                        const subtotal =
                          Number.isFinite(weightNum) && weightNum > 0
                            ? Math.round(weightNum * cat.pricePerKg * 100) / 100
                            : 0;

                        return (
                          <div
                            key={cat.id}
                            className="rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/35 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-[#064E3B]">
                                  {cat.name}
                                </span>
                                <Badge>${cat.pricePerKg} / kg</Badge>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs font-bold text-[#047857]">
                                  Est: ${subtotal.toFixed(2)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleCategory(cat.id)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>

                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label className="block text-xs font-semibold text-[#064E3B]">
                                  Estimated Weight (kg) *
                                </label>
                                <input
                                  type="number"
                                  min="0.1"
                                  step="0.1"
                                  required
                                  value={draft.estimatedWeightKg}
                                  onChange={(e) =>
                                    updateDraft(cat.id, {
                                      estimatedWeightKg: e.target.value,
                                    })
                                  }
                                  className="mt-1 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3 py-2 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-semibold text-[#064E3B]">
                                  Optional Note
                                </label>
                                <input
                                  type="text"
                                  value={draft.description}
                                  onChange={(e) =>
                                    updateDraft(cat.id, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="e.g. 2 bags of bottles"
                                  className="mt-1 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3 py-2 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              {draft.wasteImageUrl ? (
                                <img
                                  src={draft.wasteImageUrl}
                                  alt={`${cat.name} preview`}
                                  className="h-11 w-11 rounded-lg object-cover ring-1 ring-[#064E3B]/15"
                                />
                              ) : (
                                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#047857] ring-1 ring-[#064E3B]/15">
                                  <ImagePlus className="h-4 w-4" />
                                </div>
                              )}

                              <label className="cursor-pointer rounded-xl border border-dashed border-[#064E3B]/25 bg-white px-3 py-2 text-xs font-medium text-[#065F46] hover:bg-[#ECFDF5]">
                                {draft.uploadingImage ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>Uploading...</span>
                                  </span>
                                ) : draft.wasteImageUrl ? (
                                  "Replace Photo"
                                ) : (
                                  "Upload Photo (Optional)"
                                )}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp,image/gif"
                                  disabled={draft.uploadingImage}
                                  onChange={(e) =>
                                    void handleWasteImageUpload(cat.id, e)
                                  }
                                  className="sr-only"
                                />
                              </label>

                              {draft.wasteImageUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDraft(cat.id, { wasteImageUrl: "" })
                                  }
                                  className="text-xs font-semibold text-red-600"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            {draft.uploadError && (
                              <p className="mt-1.5 text-xs font-medium text-red-600">
                                {draft.uploadError}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2 — Pickup details */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Active Service Area *
                      </label>
                      <select
                        value={areaId}
                        onChange={(e) => setAreaId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      >
                        <option value="">
                          {areas.length === 0
                            ? "No active service areas available"
                            : "Select an active service area"}
                        </option>
                        {areas.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.name} ({area.city})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Pickup Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        placeholder="House, Road, Block / Apartment"
                        className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      />
                    </div>
                  </div>

                  {selectedArea && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#047857]/20 bg-[#ECFDF5]/60 p-3 text-xs text-[#064E3B]">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                      <div>
                        <p className="font-semibold">
                          {selectedArea.name} — {selectedArea.city}
                        </p>
                        <p className="mt-0.5 text-[#065F46]/80">
                          {selectedArea.description}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Preferred Pickup Date *
                      </label>
                      <input
                        type="date"
                        min={todayDate}
                        required
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Preferred Time Slot *
                      </label>
                      <select
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      >
                        {PICKUP_TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#064E3B]">
                      Additional Instructions (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Gate code, floor number, or special handling notes..."
                      className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3 — Review & Submit */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#064E3B]">
                      Materials Summary
                    </h4>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#064E3B]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit Materials</span>
                    </button>
                  </div>

                  <div className="divide-y divide-[#064E3B]/10 rounded-xl border border-[#064E3B]/10">
                    {reviewItems.map((item) => {
                      const img =
                        item.wasteImageUrl ||
                        resolveCategoryImageUrl(item.category.imageUrl);
                      return (
                        <div
                          key={item.category.id}
                          className="flex items-center justify-between gap-3 p-3.5"
                        >
                          <div className="flex items-center gap-3">
                            {img ? (
                              <img
                                src={img}
                                alt={item.category.name}
                                className="h-11 w-11 rounded-lg object-cover ring-1 ring-[#064E3B]/10"
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                                <Tags className="h-5 w-5" />
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-bold text-[#064E3B]">
                                {item.category.name}
                              </p>
                              <p className="text-xs text-[#065F46]/80">
                                {item.weight} kg × ${item.category.pricePerKg}/kg
                              </p>
                              {item.description && (
                                <p className="text-[11px] text-[#065F46]/70">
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
                        Total Estimated Fee ({totalEstimatedWeight} kg)
                      </span>
                      <span className="text-base font-bold text-[#047857]">
                        ${totalEstimatedFee.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/35 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[#064E3B]">
                        Pickup Details
                      </h4>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#064E3B]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit Pickup Details</span>
                      </button>
                    </div>

                    <dl className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-[#065F46]/75">Service Area</dt>
                        <dd className="font-semibold text-[#064E3B]">
                          {selectedArea
                            ? `${selectedArea.name} (${selectedArea.city})`
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#065F46]/75">Pickup Address</dt>
                        <dd className="font-semibold text-[#064E3B]">
                          {pickupAddress}
                        </dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#047857]" />
                        <span className="font-semibold text-[#064E3B]">
                          {preferredDate}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#047857]" />
                        <span className="font-semibold text-[#064E3B]">
                          {timeSlot}
                        </span>
                      </div>
                    </dl>

                    {instructions.trim() && (
                      <p className="mt-2.5 border-t border-[#064E3B]/10 pt-2 text-xs text-[#065F46]/85">
                        <span className="font-semibold text-[#064E3B]">
                          Instructions:
                        </span>{" "}
                        {instructions}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {!isLoadingData && !loadError && !submittedRequest && (
          <div className="flex shrink-0 items-center justify-between border-t border-[#064E3B]/10 bg-white px-5 py-4 sm:px-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError(null);
                  setStep((prev) => prev - 1);
                }}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#064E3B] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>
                  {isSubmitting ? "Submitting..." : "Confirm & Submit Request"}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
