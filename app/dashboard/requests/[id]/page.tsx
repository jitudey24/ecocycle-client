"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Loader2,
  MapPin,
  Receipt,
  Recycle,
  Tags,
  X,
  XCircle,
} from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card";
import { RequestTimeline } from "@/app/components/pickup/RequestTimeline";
import { createStripeCheckoutSession } from "@/lib/payments-api";
import {
  cancelMyPickupRequest,
  fetchMyPickupRequestById,
  type PickupRequestRecord,
  type PickupRequestStatus,
} from "@/lib/pickup-requests-api";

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

function CustomerRequestDetailsContent() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id ?? "";
  const [request, setRequest] = useState<PickupRequestRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    if (!requestId) return;
    let isCancelled = false;

    fetchMyPickupRequestById(requestId)
      .then((data) => {
        if (!isCancelled) {
          setRequest(data);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load pickup request details."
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
  }, [requestId]);

  const handlePayNow = async () => {
    if (!request || isInitiatingPayment) return;
    setIsInitiatingPayment(true);
    setPaymentError(null);

    try {
      const session = await createStripeCheckoutSession(request.id);
      window.location.href = session.checkoutUrl;
    } catch (error) {
      setPaymentError(
        error instanceof Error
          ? error.message
          : "Unable to initiate Stripe payment. Please try again."
      );
      setIsInitiatingPayment(false);
    }
  };

  const canPayNow =
    request !== null &&
    request.status === "AWAITING_PAYMENT" &&
    request.paymentStatus !== "PAID";

  const canCancelRequest =
    request !== null &&
    ["REQUESTED", "APPROVED", "SCHEDULED"].includes(request.status);

  const handleConfirmCancel = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!request || isCancelling) return;

    const trimmed = cancelReason.trim();
    if (trimmed.length > 0 && trimmed.length < 3) {
      setCancelError("Reason must be at least 3 characters if provided.");
      return;
    }

    setIsCancelling(true);
    setCancelError(null);
    try {
      const updated = await cancelMyPickupRequest(request.id, trimmed || undefined);
      setRequest(updated);
      setIsCancelModalOpen(false);
      setCancelReason("");
      window.dispatchEvent(new Event("ecocycle:requests-updated"));
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : "Unable to cancel this pickup request. Please try again."
      );
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/requests"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] transition-colors hover:text-[#064E3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Requests</span>
        </Link>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16 text-sm text-[#065F46]/80">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
            <span>Loading request details...</span>
          </CardContent>
        </Card>
      ) : errorMessage || !request ? (
        <Card>
          <CardContent className="flex items-center gap-2.5 py-10 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{errorMessage ?? "Pickup request not found."}</span>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <Badge>Request #{request.requestNumber}</Badge>
                <CardTitle className="mt-2 text-xl">
                  Collection Request Details
                </CardTitle>
                <CardDescription>
                  Submitted on {new Date(request.createdAt).toLocaleString()}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={STATUS_BADGE_MAP[request.status] ?? "amber"}>
                  {request.status}
                </Badge>
                <Badge
                  variant={
                    request.paymentStatus === "PAID" ? "default" : "outline"
                  }
                >
                  {request.paymentStatus}
                </Badge>
                {canCancelRequest && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelError(null);
                      setIsCancelModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel Request</span>
                  </button>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <RequestTimeline request={request} />

              {request.status === "CANCELLED" && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-red-200/80 bg-red-50/70 px-4 py-3 text-xs text-red-800">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="font-semibold">
                      Collection Request Cancelled
                      {request.cancelledAt
                        ? ` on ${new Date(request.cancelledAt).toLocaleString()}`
                        : ""}
                    </p>
                    {request.cancellationReason && (
                      <p className="mt-0.5 text-red-700/90">
                        Reason: {request.cancellationReason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Pickup Details */}
              <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="flex items-center gap-1 font-medium text-[#065F46]/75">
                    <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Service Area &amp; Address</span>
                  </dt>
                  <dd className="mt-1 font-semibold text-[#064E3B]">
                    {request.areaSnapshot.areaName} ({request.areaSnapshot.city})
                  </dd>
                  <dd className="mt-0.5 text-[#065F46]/85">
                    {request.pickupAddress}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1 font-medium text-[#065F46]/75">
                    <Calendar className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Preferred Date</span>
                  </dt>
                  <dd className="mt-1 font-semibold text-[#064E3B]">
                    {request.preferredDate}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1 font-medium text-[#065F46]/75">
                    <Clock className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Time Slot</span>
                  </dt>
                  <dd className="mt-1 font-semibold text-[#064E3B]">
                    {request.timeSlot}
                  </dd>
                </div>
              </dl>

              {request.instructions && (
                <div className="rounded-xl border border-[#064E3B]/10 bg-white px-4 py-3 text-xs text-[#065F46]/90">
                  <span className="font-semibold text-[#064E3B]">
                    Additional Instructions:
                  </span>{" "}
                  {request.instructions}
                </div>
              )}

              {/* Saved Category Snapshots */}
              <div>
                <h4 className="mb-3 text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
                  Estimated Waste Categories (Saved Price Snapshots)
                </h4>
                <div className="divide-y divide-[#064E3B]/10 rounded-2xl border border-[#064E3B]/10">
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
                              className="h-12 w-12 rounded-xl object-cover ring-1 ring-[#064E3B]/10"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                              <Tags className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-[#064E3B]">
                              {item.categoryName}
                            </p>
                            <p className="text-xs text-[#065F46]/80">
                              Estimated: {item.estimatedWeightKg} kg × $
                              {item.pricePerKg.toFixed(2)} / kg
                            </p>
                            {item.description && (
                              <p className="mt-0.5 text-xs text-[#065F46]/70">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="text-sm font-bold text-[#064E3B]">
                          ${item.estimatedFee.toFixed(2)} USD
                        </p>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between bg-[#ECFDF5]/60 p-4">
                    <span className="text-xs font-semibold text-[#065F46]">
                      Total Estimated Fee ({request.totalEstimatedWeightKg} kg)
                    </span>
                    <span className="text-base font-bold text-[#064E3B]">
                      ${request.totalEstimatedFee.toFixed(2)} USD
                    </span>
                  </div>
                </div>
              </div>

              {/* Final Collection Fee (USD) */}
              <div>
                <h4 className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
                  <Receipt className="h-3.5 w-3.5 text-[#047857]" />
                  <span>Final Collection Fee Breakdown (USD)</span>
                </h4>

                {request.finalFeeDetails ? (
                  <div className="overflow-hidden rounded-2xl border border-[#047857]/25 bg-white shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#064E3B]/10 bg-[#ECFDF5]/50 px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-[#065F46]">
                        <span>
                          Request:{" "}
                          <strong className="font-mono text-[#064E3B]">
                            #{request.requestNumber}
                          </strong>
                        </span>
                        <span>
                          Status:{" "}
                          <strong className="text-[#064E3B]">
                            {request.status}
                          </strong>
                        </span>
                        <span>
                          Payment:{" "}
                          <strong className="text-[#064E3B]">
                            {request.paymentStatus}
                          </strong>
                        </span>
                      </div>
                      <span className="text-[#065F46]/80">
                        Calculated:{" "}
                        {new Date(
                          request.finalFeeDetails.calculatedAt
                        ).toLocaleString()}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-xs">
                        <thead className="border-b border-[#064E3B]/10 bg-white text-[11px] font-bold text-[#065F46]/75 uppercase">
                          <tr>
                            <th className="px-4 py-3">Category</th>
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
                        <tbody className="divide-y divide-[#064E3B]/10">
                          {request.finalFeeDetails.breakdown.map((item) => (
                            <tr key={item.categoryId}>
                              <td className="px-4 py-3 font-semibold text-[#064E3B]">
                                {item.categoryName}
                              </td>
                              <td className="px-4 py-3 text-right text-[#065F46]">
                                {item.actualWeightKg} kg
                              </td>
                              <td className="px-4 py-3 text-right text-[#065F46]">
                                ${item.pricePerKg.toFixed(2)} / kg
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-[#064E3B]">
                                ${item.subtotal.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#064E3B]/10 bg-[#ECFDF5]/70 px-4 py-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#064E3B]">
                        <DollarSign className="h-4 w-4 text-[#047857]" />
                        <span>
                          Final Collection Fee (
                          {request.finalFeeDetails.totalActualWeightKg} kg
                          actual)
                        </span>
                      </div>
                      <span className="text-xl font-extrabold text-[#047857]">
                        ${request.finalFeeDetails.finalFee.toFixed(2)} USD
                      </span>
                    </div>

                    {/* Customer Payment Action / Verified Status */}
                    {canPayNow && (
                      <div className="border-t border-[#064E3B]/10 bg-white p-4">
                        {paymentError && (
                          <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                            <span>{paymentError}</span>
                          </div>
                        )}

                        {request.paymentStatus === "FAILED" && (
                          <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
                            <span>
                              Your previous payment attempt failed or was
                              cancelled. You can retry securely via Stripe
                              Checkout.
                            </span>
                          </div>
                        )}

                        {request.paymentStatus === "PENDING" && (
                          <div className="mb-3 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900">
                            <Clock className="h-4 w-4 shrink-0 text-blue-700" />
                            <span>
                              A payment attempt is currently pending Stripe
                              verification. If you cancelled Checkout, click Pay
                              Now to start a new session.
                            </span>
                          </div>
                        )}

                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="text-xs text-[#065F46]">
                            <p className="font-bold text-[#064E3B]">
                              Ready for Payment via Stripe
                            </p>
                            <p className="mt-0.5">
                              Amount is verified on the server from your actual
                              collected weights.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handlePayNow()}
                            disabled={isInitiatingPayment}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
                          >
                            {isInitiatingPayment ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CreditCard className="h-4 w-4" />
                            )}
                            <span>
                              {isInitiatingPayment
                                ? "Redirecting to Stripe..."
                                : `Pay Now ($${request.finalFeeDetails.finalFee.toFixed(2)} USD)`}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                    {request.paymentStatus === "PAID" && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#064E3B]/10 bg-white px-4 py-3 text-xs">
                        <div className="flex items-center gap-2 font-semibold text-[#047857]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>
                            Payment Verified
                            {request.paidAt
                              ? ` on ${new Date(request.paidAt).toLocaleString()}`
                              : ""}
                          </span>
                        </div>
                        <Link
                          href="/dashboard/payments"
                          className="font-semibold text-[#064E3B] underline hover:text-[#047857]"
                        >
                          View Payment History
                        </Link>
                      </div>
                    )}
                  </div>
                ) : request.status === "REJECTED" ||
                  request.status === "CANCELLED" ? (
                  <div className="rounded-2xl border border-[#064E3B]/10 bg-gray-50 p-4 text-xs text-[#065F46]/80">
                    No final collection fee applies because this request is{" "}
                    <span className="font-semibold">{request.status}</span>.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 p-5 text-xs text-[#065F46]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#064E3B]">
                        Final Collection Fee Pending Confirmation
                      </p>
                      <Badge variant="outline">
                        Payment: {request.paymentStatus}
                      </Badge>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#065F46]/85">
                      Your final collection fee in USD ($) will be calculated
                      from actual collected weights and confirmed by the assigned
                      operator once collection is completed. The estimated total
                      shown above is preliminary only.
                    </p>
                  </div>
                )}
              </div>

              {/* Waste Sorting & Recycling Status (Read-only Customer View) */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#065F46]/75 uppercase">
                    <Recycle className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Waste Sorting &amp; Recycling Progress</span>
                  </h4>
                  <Badge variant={STATUS_BADGE_MAP[request.status] ?? "outline"}>
                    {request.status}
                  </Badge>
                </div>

                {Array.isArray(request.recyclingRecords) &&
                request.recyclingRecords.length > 0 ? (
                  <div className="overflow-hidden rounded-2xl border border-[#064E3B]/15 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#064E3B]/10 bg-[#ECFDF5]/50 px-4 py-3 text-xs text-[#065F46]">
                      <span>
                        Request:{" "}
                        <strong className="font-mono text-[#064E3B]">
                          #{request.requestNumber}
                        </strong>
                      </span>
                      <span>
                        Overall Status:{" "}
                        <strong className="text-[#064E3B]">
                          {request.status}
                        </strong>
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-xs">
                        <thead className="border-b border-[#064E3B]/10 bg-white text-[11px] font-bold text-[#065F46]/75 uppercase">
                          <tr>
                            <th className="px-4 py-3">Waste Category</th>
                            <th className="px-4 py-3 text-right">
                              Actual Weight
                            </th>
                            <th className="px-4 py-3 text-right">
                              Recyclable
                            </th>
                            <th className="px-4 py-3 text-right">
                              Non-Recyclable
                            </th>
                            <th className="px-4 py-3">Recycling Center</th>
                            <th className="px-4 py-3">Notes</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Processed Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#064E3B]/10">
                          {request.recyclingRecords.map((rec) => (
                            <tr key={rec.categoryId}>
                              <td className="px-4 py-3 font-semibold text-[#064E3B]">
                                {rec.categoryName}
                              </td>
                              <td className="px-4 py-3 text-right text-[#065F46]">
                                {rec.actualCollectedWeightKg} kg
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-[#047857]">
                                {rec.status === "PROCESSED"
                                  ? `${rec.recycledWeightKg ?? 0} kg`
                                  : "Pending"}
                              </td>
                              <td className="px-4 py-3 text-right text-[#065F46]">
                                {rec.status === "PROCESSED"
                                  ? `${rec.nonRecycledWeightKg ?? 0} kg`
                                  : "Pending"}
                              </td>
                              <td className="px-4 py-3 text-[#065F46]">
                                {rec.recyclingCenterName || "—"}
                              </td>
                              <td className="px-4 py-3 text-[#065F46]">
                                {rec.notes || "—"}
                              </td>
                              <td className="px-4 py-3">
                                <Badge
                                  variant={
                                    rec.status === "PROCESSED"
                                      ? "default"
                                      : "amber"
                                  }
                                >
                                  {rec.status}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-[11px] text-[#065F46]/80">
                                {rec.processedAt
                                  ? new Date(rec.processedAt).toLocaleString()
                                  : "Pending"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 p-4 text-xs text-[#065F46]/85">
                    Waste sorting and recycling details will appear here after
                    payment verification and operator processing.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Customer Cancellation Confirmation Modal */}
      {isCancelModalOpen && request && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#064E3B]">
                  Cancel Pickup Request
                </h3>
                <p className="mt-1 text-xs text-[#065F46]/80">
                  Request{" "}
                  <span className="font-mono font-bold text-[#064E3B]">
                    #{request.requestNumber}
                  </span>{" "}
                  (currently{" "}
                  <span className="font-semibold">{request.status}</span>)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                disabled={isCancelling}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#065F46]/70 hover:bg-[#ECFDF5] hover:text-[#064E3B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCancel} className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-[#065F46]/90">
                Are you sure you want to cancel this collection request? Once
                cancelled, it cannot be reopened or assigned for pickup.
              </p>

              <div>
                <label
                  htmlFor="cancel-reason-input"
                  className="block text-xs font-semibold text-[#064E3B]"
                >
                  Cancellation Reason (Optional)
                </label>
                <textarea
                  id="cancel-reason-input"
                  rows={3}
                  maxLength={500}
                  value={cancelReason}
                  onChange={(e) => {
                    setCancelReason(e.target.value);
                    if (cancelError) setCancelError(null);
                  }}
                  placeholder="E.g., Schedule changed, will request pickup later."
                  disabled={isCancelling}
                  className="mt-1.5 w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] placeholder:text-[#065F46]/45 focus:border-[#047857] focus:outline-none"
                />
              </div>

              {cancelError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  <span>{cancelError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  disabled={isCancelling}
                  className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-60"
                >
                  Keep Request
                </button>
                <button
                  type="submit"
                  disabled={isCancelling}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {isCancelling ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isCancelling ? "Cancelling..." : "Confirm Cancel"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerRequestDetailsPage() {
  return (
    <Suspense fallback={null}>
      <CustomerRequestDetailsContent />
    </Suspense>
  );
}
