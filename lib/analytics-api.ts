import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";

export interface WasteByCategoryItem {
  categoryName: string;
  totalWeightKg: number;
  requestCount: number;
}

export interface RecyclableBreakdownItem {
  name: "Recycled" | "Non-Recycled";
  weightKg: number;
}

export interface MonthlyCollectionItem {
  month: string;
  totalRequests: number;
  completedRequests: number;
  totalWeightKg: number;
}

export interface MonthlyRevenueItem {
  month: string;
  revenue: number;
  transactionCount: number;
}

export interface AreaCollectionItem {
  areaName: string;
  totalRequests: number;
  completedRequests: number;
  totalWeightKg: number;
}

export interface RecyclingCenterPerformanceItem {
  centerName: string;
  recycledWeightKg: number;
  nonRecycledWeightKg: number;
  batchCount: number;
  recoveryRate: number;
}

export interface StatusDistributionItem {
  status: string;
  count: number;
}

export interface AdminAnalyticsData {
  cards: {
    totalCustomers: number;
    totalOperators: number;
    totalCollectionRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedRequests: number;
    totalWasteCollectedKg: number;
    totalRecycledWasteKg: number;
    totalRevenue: number;
  };
  charts: {
    monthlyCollectionRequests: MonthlyCollectionItem[];
    monthlyRevenue: MonthlyRevenueItem[];
    wasteCategoryDistribution: WasteByCategoryItem[];
    recycledVsNonRecycled: RecyclableBreakdownItem[];
    statusDistribution: StatusDistributionItem[];
    areaStats: AreaCollectionItem[];
    recyclingCenterPerformance: RecyclingCenterPerformanceItem[];
  };
}

export interface OperatorOverviewRequestItem {
  id: string;
  requestNumber: string;
  customerName: string;
  location: string;
  pickupAddress: string;
  scheduledDate: string;
  timeSlot: string;
  status: string;
  totalWeightKg: number;
  createdAt: string;
}

export interface OperatorAnalyticsData {
  cards: {
    totalAssigned: number;
    pendingRequests: number;
    newAssigned: number;
    scheduledPickups: number;
    collectedRequests: number;
    awaitingRecycling: number;
    completedRequests: number;
  };
  charts: {
    collectionStatistics: MonthlyCollectionItem[];
    wasteCategoryDistribution: WasteByCategoryItem[];
    collectedWasteWeight: MonthlyCollectionItem[];
    statusDistribution: StatusDistributionItem[];
  };
  lists: {
    recentAssigned: OperatorOverviewRequestItem[];
    upcomingScheduled: OperatorOverviewRequestItem[];
    recentCompleted: OperatorOverviewRequestItem[];
  };
}

export interface CustomerRecentRequestItem {
  id: string;
  requestNumber: string;
  categoryName: string;
  location: string;
  scheduledDate: string;
  timeSlot: string;
  totalWeightKg: number;
  status: string;
  paymentStatus: string;
}

export interface CustomerAnalyticsData {
  cards: {
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedCollections: number;
    totalWasteCollectedKg: number;
    totalAmountPaid: number;
  };
  recentRequests: CustomerRecentRequestItem[];
  statusDistribution: StatusDistributionItem[];
}

const API_BASE = getApiBaseUrl();

async function fetchJson<T>(path: string): Promise<T> {
  const res = await authorizedFetch(`${API_BASE}${path}`, {
    method: "GET",
    cache: "no-store",
  });

  const payload = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: T;
  } | null;

  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message ?? "Unable to load dashboard analytics.");
  }

  return payload.data as T;
}

export function fetchAdminAnalytics(): Promise<AdminAnalyticsData> {
  return fetchJson<AdminAnalyticsData>("/admin/analytics");
}

export function fetchOperatorAnalytics(): Promise<OperatorAnalyticsData> {
  return fetchJson<OperatorAnalyticsData>("/operator/analytics");
}

export function fetchCustomerAnalytics(): Promise<CustomerAnalyticsData> {
  return fetchJson<CustomerAnalyticsData>("/customer/analytics");
}
