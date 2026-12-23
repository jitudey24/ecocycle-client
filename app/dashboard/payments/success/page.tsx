// "use client";

// import React, { Suspense, useCallback, useEffect, useState } from "react";
// import Link from "next/link";
// import { useSearchParams } from "next/navigation";
// import {
//   AlertCircle,
//   CheckCircle2,
//   Clock,
//   CreditCard,
//   Loader2,
//   RefreshCw,
// } from "lucide-react";
// import {
//   Badge,
//   Card,
//   CardContent,
//   CardDescription,
//   CardHeader,
//   CardTitle,
// } from "@/app/components/ui/card";
// import {
//   fetchRequestPaymentStatus,
//   type RequestPaymentStatusResult,
// } from "@/lib/payments-api";

// function PaymentSuccessContent() {
//   const searchParams = useSearchParams();
//   const requestId = searchParams.get("requestId") ?? "";
//   const sessionId = searchParams.get("session_id") ?? undefined;

//   const [statusData, setStatusData] =
//     useState<RequestPaymentStatusResult | null>(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isRefreshing, setIsRefreshing] = useState(false);
//   const [errorMessage, setErrorMessage] = useState<string | null>(null);

//   const checkStatus = useCallback(async () => {
//     if (!requestId) {
//       setErrorMessage("Missing pickup request reference.");
//       setIsLoading(false);
//       return;
//     }

//     setIsRefreshing(true);
//     try {
//       const result = await fetchRequestPaymentStatus(requestId, sessionId);
//       setStatusData(result);
//       setErrorMessage(null);
//       if (result.paymentStatus === "PAID") {
//         window.dispatchEvent(new Event("ecocycle:requests-updated"));
//       }
//     } catch (error) {
//       setErrorMessage(
//         error instanceof Error
//           ? error.message
//           : "Unable to verify payment status from server."
//       );
//     } finally {
//       setIsLoading(false);
//       setIsRefreshing(false);
//     }
//   }, [requestId, sessionId]);

//   useEffect(() => {
//     let isCancelled = false;

//     if (!requestId) {
//       return;
//     }

//     fetchRequestPaymentStatus(requestId, sessionId)
//       .then((result) => {
//         if (!isCancelled) {
//           setStatusData(result);
//           setErrorMessage(null);
//           if (result.paymentStatus === "PAID") {
//             window.dispatchEvent(new Event("ecocycle:requests-updated"));
//           }
//         }
//       })
//       .catch((error: unknown) => {
//         if (!isCancelled) {
//           setErrorMessage(
//             error instanceof Error
//               ? error.message
//               : "Unable to verify payment status from server."
//           );
//         }
//       })
//       .finally(() => {
//         if (!isCancelled) {
//           setIsLoading(false);
//         }
//       });

//     return () => {
//       isCancelled = true;
//     };
//   }, [requestId, sessionId]);

//   const currentPaymentStatus = statusData?.paymentStatus;

//   // Poll backend while waiting for Stripe webhook / session verification
//   useEffect(() => {
//     if (
//       !requestId ||
//       !currentPaymentStatus ||
//       currentPaymentStatus === "PAID" ||
//       currentPaymentStatus === "FAILED"
//     ) {
//       return;
//     }

//     let attempts = 0;
//     const interval = setInterval(() => {
//       attempts += 1;
//       if (attempts > 12) {
//         clearInterval(interval);
//         return;
//       }

//       fetchRequestPaymentStatus(requestId, sessionId)
//         .then((result) => {
//           setStatusData(result);
//           if (result.paymentStatus === "PAID") {
//             window.dispatchEvent(new Event("ecocycle:requests-updated"));
//           }
//         })
//         .catch(() => {
//           // Keep polling quietly on transient errors
//         });
//     }, 2500);

//     return () => clearInterval(interval);
//   }, [requestId, sessionId, currentPaymentStatus]);

//   if (!requestId) {
//     return (
//       <Card>
//         <CardContent className="flex items-center gap-2.5 py-10 text-sm text-red-700">
//           <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
//           <span>Missing pickup request ID in return URL.</span>
//         </CardContent>
//       </Card>
//     );
//   }

//   return (
//     <div className="mx-auto max-w-2xl space-y-6">
//       <Card>
//         <CardHeader>
//           <Badge>Stripe Payment Status</Badge>
//           <CardTitle className="mt-2 text-xl">
//             {isLoading
//               ? "Checking Payment Status..."
//               : statusData?.paymentStatus === "PAID"
//                 ? "Payment Verified & Confirmed"
//                 : statusData?.paymentStatus === "FAILED"
//                   ? "Payment Failed or Cancelled"
//                   : "Payment Verification Pending"}
//           </CardTitle>
//           <CardDescription>
//             Payment status is verified directly with Stripe webhooks on our
//             backend.
//           </CardDescription>
//         </CardHeader>

