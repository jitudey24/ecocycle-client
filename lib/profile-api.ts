import { getApiBaseUrl } from "./api-config";
import { authorizedFetch } from "./authenticated-fetch";
import type { UserRole } from "@/lib/roles";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  image: string | null;
  role: UserRole;
  status: "active" | "inactive";
  emailVerified: boolean;
  address: string;
  vehicleInfo: string;
  serviceZone: string;
  department: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  image?: string | null;
  bio?: string;
  address?: string;
  vehicleInfo?: string;
  serviceZone?: string;
  department?: string;
}

const API_BASE = getApiBaseUrl();

export class ProfileApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ProfileApiError";
    this.statusCode = statusCode;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: T;
  } | null;

  if (!res.ok || !payload?.success) {
    throw new ProfileApiError(
      payload?.message ?? "Request failed. Please try again.",
      res.status
    );
  }

  return payload.data as T;
}

export async function fetchMyProfile(): Promise<UserProfile> {
  const res = await authorizedFetch(`${API_BASE}/profile`, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseResponse<{ profile: UserProfile }>(res);
  return data.profile;
}

export async function updateMyProfile(
  payload: UpdateProfilePayload
): Promise<UserProfile> {
  const res = await authorizedFetch(`${API_BASE}/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await parseResponse<{ profile: UserProfile }>(res);
  return data.profile;
}

export async function uploadProfileImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await authorizedFetch(`${API_BASE}/uploads/image`, {
    method: "POST",
    body: formData,
  });

  const data = await parseResponse<{ imageUrl: string }>(res);
  return data.imageUrl;
}
