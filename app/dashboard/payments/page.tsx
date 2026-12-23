"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Eye,
  Loader2,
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
import {
  fetchMyPaymentById,
  fetchMyPayments,
  type PaymentRecord,
} from "@/lib/payments-api";
import type { PaymentStatus } from "@/lib/pickup-requests-api";

const PAYMENT_STATUS_BADGE: Record<
  PaymentStatus,
  "default" | "secondary" | "outline" | "amber" | "blue"
> = {
  PAID: "default",
  PENDING: "blue",
  FAILED: "amber",
  UNPAID: "outline",
};

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(
    null
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    fetchMyPayments(statusFilter)
      .then((data) => {
        if (!isCancelled) {
          setPayments(data);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load your payment history."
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
  }, [statusFilter]);

  const handleOpenDetail = async (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setIsLoadingDetail(true);
    try {
      const fresh = await fetchMyPaymentById(payment.id);
      setSelectedPayment(fresh);
    } catch {
      // Keep list record if detail refresh fails
    } finally {
      setIsLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#064E3B]/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <Badge>Payments</Badge>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
            Payment History
          </h2>
          <p className="mt-1 text-sm text-[#065F46]/80">
            Review your Stripe payment attempts, verified transactions, and
            linked waste collection requests.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setIsLoading(true);
            setStatusFilter(e.target.value);
          }}
          aria-label="Filter payments by status"
          className="rounded-xl border border-[#064E3B]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#064E3B] focus:border-[#047857] focus:outline-none"
        >
          <option value="all">All Payment Statuses</option>
          <option value="PAID">PAID</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
          <option value="UNPAID">UNPAID</option>
        </select>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Transactions ({payments.length})</CardTitle>
          <CardDescription>
            Showing payment transactions associated with your account.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-14 text-sm text-[#065F46]/80">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
              <span>Loading payment history...</span>
            </div>
          ) : payments.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#064E3B]/20 bg-[#ECFDF5]/40 py-14 text-center">
              <CreditCard className="h-8 w-8 text-[#047857]" />
              <p className="mt-3 text-sm font-semibold text-[#064E3B]">
                No payment transactions yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#065F46]/80">
                Once an operator confirms the final fee for a collected request,
                you can pay securely via Stripe from your request details page.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#064E3B]/10 text-xs font-semibold text-[#065F46]/75 uppercase">
                    <th className="py-3 pr-4">Request #</th>
                    <th className="py-3 pr-4">Transaction ID</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Payment Method</th>
                    <th className="py-3 pr-4">Payment Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/10">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-[#ECFDF5]/40">
                      <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#064E3B]">
                        <Link
                          href={`/dashboard/requests/${payment.requestId}`}
                          className="hover:text-[#047857] hover:underline"
                        >
                          #{payment.requestNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#065F46]">
                        {payment.transactionId ?? "Pending webhook"}
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-bold text-[#047857]">
                        ${payment.amount.toFixed(2)}{" "}
                        {payment.currency.toUpperCase()}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#065F46]">
                        {payment.paymentMethod}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#065F46]/85">
                        {new Date(
                          payment.paidAt ?? payment.createdAt
                        ).toLocaleString()}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={
                            PAYMENT_STATUS_BADGE[payment.status] ?? "outline"
                          }
                        >
                          {payment.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void handleOpenDetail(payment)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#064E3B]/15 px-3 py-1.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Detail Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#064E3B]/15 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#064E3B]/10 pb-3">
              <div>
                <Badge
                  variant={
                    PAYMENT_STATUS_BADGE[selectedPayment.status] ?? "outline"
                  }
                >
                  {selectedPayment.status}
                </Badge>
                <h3 className="mt-2 text-lg font-bold text-[#064E3B]">
                  Payment Transaction Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#065F46]/70 hover:bg-[#ECFDF5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isLoadingDetail ? (
              <div className="flex items-center justify-center py-8 text-xs text-[#065F46]/80">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#047857]" />
                <span>Refreshing transaction record...</span>
              </div>
            ) : (
              <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[#065F46]/75">Request Number</dt>
                  <dd className="mt-0.5 font-mono font-bold text-[#064E3B]">
                    #{selectedPayment.requestNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#065F46]/75">Amount</dt>
                  <dd className="mt-0.5 text-sm font-extrabold text-[#047857]">
                    ${selectedPayment.amount.toFixed(2)}{" "}
                    {selectedPayment.currency.toUpperCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#065F46]/75">Transaction ID</dt>
                  <dd className="mt-0.5 font-mono break-all text-[#064E3B]">
                    {selectedPayment.transactionId ?? "Not assigned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#065F46]/75">Payment Method</dt>
                  <dd className="mt-0.5 font-semibold text-[#064E3B]">
                    {selectedPayment.paymentMethod}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[#065F46]/75">
                    Stripe Checkout Session ID
                  </dt>
                  <dd className="mt-0.5 font-mono break-all text-[#065F46]">
                    {selectedPayment.stripeCheckoutSessionId}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#065F46]/75">Verification</dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-semibold text-[#064E3B]">
                    {selectedPayment.verified ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
                        <span>Webhook Verified</span>
                      </>
                    ) : (
                      <span>Not verified</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#065F46]/75">
                    {selectedPayment.paidAt ? "Paid Date" : "Created Date"}
                  </dt>
                  <dd className="mt-0.5 text-[#064E3B]">
                    {new Date(
                      selectedPayment.paidAt ?? selectedPayment.createdAt
                    ).toLocaleString()}
                  </dd>
                </div>
                {selectedPayment.failureReason && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 sm:col-span-2">
                    <span className="font-semibold">Note:</span>{" "}
                    {selectedPayment.failureReason}
                  </div>
                )}
              </dl>
            )}

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-[#064E3B]/10 pt-4">
              <Link
                href={`/dashboard/requests/${selectedPayment.requestId}`}
                className="rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                View Request Details
              </Link>
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="rounded-xl border border-[#064E3B]/15 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
