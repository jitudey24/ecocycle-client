import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { PaymentStatus } from "./pickup-requests-api";

export interface PaymentRecord {
  id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  amount: number;
  amountInMinorUnits: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId?: string;
  transactionId?: string;
  verified: boolean;
  failureReason?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutSessionResult {
  checkoutUrl: string;
  paymentId: string;
  sessionId: string;
  amount: number;
  currency: string;
}

export interface RequestPaymentStatusResult {
  requestId: string;
  requestNumber: string;
  requestStatus: string;
  paymentStatus: PaymentStatus;
  finalFee: number;
  currency: string;
  latestPayment: PaymentRecord | null;
}

const API_BASE = getApiBaseUrl();

async function parseResponse<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: T;
  } | null;

  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message ?? "Request failed. Please try again.");
  }

  return payload.data as T;
}

export async function createStripeCheckoutSession(
  requestId: string
): Promise<CheckoutSessionResult> {
  const res = await authorizedFetch(`${API_BASE}/payments/create-checkout-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId }),
  });

  return parseResponse<CheckoutSessionResult>(res);
}

export async function cancelStripeCheckoutSession(
  sessionId: string
): Promise<{ cancelled: boolean; paymentStatus: PaymentStatus }> {
  const res = await authorizedFetch(`${API_BASE}/payments/session/${sessionId}/cancel`, {
    method: "POST",
  });

  return parseResponse<{ cancelled: boolean; paymentStatus: PaymentStatus }>(
    res
  );
}

export async function fetchRequestPaymentStatus(
  requestId: string,
  sessionId?: string
): Promise<RequestPaymentStatusResult> {
  const query = new URLSearchParams();
  if (sessionId) {
    query.set("session_id", sessionId);
  }
  const qs = query.toString();

  const res = await authorizedFetch(
    `${API_BASE}/payments/request/${requestId}/status${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return parseResponse<RequestPaymentStatusResult>(res);
}

export async function fetchMyPayments(
  status?: string
): Promise<PaymentRecord[]> {
  const query = new URLSearchParams();
  if (status && status !== "all") {
    query.set("status", status);
  }
  const qs = query.toString();

  const res = await authorizedFetch(`${API_BASE}/payments${qs ? `?${qs}` : ""}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ payments: PaymentRecord[] }>(res);
  return data.payments;
}

export async function fetchMyPaymentById(id: string): Promise<PaymentRecord> {
  const res = await authorizedFetch(`${API_BASE}/payments/${id}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ payment: PaymentRecord }>(res);
  return data.payment;
}