//         <CardContent className="space-y-5">
//           {isLoading ? (
//             <div className="flex items-center justify-center py-12 text-sm text-[#065F46]/80">
//               <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#047857]" />
//               <span>Fetching verified payment status from server...</span>
//             </div>
//           ) : errorMessage ? (
//             <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
//               <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
//               <span>{errorMessage}</span>
//             </div>
//           ) : statusData?.paymentStatus === "PAID" ? (
//             <div className="space-y-4">
//               <div className="flex items-start gap-3 rounded-2xl border border-[#047857]/25 bg-[#ECFDF5]/60 p-4 text-sm text-[#064E3B]">
//                 <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" />
//                 <div>
//                   <p className="font-bold">
//                     Thank you! Your payment has been verified.
//                   </p>
//                   <p className="mt-1 text-xs text-[#065F46]">
//                     Request #{statusData.requestNumber} is now marked as PAID and
//                     ready for waste sorting and recycling.
//                   </p>
//                 </div>
//               </div>

//               <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-[#064E3B]/10 bg-white p-4 text-xs sm:grid-cols-2">
//                 <div>
//                   <dt className="text-[#065F46]/75">Request Number</dt>
//                   <dd className="mt-0.5 font-mono font-bold text-[#064E3B]">
//                     #{statusData.requestNumber}
//                   </dd>
//                 </div>
//                 <div>
//                   <dt className="text-[#065F46]/75">Paid Amount</dt>
//                   <dd className="mt-0.5 text-sm font-extrabold text-[#047857]">
//                     $
//                     {(
//                       statusData.latestPayment?.amount ?? statusData.finalFee
//                     ).toFixed(2)}{" "}
//                     {statusData.currency.toUpperCase()}
//                   </dd>
//                 </div>
//                 <div>
//                   <dt className="text-[#065F46]/75">Transaction ID</dt>
//                   <dd className="mt-0.5 font-mono font-semibold text-[#064E3B]">
//                     {statusData.latestPayment?.transactionId ?? "Verified"}
//                   </dd>
//                 </div>
//                 <div>
//                   <dt className="text-[#065F46]/75">Payment Method</dt>
//                   <dd className="mt-0.5 font-semibold text-[#064E3B]">
//                     {statusData.latestPayment?.paymentMethod ?? "Card"}
//                   </dd>
//                 </div>
//                 {statusData.latestPayment?.paidAt && (
//                   <div className="sm:col-span-2">
//                     <dt className="text-[#065F46]/75">Paid At</dt>
//                     <dd className="mt-0.5 font-semibold text-[#064E3B]">
//                       {new Date(
//                         statusData.latestPayment.paidAt
//                       ).toLocaleString()}
//                     </dd>
//                   </div>
//                 )}
//               </dl>
//             </div>
//           ) : statusData?.paymentStatus === "FAILED" ? (
//             <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
//               <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
//               <div>
//                 <p className="font-bold">Payment could not be completed</p>
//                 <p className="mt-1 text-xs">
//                   {statusData.latestPayment?.failureReason ??
//                     "The payment attempt failed or was cancelled. You can retry payment from your request page."}
//                 </p>
//               </div>
//             </div>
//           ) : (
//             <div className="space-y-4">
//               <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
//                 <Clock className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
//                 <div>
//                   <p className="font-bold">
//                     Waiting for Stripe webhook confirmation
//                   </p>
//                   <p className="mt-1 text-xs">
//                     Your checkout session returned, and our backend is waiting
//                     for Stripe&apos;s verified webhook event for request #
//                     {statusData?.requestNumber}. This page automatically checks
//                     for confirmation.
//                   </p>
//                 </div>
//               </div>

//               <button
//                 type="button"
//                 onClick={() => void checkStatus()}
//                 disabled={isRefreshing}
//                 className="inline-flex items-center gap-2 rounded-xl border border-[#064E3B]/20 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5] disabled:opacity-60"
//               >
//                 <RefreshCw
//                   className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
//                 />
//                 <span>Check Payment Status</span>
//               </button>
//             </div>
//           )}

//           <div className="flex flex-wrap items-center gap-3 border-t border-[#064E3B]/10 pt-4">
//             <Link
//               href={`/dashboard/requests/${requestId}`}
//               className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#065F46]"
//             >
//               <span>View Collection Request</span>
//             </Link>
//             <Link
//               href="/dashboard/payments"
//               className="inline-flex items-center gap-2 rounded-xl border border-[#064E3B]/20 px-4 py-2.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECFDF5]"
//             >
//               <CreditCard className="h-3.5 w-3.5" />
//               <span>Payment History</span>
//             </Link>
//           </div>
//         </CardContent>
//       </Card>
//     </div>
//   );
// }

// export default function PaymentSuccessPage() {
//   return (
//     <Suspense fallback={null}>
//       <PaymentSuccessContent />
//     </Suspense>
//   );
// }
