"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Receipt,
  Tags,
  UserCheck,
  X,
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import { RequestTimeline } from "@/app/components/pickup/RequestTimeline";
import { CompleteRequestButton } from "@/app/components/pickup/CompleteRequestButton";
import {
  confirmOperatorFinalFee,
  fetchOperatorFinalFee,
  fetchOperatorPickupRequestById,
  PICKUP_TIME_SLOTS,
  recordOperatorWasteCollection,
  scheduleOperatorPickupRequest,
  type CalculatedFinalFeeSummary,
  type PickupRequestRecord,
} from "@/lib/pickup-requests-api";

function OperatorRequestDetailsContent() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id ?? "";
  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [request, setRequest] = useState<PickupRequestRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Step 2: Schedule Form State
  const [confirmedDate, setConfirmedDate] = useState("");
  const [confirmedTimeSlot, setConfirmedTimeSlot] = useState<string>(
    PICKUP_TIME_SLOTS[0]
  );
  const [isScheduling, setIsScheduling] = useState(false);

  // Step 3: Record Waste Collection Form State
  const [actualWeights, setActualWeights] = useState<Record<string, string>>(
    {}
  );
  const [collectionDate, setCollectionDate] = useState(todayDate);
  const [collectionNotes, setCollectionNotes] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState("");
  const [isConfirmCollectOpen, setIsConfirmCollectOpen] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);

  // Step 4: Final Fee Calculation & Confirmation State
  const [finalFeeSummary, setFinalFeeSummary] =
    useState<CalculatedFinalFeeSummary | null>(null);
  const [finalFeeError, setFinalFeeError] = useState<string | null>(null);
  const [isConfirmFeeOpen, setIsConfirmFeeOpen] = useState(false);
  const [isConfirmingFee, setIsConfirmingFee] = useState(false);

  useEffect(() => {
    if (!requestId) return;
    let isCancelled = false;

    fetchOperatorPickupRequestById(requestId)
      .then((data) => {
        if (isCancelled) return;
        setRequest(data);
        setConfirmedDate(
          data.confirmedDate ||
            (data.preferredDate >= todayDate ? data.preferredDate : todayDate)
        );
        setConfirmedTimeSlot(
          data.confirmedTimeSlot || data.timeSlot || PICKUP_TIME_SLOTS[0]
        );
        const initialWeights: Record<string, string> = {};
        for (const item of data.items) {
          initialWeights[item.categoryId] = String(
            item.actualWeightKg ?? item.estimatedWeightKg
          );
        }
        setActualWeights(initialWeights);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load assigned collection request details."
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
  }, [requestId, todayDate]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  useEffect(() => {
    if (!request || request.status !== "COLLECTED") {
      return;
    }

    let isCancelled = false;

    fetchOperatorFinalFee(request.id)
      .then((summary) => {
        if (!isCancelled) {
          setFinalFeeSummary(summary);
          setFinalFeeError(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setFinalFeeError(
            error instanceof Error
              ? error.message
              : "Unable to calculate final collection fee."
          );
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [request]);

  const handleScheduleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!request || isScheduling) return;
    setActionError(null);
    setActionSuccess(null);

    if (!confirmedDate || confirmedDate < todayDate) {
      setActionError("Confirmed pickup date cannot be in the past.");
      return;
    }

    if (!confirmedTimeSlot.trim()) {
      setActionError("Please select a confirmed pickup time slot.");
      return;
    }

    setIsScheduling(true);
    try {
      const updated = await scheduleOperatorPickupRequest(request.id, {
        confirmedDate,
        confirmedTimeSlot,
      });
      setRequest(updated);
      setActionSuccess(
        `Pickup schedule confirmed for ${updated.confirmedDate} (${updated.confirmedTimeSlot}).`
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to confirm pickup schedule."
      );
    } finally {
      setIsScheduling(false);
    }
  };

  const handleProofFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];
    if (!allowedTypes.includes(file.type)) {
      setActionError(
        "Invalid proof image format. Only JPEG, PNG, WebP, and GIF are allowed."
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setActionError("Proof image size must not exceed 5 MB.");
      return;
    }

    if (proofPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(proofPreviewUrl);
    }

    setActionError(null);
    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
  };

  const handleOpenCollectConfirm = (event: React.FormEvent) => {
    event.preventDefault();
    if (!request) return;
    setActionError(null);
    setActionSuccess(null);

    for (const item of request.items) {
      const raw = actualWeights[item.categoryId];
      const num = Number(raw);
      if (raw === undefined || raw.trim() === "" || !Number.isFinite(num) || num < 0) {
        setActionError(
          `Please enter a valid non-negative actual weight (kg) for "${item.categoryName}".`
        );
        return;
      }
    }

    if (!collectionDate) {
      setActionError("Please select the collection date.");
      return;
    }

    setIsConfirmCollectOpen(true);
  };

  const totalEnteredActualWeight = useMemo(() => {
    if (!request) return 0;
    const sum = request.items.reduce((acc, item) => {
      const val = Number(actualWeights[item.categoryId] ?? 0);
      return acc + (Number.isFinite(val) && val >= 0 ? val : 0);
    }, 0);
    return Math.round(sum * 100) / 100;
  }, [request, actualWeights]);

  const handleConfirmCollect = async () => {
    if (!request || isCollecting) return;
    setIsCollecting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const updated = await recordOperatorWasteCollection(request.id, {
        items: request.items.map((item) => ({
          categoryId: item.categoryId,
          actualWeightKg: Number(actualWeights[item.categoryId]),
        })),
        collectionDate,
        notes: collectionNotes.trim() || undefined,
        imageFile: proofFile,
      });

      setFinalFeeSummary(null);
      setFinalFeeError(null);
      setRequest(updated);
      setIsConfirmCollectOpen(false);
      setProofFile(null);
      setActionSuccess(
        `Waste collection recorded (${updated.collection?.totalActualWeightKg ?? totalEnteredActualWeight} kg). Status updated to COLLECTED.`
      );
    } catch (error) {
      setIsConfirmCollectOpen(false);
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to record waste collection."
      );
    } finally {
      setIsCollecting(false);
    }
  };

  const handleConfirmFinalFee = async () => {
    if (!request || isConfirmingFee || request.status !== "COLLECTED") return;
    setIsConfirmingFee(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const updated = await confirmOperatorFinalFee(request.id);
      setFinalFeeSummary(null);
      setFinalFeeError(null);
      setRequest(updated);
      setIsConfirmFeeOpen(false);
      setActionSuccess(
        `Final collection fee of $${(updated.finalFee ?? 0).toFixed(2)} USD confirmed. Request status updated to AWAITING_PAYMENT.`
      );
    } catch (error) {
      setIsConfirmFeeOpen(false);
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to confirm final collection fee."
      );
    } finally {
      setIsConfirmingFee(false);
    }
  };

  const canSchedule =
    request !== null &&
    (request.status === "APPROVED" || request.status === "ASSIGNED");
  const canCollect = request !== null && request.status === "SCHEDULED";
  const isCollectedOrBeyond =
    request !== null &&
    (request.status === "COLLECTED" ||
      request.status === "AWAITING_PAYMENT" ||
      request.status === "PAID" ||
      request.status === "RECYCLING" ||
      request.status === "COMPLETED");
  const isLoadingFinalFee =
    request !== null &&
    request.status === "COLLECTED" &&
    finalFeeError === null &&
    finalFeeSummary?.requestId !== request.id;

  const canConfirmFinalFee =
    request !== null &&
    request.status === "COLLECTED" &&
    !request.finalFeeDetails &&
    finalFeeSummary !== null &&
    !finalFeeSummary.isConfirmed;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/operator/requests"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] transition-colors hover:text-[#064E3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Assigned Requests</span>
        </Link>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16 text-sm text-[#065F46]/80">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
            <span>Loading assigned request details...</span>
          </CardContent>
        </Card>
      ) : errorMessage || !request ? (
        <Card>
          <CardContent className="flex items-center gap-2.5 py-10 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{errorMessage ?? "Assigned request not found."}</span>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Action Feedback Alerts */}
          {actionSuccess && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#047857]/25 bg-white px-4 py-3 text-sm text-[#064E3B] shadow-sm">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
                <span>{actionSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionSuccess(null)}
                aria-label="Dismiss message"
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
                aria-label="Dismiss error"
                className="rounded-lg p-1 text-red-700 hover:bg-red-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 1: View Request Information */}
          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <Badge>Request #{request.requestNumber}</Badge>
                <CardTitle className="mt-2 text-xl">
                  Collection Request &amp; Operations
                </CardTitle>
                <CardDescription>
                  Created on {new Date(request.createdAt).toLocaleString()}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {request.status === "COMPLETED" ? (
                  <Badge variant="default">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Completed</span>
                  </Badge>
                ) : (
                  <Badge variant="blue">{request.status}</Badge>
                )}
                <Badge
                  variant={
                    request.paymentStatus === "PAID" ? "default" : "outline"
                  }
                >
                  {request.paymentStatus}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <RequestTimeline request={request} />

              {/* Customer, Pickup, and Operator Info */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                  <h4 className="font-bold tracking-wider text-[#064E3B] uppercase">
                    Customer Information
                  </h4>
                  <p className="mt-2 text-sm font-bold text-[#064E3B]">
                    {request.customer.name}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[#065F46]">
                    <Mail className="h-3.5 w-3.5 text-[#047857]" />
                    <span>{request.customer.email}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[#065F46]">
                    <Phone className="h-3.5 w-3.5 text-[#047857]" />
                    <span>{request.customer.phone || "Not provided"}</span>
                  </p>
                </div>

                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                  <h4 className="font-bold tracking-wider text-[#064E3B] uppercase">
                    Pickup Details
                  </h4>
                  <p className="mt-2 flex items-center gap-1.5 font-semibold text-[#064E3B]">
                    <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                    <span>
                      {request.areaSnapshot.areaName} (
                      {request.areaSnapshot.city})
                    </span>
                  </p>
                  <p className="mt-1 text-[#065F46]">
                    {request.pickupAddress}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[#065F46]">
                    <Calendar className="h-3.5 w-3.5 text-[#047857]" />
                    <span>
                      Preferred: {request.preferredDate} • {request.timeSlot}
                    </span>
                  </p>
                  {request.confirmedDate && (
                    <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#047857]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        Confirmed: {request.confirmedDate} •{" "}
                        {request.confirmedTimeSlot}
                      </span>
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                  <h4 className="font-bold tracking-wider text-[#064E3B] uppercase">
                    Assigned Operator
                  </h4>
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-[#064E3B]">
                    <UserCheck className="h-4 w-4 text-[#047857]" />
                    <span>{request.assignedOperator?.name ?? "You"}</span>
                  </p>
                  {request.assignedOperator?.email && (
                    <p className="mt-1 text-[#065F46]">
                      {request.assignedOperator.email}
                    </p>
                  )}
                  {request.assignedOperator?.phone && (
                    <p className="mt-0.5 text-[#065F46]">
                      {request.assignedOperator.phone}
                    </p>
                  )}
                </div>
              </div>

              {request.instructions && (
                <div className="rounded-xl border border-[#064E3B]/10 bg-white px-4 py-3 text-xs text-[#065F46]">
                  <span className="font-bold text-[#064E3B]">
                    Customer Instructions:
                  </span>{" "}
                  {request.instructions}
                </div>
              )}

              {/* Saved Waste Categories & Price Snapshots */}
              <div>
                <h4 className="mb-2 text-xs font-bold tracking-wider text-[#065F46]/75 uppercase">
                  Waste Categories (Saved Historical Price Snapshots)
                </h4>
                <div className="divide-y divide-[#064E3B]/10 rounded-xl border border-[#064E3B]/10">
                  {request.items.map((item) => {
                    const img = item.wasteImageUrl || item.categoryImage;
                    return (
                      <div
                        key={item.categoryId}
                        className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          {img ? (
                            <img
                              src={img}
                              alt={item.categoryName}
                              className="h-14 w-14 rounded-xl object-cover ring-1 ring-[#064E3B]/10"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                              <Tags className="h-6 w-6" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-[#064E3B]">
                              {item.categoryName}
                            </p>
                            <p className="text-xs text-[#065F46]/80">
                              Estimated: {item.estimatedWeightKg} kg • Saved
                              Rate: ${item.pricePerKg.toFixed(2)} / kg
                            </p>
                            {item.actualWeightKg !== undefined && (
                              <p className="mt-0.5 text-xs font-semibold text-[#047857]">
                                Actual Collected: {item.actualWeightKg} kg
                              </p>
                            )}
                            {item.description && (
                              <p className="mt-0.5 text-xs text-[#065F46]/75">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-xs text-[#065F46]/75">
                            Est. Fee: ${item.estimatedFee.toFixed(2)}
                          </p>
                          {item.actualFee !== undefined && (
                            <p className="text-sm font-bold text-[#047857]">
                              Actual: ${item.actualFee.toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#ECFDF5]/60 p-4">
                    <span className="text-xs font-semibold text-[#065F46]">
                      Estimated Total ({request.totalEstimatedWeightKg} kg): $
                      {request.totalEstimatedFee.toFixed(2)} USD
                    </span>
                    {request.finalFeeDetails ? (
                      <span className="text-sm font-bold text-[#047857]">
                        Confirmed Final Fee ({request.finalFeeDetails.totalActualWeightKg}{" "}
                        kg): ${request.finalFeeDetails.finalFee.toFixed(2)} USD
                      </span>
                    ) : request.collection ? (
                      <span className="text-sm font-bold text-[#047857]">
                        Calculated Subtotal ({request.collection.totalActualWeightKg}{" "}
                        kg): ${request.collection.totalActualFee.toFixed(2)} USD
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 2: Confirm Pickup Schedule */}
          {canSchedule && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <CalendarCheck className="h-5 w-5 text-[#047857]" />
                  <div>
                    <CardTitle>Confirm Pickup Schedule</CardTitle>
                    <CardDescription>
                      Confirm the pickup date and time slot with the customer to
                      move this request to SCHEDULED.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleScheduleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Confirmed Pickup Date *
                      </label>
                      <input
                        type="date"
                        min={todayDate}
                        required
                        value={confirmedDate}
                        onChange={(e) => setConfirmedDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Confirmed Pickup Time Slot *
                      </label>
                      <select
                        value={confirmedTimeSlot}
                        onChange={(e) => setConfirmedTimeSlot(e.target.value)}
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

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isScheduling}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
                    >
                      {isScheduling ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CalendarCheck className="h-4 w-4" />
                      )}
                      <span>
                        {isScheduling
                          ? "Confirming..."
                          : "Confirm Pickup Schedule"}
                      </span>
                    </button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Record Waste Collection */}
          {canCollect && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <PackageCheck className="h-5 w-5 text-[#047857]" />
                  <div>
                    <CardTitle>Record Waste Collection</CardTitle>
                    <CardDescription>
                      Enter the actual collected weight (kg) for each selected
                      category. Estimated weights and saved unit prices remain
                      preserved.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleOpenCollectConfirm}
                  className="space-y-5"
                >
                  {/* Per-category actual weight inputs */}
                  <div className="space-y-3">
                    {request.items.map((item) => (
                      <div
                        key={item.categoryId}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#064E3B]/15 bg-[#ECFDF5]/35 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#064E3B]">
                            {item.categoryName}
                          </p>
                          <p className="text-xs text-[#065F46]/80">
                            Estimated: {item.estimatedWeightKg} kg • Saved
                            Rate: ${item.pricePerKg} / kg
                          </p>
                        </div>

                        <div className="w-full sm:w-48">
                          <label className="block text-[11px] font-semibold text-[#064E3B]">
                            Actual Weight (kg) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={actualWeights[item.categoryId] ?? ""}
                            onChange={(e) =>
                              setActualWeights((prev) => ({
                                ...prev,
                                [item.categoryId]: e.target.value,
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3 py-2 text-sm font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Collection Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={collectionDate}
                        onChange={(e) => setCollectionDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#064E3B]">
                        Collection Proof Image (Optional)
                      </label>
                      <div className="mt-1.5 flex items-center gap-3">
                        {proofPreviewUrl ? (
                          <img
                            src={proofPreviewUrl}
                            alt="Collection proof preview"
                            className="h-11 w-11 rounded-xl object-cover ring-1 ring-[#064E3B]/15"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#047857]/15">
                            <ImagePlus className="h-5 w-5" />
                          </div>
                        )}

                        <label className="flex-1 cursor-pointer rounded-xl border border-dashed border-[#064E3B]/25 bg-[#ECFDF5]/40 px-3 py-2.5 text-center text-xs font-medium text-[#065F46] hover:bg-[#ECFDF5]">
                          {proofFile
                            ? proofFile.name
                            : "Upload proof photo (JPEG, PNG, WebP, GIF)"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handleProofFileChange}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#064E3B]">
                      Collection Notes (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={collectionNotes}
                      onChange={(e) => setCollectionNotes(e.target.value)}
                      placeholder="Add notes about waste condition, sorting quality, or pickup remarks..."
                      className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 px-3.5 py-2.5 text-sm text-[#064E3B] focus:border-[#047857] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#064E3B]/10 pt-4">
                    <p className="text-xs font-semibold text-[#065F46]">
                      Total Actual Weight:{" "}
                      <span className="text-sm font-bold text-[#047857]">
                        {totalEnteredActualWeight} kg
                      </span>
                    </p>

                    <button
                      type="submit"
                      disabled={isCollecting}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#064E3B] disabled:opacity-60"
                    >
                      <PackageCheck className="h-4 w-4" />
                      <span>Submit Collection Record</span>
                    </button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Recorded Collection Summary (When COLLECTED or COMPLETED) */}
          {isCollectedOrBeyond && request.collection && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#047857]" />
                  <div>
                    <CardTitle>Recorded Collection Details</CardTitle>
                    <CardDescription>
                      Collected on {request.collection.collectionDate} by{" "}
                      {request.collection.collectedBy.name}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                    <p className="font-medium text-[#065F46]/75">
                      Total Actual Weight
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#064E3B]">
                      {request.collection.totalActualWeightKg} kg
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                    <p className="font-medium text-[#065F46]/75">
                      Collection Date
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#064E3B]">
                      {request.collection.collectionDate}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                    <p className="font-medium text-[#065F46]/75">Recorded At</p>
                    <p className="mt-1 text-sm font-bold text-[#064E3B]">
                      {new Date(
                        request.collection.collectedAt
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>

                {request.collection.notes && (
                  <div className="rounded-xl border border-[#064E3B]/10 bg-white px-4 py-3 text-xs text-[#065F46]">
                    <span className="font-bold text-[#064E3B]">
                      Collection Notes:
                    </span>{" "}
                    {request.collection.notes}
                  </div>
                )}

                {request.collection.proofImageUrl && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#064E3B]">
                      Collection Proof Image
                    </p>
                    <img
                      src={request.collection.proofImageUrl}
                      alt="Collection proof"
                      className="h-48 w-auto rounded-2xl object-cover ring-1 ring-[#064E3B]/10"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Step 4: Final Collection Fee Calculation & Confirmation (USD) */}
          {(request.status === "COLLECTED" || request.finalFeeDetails) && (
            <Card>
              <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <Receipt className="h-5 w-5 text-[#047857]" />
                  <div>
                    <CardTitle>
                      {request.finalFeeDetails
                        ? "Confirmed Final Collection Fee (USD)"
                        : "Review & Confirm Final Collection Fee (USD)"}
                    </CardTitle>
                    <CardDescription>
                      {request.finalFeeDetails
                        ? "Final fee calculated from actual collected weights and saved historical rates."
                        : "Calculated on the backend using actual collected weights and saved unit prices. Amounts are read-only."}
                    </CardDescription>
                  </div>
                </div>
                <Badge
                  variant={request.finalFeeDetails ? "amber" : "secondary"}
                >
                  {request.finalFeeDetails ? "AWAITING_PAYMENT" : "PENDING CONFIRMATION"}
                </Badge>
              </CardHeader>

              <CardContent className="space-y-4">
                {request.status === "COLLECTED" && isLoadingFinalFee ? (
                  <div className="flex items-center justify-center py-10 text-sm text-[#065F46]/80">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
                    <span>Calculating final fee breakdown...</span>
                  </div>
                ) : request.status === "COLLECTED" && finalFeeError ? (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    <span>{finalFeeError}</span>
                  </div>
                ) : (
                  (() => {
                    const activeBreakdown =
                      request.finalFeeDetails?.breakdown ??
                      finalFeeSummary?.breakdown ??
                      [];
                    const activeTotalWeight =
                      request.finalFeeDetails?.totalActualWeightKg ??
                      finalFeeSummary?.totalActualWeightKg ??
                      0;
                    const activeFinalFee =
                      request.finalFeeDetails?.finalFee ??
                      finalFeeSummary?.finalFee ??
                      0;
                    const activeCalculatedAt =
                      request.finalFeeDetails?.calculatedAt ??
                      finalFeeSummary?.calculatedAt;

                    return (
                      <div className="space-y-4">
                        <div className="overflow-x-auto rounded-xl border border-[#064E3B]/10">
                          <table className="w-full min-w-[560px] text-left text-xs">
                            <thead className="bg-[#ECFDF5]/60 text-[11px] font-bold tracking-wide text-[#064E3B] uppercase">
                              <tr>
                                <th className="px-4 py-3">Waste Category</th>
                                <th className="px-4 py-3 text-right">
                                  Actual Weight (kg)
                                </th>
                                <th className="px-4 py-3 text-right">
                                  Saved Price / kg
                                </th>
                                <th className="px-4 py-3 text-right">
                                  Subtotal (USD)
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#064E3B]/10 bg-white">
                              {activeBreakdown.map((row) => (
                                <tr key={row.categoryId}>
                                  <td className="px-4 py-3 font-semibold text-[#064E3B]">
                                    {row.categoryName}
                                  </td>
                                  <td className="px-4 py-3 text-right text-[#065F46]">
                                    {row.actualWeightKg} kg
                                  </td>
                                  <td className="px-4 py-3 text-right text-[#065F46]">
                                    ${row.pricePerKg.toFixed(2)} / kg
                                  </td>
                                  <td className="px-4 py-3 text-right font-bold text-[#064E3B]">
                                    ${row.subtotal.toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot className="border-t border-[#064E3B]/15 bg-[#ECFDF5]/70">
                              <tr>
                                <td className="px-4 py-3 font-bold text-[#064E3B]">
                                  Total ({activeBreakdown.length} categories)
                                </td>
                                <td className="px-4 py-3 text-right font-bold text-[#064E3B]">
                                  {activeTotalWeight} kg
                                </td>
                                <td className="px-4 py-3 text-right text-[#065F46]/75">
                                  Currency: USD
                                </td>
                                <td className="px-4 py-3 text-right text-base font-extrabold text-[#047857]">
                                  ${activeFinalFee.toFixed(2)}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>

                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 sm:flex-row sm:items-center">
                          <div className="space-y-1 text-xs text-[#065F46]">
                            <p className="font-semibold text-[#064E3B]">
                              Final Collection Fee:{" "}
                              <span className="text-base font-extrabold text-[#047857]">
                                ${activeFinalFee.toFixed(2)} USD
                              </span>
                            </p>
                            {activeCalculatedAt && (
                              <p>
                                {request.finalFeeDetails
                                  ? "Confirmed on"
                                  : "Calculated at"}{" "}
                                {new Date(activeCalculatedAt).toLocaleString()}
                                {request.finalFeeDetails?.confirmedBy
                                  ? ` by ${request.finalFeeDetails.confirmedBy.name}`
                                  : ""}
                              </p>
                            )}
                            <p className="text-[11px] text-[#065F46]/80">
                              Original estimated fee (${request.totalEstimatedFee.toFixed(2)} USD) and saved category prices remain preserved.
                            </p>
                          </div>

                          {canConfirmFinalFee && (
                            <button
                              type="button"
                              onClick={() => setIsConfirmFeeOpen(true)}
                              disabled={isConfirmingFee}
                              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
                            >
                              <DollarSign className="h-4 w-4" />
                              <span>
                                Confirm Final Fee ($
                                {activeFinalFee.toFixed(2)})
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </CardContent>
            </Card>
          )}

          {/* Step 5: Mark Collection as Completed */}
          {request.status === "PAID" && request.paymentStatus !== "PAID" && (
            <Card>
              <CardContent className="flex items-center gap-2.5 py-6 text-xs text-[#065F46]">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Payment for this request has not been verified yet. The
                  request can be marked as completed once the payment status
                  becomes <span className="font-semibold">PAID</span>.
                </span>
              </CardContent>
            </Card>
          )}

          {request.status === "PAID" && request.paymentStatus === "PAID" && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#047857]" />
                  <div>
                    <CardTitle>Complete Collection</CardTitle>
                    <CardDescription>
                      Payment verified. Once every waste category has been
                      processed in Recycling Records, mark this request as
                      COMPLETED.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                    <p className="font-medium text-[#065F46]/75">Payment</p>
                    <p className="mt-1 text-sm font-bold text-[#047857]">
                      {request.paymentStatus}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                    <p className="font-medium text-[#065F46]/75">
                      Collection Date
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#064E3B]">
                      {request.collection?.collectionDate ?? request.preferredDate}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs">
                    <p className="font-medium text-[#065F46]/75">
                      Waste Categories
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#064E3B]">
                      {request.items.length}
                    </p>
                  </div>
                </div>

                <CompleteRequestButton
                  request={request}
                  size="md"
                  onCompleted={(updated) => setRequest(updated)}
                />
              </CardContent>
            </Card>
          )}

          {request.status === "COMPLETED" && request.completedAt && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#047857]" />
                  <div>
                    <CardTitle>Collection Completed</CardTitle>
                    <CardDescription>
                      This request was marked as COMPLETED on{" "}
                      {new Date(request.completedAt).toLocaleString()}
                      {request.completedBy ? ` by ${request.completedBy.name}` : ""}.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}
        </div>
      )}

      {/* Confirmation Dialog before submitting collection */}
      {isConfirmCollectOpen && request && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#064E3B]">
              Confirm Waste Collection
            </h3>
            <p className="mt-2 text-sm text-[#065F46]/90">
              Submit actual collected weight of{" "}
              <span className="font-bold text-[#064E3B]">
                {totalEnteredActualWeight} kg
              </span>{" "}
              for request{" "}
              <span className="font-mono font-bold">
                {request.requestNumber}
              </span>
              ? This will mark the request as{" "}
              <span className="font-semibold">COLLECTED</span>.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsConfirmCollectOpen(false)}
                disabled={isCollecting}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmCollect()}
                disabled={isCollecting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#064E3B] disabled:opacity-60"
              >
                {isCollecting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {isCollecting ? "Submitting..." : "Confirm & Record"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog before finalizing collection fee */}
      {isConfirmFeeOpen && request && finalFeeSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#064E3B]">
              Confirm Final Collection Fee
            </h3>
            <p className="mt-2 text-sm text-[#065F46]/90">
              Confirm the calculated final fee of{" "}
              <span className="font-bold text-[#047857]">
                ${finalFeeSummary.finalFee.toFixed(2)} USD
              </span>{" "}
              ({finalFeeSummary.totalActualWeightKg} kg actual weight) for
              request{" "}
              <span className="font-mono font-bold">
                {request.requestNumber}
              </span>
              ? This will lock the final amount and move the request to{" "}
              <span className="font-semibold">AWAITING_PAYMENT</span>.
            </p>

            <div className="mt-4 space-y-1.5 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-3 text-xs">
              {finalFeeSummary.breakdown.map((row) => (
                <div
                  key={row.categoryId}
                  className="flex items-center justify-between text-[#065F46]"
                >
                  <span>
                    {row.categoryName} ({row.actualWeightKg} kg × $
                    {row.pricePerKg.toFixed(2)})
                  </span>
                  <span className="font-semibold text-[#064E3B]">
                    ${row.subtotal.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsConfirmFeeOpen(false)}
                disabled={isConfirmingFee}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmFinalFee()}
                disabled={isConfirmingFee}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
              >
                {isConfirmingFee && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {isConfirmingFee ? "Confirming..." : "Confirm Final Fee"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OperatorRequestDetailsPage() {
  return (
    <Suspense fallback={null}>
      <OperatorRequestDetailsContent />
    </Suspense>
  );
}
