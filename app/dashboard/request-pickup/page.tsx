"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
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

const STEPS = [
  { number: 1, title: "Select Categories" },
  { number: 2, title: "Estimated Quantity" },
  { number: 3, title: "Pickup Details" },
  { number: 4, title: "Review Request" },
  { number: 5, title: "Submit Request" },
] as const;

function RequestPickupContent() {
  const searchParams = useSearchParams();
  const initialCategoryId = searchParams.get("categoryId") ?? "";

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Step 1 & 2 state
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialCategoryId ? [initialCategoryId] : []
  );
  const [itemDrafts, setItemDrafts] = useState<Record<string, CategoryItemDraft>>(
    {}
  );

  // Step 3 state
  const [pickupAddress, setPickupAddress] = useState("");
  const [areaId, setAreaId] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState<string>(PICKUP_TIME_SLOTS[0]);
  const [instructions, setInstructions] = useState("");

  // Navigation & submission state
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] =
    useState<PickupRequestRecord | null>(null);

  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([fetchActiveCategories(), fetchActiveAreas()])
      .then(([activeCategories, activeAreas]) => {
        if (!isCancelled) {
          const validCats = activeCategories.filter(
            (c) => c.status === "active"
          );
          const validAreas = activeAreas.filter((a) => a.status === "active");
          setCategories(validCats);
          setAreas(validAreas);

          if (initialCategoryId) {
            const exists = validCats.some((c) => c.id === initialCategoryId);
            if (!exists) {
              setSelectedIds([]);
            } else {
              setItemDrafts((prev) => ({
                ...prev,
                [initialCategoryId]: prev[initialCategoryId] ?? {
                  estimatedWeightKg: "5",
                  description: "",
                  wasteImageUrl: "",
                  uploadingImage: false,
                  uploadError: null,
                },
              }));
            }
          }
          setLoadError(null);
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
    setSelectedIds((prev) => {
      if (prev.includes(categoryId)) {
        return prev.filter((id) => id !== categoryId);
      }
      return [...prev, categoryId];
    });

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

  const validateAndNext = () => {
    setStepError(null);

    if (step === 1) {
      if (selectedCategories.length === 0) {
        setStepError("Please select at least one waste category to continue.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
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
      setStep(3);
      return;
    }

    if (step === 3) {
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
      setStep(4);
      return;
    }

    if (step === 4) {
      setStep(5);
    }
  };

  const handleSubmitRequest = async () => {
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
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] transition-colors hover:text-[#064E3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Customer Overview</span>
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:p-6">
        <Badge>New Collection Request</Badge>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
          Request Waste Collection
        </h2>
        <p className="mt-1 text-sm text-[#065F46]/80">
          Complete the steps below to schedule a doorstep waste pickup.
        </p>

        {/* 5-Step Progress Indicator */}
        {!submittedRequest && (
          <ol className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {STEPS.map((s) => {
              const isCurrent = step === s.number;
              const isCompleted = step > s.number;
              return (
                <li
                  key={s.number}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? "border-[#047857] bg-[#ECFDF5] text-[#064E3B]"
                      : isCompleted
                      ? "border-[#047857]/30 bg-[#047857] text-white"
                      : "border-[#064E3B]/10 bg-white text-[#065F46]/65"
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
        )}
      </div>

      {/* Loading / Error Initial States */}
      {isLoadingData ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-sm text-[#065F46]/80">
            <Loader2 className="h-7 w-7 animate-spin text-[#047857]" />
            <p className="mt-3 font-medium">
              Loading active categories and service areas...
            </p>
          </CardContent>
        </Card>
      ) : loadError ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <AlertCircle className="h-8 w-8 text-red-600" />
            <p className="mt-3 text-sm font-semibold text-red-700">
              {loadError}
            </p>
          </CardContent>
        </Card>
      ) : submittedRequest ? (
        /* Submission Success Card */
        <Card className="border-[#047857]/25">
          <CardContent className="flex flex-col items-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/20">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-[#064E3B]">
              Pickup Request Submitted!
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-[#065F46]/85">
              Your waste collection request has been received and is now pending
              operator assignment.
            </p>

            <div className="mt-5 rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/60 px-6 py-4">
              <p className="text-xs font-medium text-[#065F46]/75 uppercase">
                Generated Request Number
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
              <Link
                href={`/dashboard/requests/${submittedRequest.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
              >
                <span>View Submitted Request</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard/requests"
                className="rounded-xl border border-[#064E3B]/15 px-5 py-2.5 text-sm font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                My Collection Requests
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              Step {step}: {STEPS[step - 1].title}
            </CardTitle>
            <CardDescription>
              {step === 1 &&
                "Select one or more active waste categories for collection."}
              {step === 2 &&
                "Provide estimated weights (kg), optional notes, and optional waste photos."}
              {step === 3 &&
                "Enter your pickup address, active service area, preferred date, and time slot."}
              {step === 4 &&
                "Review your items, unit prices, total estimated fee, and pickup details."}
              {step === 5 &&
                "Confirm and submit your waste collection request."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {stepError && (
              <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{stepError}</span>
              </div>
            )}

            {/* STEP 1 — Select Waste Categories */}
            {step === 1 && (
              <>
                {categories.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 p-10 text-center">
                    <Tags className="mx-auto h-8 w-8 text-[#047857]" />
                    <p className="mt-2 text-sm font-semibold text-[#064E3B]">
                      No Active Waste Categories Available
                    </p>
                    <p className="mt-1 text-xs text-[#065F46]/80">
                      Pickup requests will be available once active categories
                      are published.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((cat) => {
                      const isSelected = selectedIds.includes(cat.id);
                      const imgSrc = resolveCategoryImageUrl(cat.imageUrl);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className={`flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                            isSelected
                              ? "border-[#047857] bg-[#ECFDF5]/60 ring-2 ring-[#047857]/25"
                              : "border-[#064E3B]/10 bg-white hover:border-[#047857]/40"
                          }`}
                        >
                          <div className="relative h-36 w-full bg-[#ECFDF5]">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={cat.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#047857]/70">
                                <Tags className="h-9 w-9" />
                              </div>
                            )}

                            <span
                              className={`absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shadow-sm ${
                                isSelected
                                  ? "bg-[#047857] text-white"
                                  : "bg-white/90 text-[#064E3B]"
                              }`}
                            >
                              {isSelected ? <Check className="h-3.5 w-3.5" /> : "+"}
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-sm font-bold text-[#064E3B]">
                                  {cat.name}
                                </h4>
                                <span className="shrink-0 text-xs font-bold text-[#047857]">
                                  ${cat.pricePerKg} / kg
                                </span>
                              </div>
                              <p className="mt-1.5 line-clamp-2 text-xs text-[#065F46]/80">
                                {cat.description}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* STEP 2 — Estimated Waste Quantity */}
            {step === 2 && (
              <div className="space-y-4">
                {selectedCategories.map((cat) => {
                  const draft = itemDrafts[cat.id] ?? {
                    estimatedWeightKg: "5",
                    description: "",
                    wasteImageUrl: "",
                    uploadingImage: false,
                    uploadError: null,
                  };
                  return (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-[#064E3B]/15 bg-[#ECFDF5]/30 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#064E3B]/10 pb-3">
                        <div className="flex items-center gap-3">
                          <h4 className="text-sm font-bold text-[#064E3B]">
                            {cat.name}
                          </h4>
                          <Badge>${cat.pricePerKg} / kg</Badge>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                            className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#064E3B]">
                            Optional Description
                          </label>
                          <input
                            type="text"
                            value={draft.description}
                            onChange={(e) =>
                              updateDraft(cat.id, {
                                description: e.target.value,
                              })
                            }
                            placeholder="e.g. 2 bags of sorted bottles"
                            className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="block text-xs font-semibold text-[#064E3B]">
                          Optional Waste Image (via ImgBB)
                        </label>
                        <div className="mt-1.5 flex flex-wrap items-center gap-3">
                          {draft.wasteImageUrl ? (
                            <img
                              src={draft.wasteImageUrl}
                              alt={`${cat.name} waste preview`}
                              className="h-14 w-14 rounded-xl object-cover ring-1 ring-[#064E3B]/15"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-[#047857] ring-1 ring-[#064E3B]/15">
                              <ImagePlus className="h-5 w-5" />
                            </div>
                          )}

                          <label className="cursor-pointer rounded-xl border border-dashed border-[#064E3B]/25 bg-white px-4 py-2.5 text-xs font-medium text-[#065F46] hover:bg-[#ECFDF5]">
                            {draft.uploadingImage ? (
                              <span className="inline-flex items-center gap-1.5">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Uploading to ImgBB...</span>
                              </span>
                            ) : draft.wasteImageUrl ? (
                              "Replace Uploaded Image"
                            ) : (
                              "Upload Waste Photo (Optional)"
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
                              className="text-xs font-semibold text-red-600 hover:text-red-700"
                            >
                              Clear Photo
                            </button>
                          )}
                        </div>
                        {draft.uploadError && (
                          <p className="mt-1.5 text-xs font-medium text-red-600">
                            {draft.uploadError}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* STEP 3 — Pickup Information */}
            {step === 3 && (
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
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#047857]/20 bg-[#ECFDF5]/60 p-3.5 text-xs text-[#064E3B]">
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

            {/* STEP 4 — Review Request */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#064E3B]">
                    Selected Categories &amp; Fee Breakdown
                  </h4>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#064E3B]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Items</span>
                  </button>
                </div>

                <div className="divide-y divide-[#064E3B]/10 rounded-2xl border border-[#064E3B]/10">
                  {reviewItems.map((item) => {
                    const img =
                      item.wasteImageUrl ||
                      resolveCategoryImageUrl(item.category.imageUrl);
                    return (
                      <div
                        key={item.category.id}
                        className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          {img ? (
                            <img
                              src={img}
                              alt={item.category.name}
                              className="h-12 w-12 rounded-xl object-cover ring-1 ring-[#064E3B]/10"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                              <Tags className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-[#064E3B]">
                              {item.category.name}
                            </p>
                            <p className="text-xs text-[#065F46]/80">
                              {item.weight} kg × ${item.category.pricePerKg} / kg
                            </p>
                            {item.description && (
                              <p className="mt-0.5 text-xs text-[#065F46]/70">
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

                  <div className="flex items-center justify-between bg-[#ECFDF5]/60 p-4">
                    <div>
                      <p className="text-xs font-semibold text-[#065F46]">
                        Total Estimated Fee ({totalEstimatedWeight} kg)
                      </p>
                      <p className="text-[11px] text-[#065F46]/75">
                        Final verified amount will be confirmed on the backend.
                      </p>
                    </div>
                    <p className="text-lg font-bold text-[#064E3B]">
                      ${totalEstimatedFee.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/35 p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#064E3B]">
                      Pickup Information
                    </h4>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#064E3B]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit Pickup Info</span>
                    </button>
                  </div>

                  <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-[#065F46]/75">
                        Service Area
                      </dt>
                      <dd className="mt-0.5 font-semibold text-[#064E3B]">
                        {selectedArea
                          ? `${selectedArea.name} (${selectedArea.city})`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-[#065F46]/75">
                        Pickup Address
                      </dt>
                      <dd className="mt-0.5 font-semibold text-[#064E3B]">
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
                    <p className="mt-3 border-t border-[#064E3B]/10 pt-2.5 text-xs text-[#065F46]/85">
                      <span className="font-semibold text-[#064E3B]">
                        Instructions:
                      </span>{" "}
                      {instructions}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 5 — Final Confirmation & Submit */}
            {step === 5 && (
              <div className="space-y-4 rounded-2xl border border-[#047857]/20 bg-[#ECFDF5]/50 p-6">
                <h4 className="text-base font-bold text-[#064E3B]">
                  Confirm Waste Collection Request
                </h4>
                <p className="text-sm leading-relaxed text-[#065F46]/85">
                  You are about to submit a pickup request for{" "}
                  <span className="font-semibold text-[#064E3B]">
                    {reviewItems.length} categor
                    {reviewItems.length === 1 ? "y" : "ies"}
                  </span>{" "}
                  ({totalEstimatedWeight} kg estimated) in{" "}
                  <span className="font-semibold text-[#064E3B]">
                    {selectedArea?.name}
                  </span>{" "}
                  on{" "}
                  <span className="font-semibold text-[#064E3B]">
                    {preferredDate}
                  </span>{" "}
                  ({timeSlot}).
                </p>
                <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-[#064E3B]/10">
                  <span className="font-medium text-[#065F46]">
                    Estimated Total Fee
                  </span>
                  <span className="text-lg font-bold text-[#047857]">
                    ${totalEstimatedFee.toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between border-t border-[#064E3B]/10 pt-4">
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
                  <span>Previous</span>
                </button>
              ) : (
                <div />
              )}

              {step < 5 ? (
                <button
                  type="button"
                  onClick={validateAndNext}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
                >
                  <span>Next Step</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSubmitRequest()}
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function RequestPickupPage() {
  return (
    <Suspense fallback={null}>
      <RequestPickupContent />
    </Suspense>
  );
}
