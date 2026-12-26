"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { ToastViewport, useToast } from "@/app/components/ui/Toast";
import {
  canCompletePickupRequest,
  completeOperatorPickupRequest,
  type PickupRequestRecord,
} from "@/lib/pickup-requests-api";

interface CompleteRequestButtonProps {
  request: PickupRequestRecord;
  /** Called after the backend confirmed completion — refresh the list here. */
  onCompleted?: (updated: PickupRequestRecord) => void | Promise<void>;
  /** Visual size of the trigger button. */
  size?: "sm" | "md";
  className?: string;
  label?: string;
}

/**
 * Self-contained "Mark as Completed" action.
 *
 * Renders nothing unless the request is eligible (payment PAID + request
 * status PAID), so the button disappears by itself once the request reaches
 * COMPLETED. Confirms through a dialog, calls
 * `PATCH /api/v1/operator/requests/:id/complete`, shows a loading state
 * while the call is in flight and reports the outcome with success/error
 * toasts. The backend response (or its error message) drives the feedback —
 * no operator id, role or status transition is ever invented on the client.
 */
export function CompleteRequestButton({
  request,
  onCompleted,
  size = "sm",
  className = "",
  label = "Mark as Completed",
}: CompleteRequestButtonProps) {
  const { toasts, dismissToast, toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const eligible = canCompletePickupRequest(request);

  const handleConfirm = async () => {
    if (isCompleting) return;
    setIsCompleting(true);

    try {
      const updated = await completeOperatorPickupRequest(request.id);
      setIsDialogOpen(false);
      toast.success(
        `Request ${updated.requestNumber} has been marked as completed.`
      );

      try {
        await onCompleted?.(updated);
      } catch {
        // A failed list refresh must not undo the success feedback — the
        // operator can still use the page's Refresh button.
      }
    } catch (error) {
      setIsDialogOpen(false);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to mark this collection request as completed."
      );
    } finally {
      setIsCompleting(false);
    }
  };

  if (!eligible) {
    return null;
  }

  const triggerClass =
    size === "md"
      ? "w-full justify-center px-5 py-2.5 text-sm"
      : "px-3 py-1.5 text-xs";

  return (
    <>
      <button
        type="button"
        onClick={() => setIsDialogOpen(true)}
        disabled={isCompleting}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-[#047857] font-semibold text-white shadow-2xs transition-colors hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-60 ${triggerClass} ${className}`}
      >
        <CheckCircle2 className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} />
        <span>{label}</span>
      </button>

      {/* Confirmation dialog */}
      {isDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-request-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="complete-request-dialog-title"
                className="text-lg font-bold text-[#064E3B]"
              >
                Mark Request as Completed
              </h3>
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                disabled={isCompleting}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-[#065F46]/70 hover:bg-[#ECFDF5] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-sm text-[#065F46]/90">
              Confirm that the collection for request{" "}
              <span className="font-mono font-bold">
                {request.requestNumber}
              </span>{" "}
              ({request.items.map((item) => item.categoryName).join(", ")}) is
              finished? This will move the request to{" "}
              <span className="font-semibold">COMPLETED</span>.
            </p>

            <div className="mt-4 space-y-1 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/40 p-3 text-xs text-[#065F46]">
              <p className="flex items-center justify-between gap-3">
                <span>Customer</span>
                <span className="font-semibold text-[#064E3B]">
                  {request.customer?.name}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span>Pickup address</span>
                <span className="truncate font-semibold text-[#064E3B]">
                  {request.pickupAddress}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span>Collection date</span>
                <span className="font-semibold text-[#064E3B]">
                  {request.collection?.collectionDate ?? request.preferredDate}
                </span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span>Payment</span>
                <span className="font-semibold text-[#047857]">
                  {request.paymentStatus}
                </span>
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                disabled={isCompleting}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirm()}
                disabled={isCompleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCompleting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {isCompleting ? "Completing..." : "Confirm Completion"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
