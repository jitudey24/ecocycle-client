"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CreditCard, Loader2 } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import {
  cancelStripeCheckoutSession,
  fetchRequestPaymentStatus,
  type RequestPaymentStatusResult,
} from "@/lib/payments-api";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("requestId") ?? "";
  const sessionId = searchParams.get("session_id") ?? undefined;

  const [statusData, setStatusData] =
    useState<RequestPaymentStatusResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    const syncCancelState = async () => {
      if (sessionId) {
        await cancelStripeCheckoutSession(sessionId).catch(() => null);
      }
      if (requestId) {
        const result = await fetchRequestPaymentStatus(
          requestId,
          sessionId
        ).catch(() => null);
        if (!isCancelled && result) {
          setStatusData(result);
        }
      }
    };

    void syncCancelState().finally(() => {
      if (!isCancelled) {
        setIsLoading(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [requestId, sessionId]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Card>
        <CardHeader>
          <Badge variant="amber">Checkout Cancelled</Badge>
          <CardTitle className="mt-2 text-xl">
            Payment Was Not Completed
          </CardTitle>
          <CardDescription>
            Your Stripe Checkout session was cancelled. No verified payment has
            been recorded.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-sm text-[#065F46]/80">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
              <span>Updating payment attempt status...</span>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">
                  Request remains eligible for payment retry
                </p>
                <p className="mt-1 leading-relaxed">
                  {statusData
                    ? `Request #${statusData.requestNumber} remains in ${statusData.requestStatus} status with final fee $${statusData.finalFee.toFixed(2)} ${statusData.currency.toUpperCase()}. You can retry payment anytime.`
                    : "Your collection request remains awaiting payment. Return to your request details page to retry payment."}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-[#064E3B]/10 pt-4">
            {requestId ? (
              <Link
                href={`/dashboard/requests/${requestId}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Retry Payment</span>
              </Link>
            ) : (
              <Link
                href="/dashboard/requests"
                className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to My Requests</span>
              </Link>
            )}

            <Link
              href="/dashboard/payments"
              className="inline-flex items-center gap-2 rounded-xl border border-[#064E3B]/20 px-4 py-2.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
            >
              <span>Payment History</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={null}>
      <PaymentCancelContent />
    </Suspense>
  );
}
