"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Truck,
  User as UserIcon,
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
import { authClient } from "@/lib/auth-client";
import {
  fetchMyProfile,
  updateMyProfile,
  uploadProfileImage,
  type UpdateProfilePayload,
  type UserProfile,
} from "@/lib/profile-api";
import type { UserRole } from "@/lib/roles";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const PHONE_REGEX = /^[0-9+\-\s()]{6,20}$/;

const ROLE_META: Record<
  UserRole,
  {
    badge: string;
    subtitle: string;
    privilegeNote: string;
  }
> = {
  customer: {
    badge: "Customer Account",
    subtitle:
      "Manage your personal contact information, default pickup address, and profile photo.",
    privilegeNote:
      "Email, role, and account status are locked for security and cannot be changed here.",
  },
  operator: {
    badge: "Operator Account",
    subtitle:
      "Keep your operator contact details, collection vehicle info, and profile photo up to date.",
    privilegeNote:
      "Operator role, email, and activation status are managed by platform administrators.",
  },
  admin: {
    badge: "Administrator Account",
    subtitle:
      "Update your personal administrator contact details and profile photo.",
    privilegeNote:
      "Email, admin role, and administrative privileges are system-protected and cannot be modified here.",
  },
};

interface ProfileFormState {
  name: string;
  phone: string;
  address: string;
  vehicleInfo: string;
  serviceZone: string;
  department: string;
  bio: string;
}

function toFormState(profile: UserProfile): ProfileFormState {
  return {
    name: profile.name,
    phone: profile.phone,
    address: profile.address,
    vehicleInfo: profile.vehicleInfo,
    serviceZone: profile.serviceZone,
    department: profile.department,
    bio: profile.bio,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function ProfileSettingsView() {
  const { refetch: refetchSession } = authClient.useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [formState, setFormState] = useState<ProfileFormState>({
    name: "",
    phone: "",
    address: "",
    vehicleInfo: "",
    serviceZone: "",
    department: "",
    bio: "",
  });

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  const revokePreview = useCallback((url: string | null) => {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchMyProfile();
      setProfile(data);
      setFormState(toFormState(data));
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Failed to load profile."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const initialFetch = async () => {
      try {
        const data = await fetchMyProfile();
        if (isCancelled) return;
        setProfile(data);
        setFormState(toFormState(data));
        setLoadError(null);
      } catch (error) {
        if (isCancelled) return;
        setLoadError(
          error instanceof Error ? error.message : "Failed to load profile."
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void initialFetch();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      revokePreview(previewUrl);
    };
  }, [previewUrl, revokePreview]);

  const startEditing = () => {
    if (!profile) return;
    revokePreview(previewUrl);
    setFormState(toFormState(profile));
    setSelectedFile(null);
    setPreviewUrl(null);
    setRemoveExistingImage(false);
    setFormError(null);
    setSuccessMessage(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (!profile) return;
    revokePreview(previewUrl);
    setFormState(toFormState(profile));
    setSelectedFile(null);
    setPreviewUrl(null);
    setRemoveExistingImage(false);
    setFormError(null);
    setIsEditing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setFormError(
        "Invalid image format. Please choose a JPEG, PNG, WebP, or GIF file."
      );
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFormError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    revokePreview(previewUrl);
    setFormError(null);
    setSelectedFile(file);
    setRemoveExistingImage(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    revokePreview(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setRemoveExistingImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClearSelectedFile = () => {
    revokePreview(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;

    setFormError(null);
    setSuccessMessage(null);

    const trimmedName = formState.name.trim();
    const trimmedPhone = formState.phone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError("Full name must be between 2 and 80 characters.");
      return;
    }

    if (!PHONE_REGEX.test(trimmedPhone)) {
      setFormError("Please enter a valid phone number (6–20 digits).");
      return;
    }

    if (formState.bio.trim().length > 300) {
      setFormError("Bio must not exceed 300 characters.");
      return;
    }

    if (profile.role === "customer" && formState.address.trim().length > 200) {
      setFormError("Default pickup address must not exceed 200 characters.");
      return;
    }

    if (profile.role === "operator") {
      if (formState.vehicleInfo.trim().length > 120) {
        setFormError("Vehicle information must not exceed 120 characters.");
        return;
      }
      if (formState.serviceZone.trim().length > 120) {
        setFormError("Service zone must not exceed 120 characters.");
        return;
      }
    }

    if (profile.role === "admin" && formState.department.trim().length > 100) {
      setFormError("Department must not exceed 100 characters.");
      return;
    }

    setIsSaving(true);
    try {
      let nextImage: string | null | undefined;
      if (selectedFile) {
        nextImage = await uploadProfileImage(selectedFile);
      } else if (removeExistingImage) {
        nextImage = null;
      }

      const payload: UpdateProfilePayload = {
        name: trimmedName,
        phone: trimmedPhone,
        bio: formState.bio.trim(),
      };

      if (nextImage !== undefined) {
        payload.image = nextImage;
      }

      if (profile.role === "customer") {
        payload.address = formState.address.trim();
      } else if (profile.role === "operator") {
        payload.vehicleInfo = formState.vehicleInfo.trim();
        payload.serviceZone = formState.serviceZone.trim();
      } else if (profile.role === "admin") {
        payload.department = formState.department.trim();
      }

      const updated = await updateMyProfile(payload);
      revokePreview(previewUrl);
      setProfile(updated);
      setFormState(toFormState(updated));
      setSelectedFile(null);
      setPreviewUrl(null);
      setRemoveExistingImage(false);
      setIsEditing(false);
      setSuccessMessage("Your profile settings have been saved.");

      await refetchSession();
      window.dispatchEvent(new Event("ecocycle:profile-updated"));
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Failed to save profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-[#064E3B]/10 bg-white px-5 py-3.5 text-sm font-medium text-[#065F46] shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#047857]" />
          <span>Loading your profile...</span>
        </div>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="flex flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#064E3B]">
              Could not load profile
            </h2>
            <p className="mt-1 text-sm text-[#065F46]/75">
              {loadError ?? "Profile data is currently unavailable."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadProfile()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        </CardContent>
      </Card>
    );
  }

  const roleMeta = ROLE_META[profile.role];
  const activeAvatarSrc = isEditing
    ? previewUrl ?? (removeExistingImage ? null : profile.image)
    : profile.image;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-4xl space-y-6"
    >
      {/* Top Status Alerts */}
      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#047857]/25 bg-emerald-50 px-4 py-3 text-sm text-[#064E3B]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
            <span className="font-medium">{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss success notice"
            className="rounded-lg p-1 text-[#065F46]/70 hover:bg-[#047857]/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Profile Header Summary Card */}
      <Card className="overflow-hidden">
        <div className="relative h-24 bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#047857] sm:h-28">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(184,227,104,0.18),transparent_55%)]" />
        </div>
        <CardContent className="relative px-5 pb-6 pt-0 sm:px-8">
          <div className="flex flex-col gap-4 pt-0 sm:flex-row sm:items-center sm:justify-between sm:pt-4">
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-5">
              <div className="-mt-12 relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-[#064E3B] shadow-lg shadow-[#064E3B]/15 sm:-mt-16 sm:h-28 sm:w-28">
                {activeAvatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeAvatarSrc}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-[#B8E368]">
                    {getInitials(profile.name)}
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-[#064E3B] sm:text-2xl">
                    {profile.name}
                  </h2>
                  <Badge>{roleMeta.badge}</Badge>
                  <Badge
                    variant={profile.status === "active" ? "default" : "amber"}
                  >
                    {profile.status === "active" ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <p className="max-w-xl text-sm leading-relaxed text-[#065F46]/80">
                  {roleMeta.subtitle}
                </p>
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] sm:self-center"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Content: View vs Edit */}
      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit Profile Settings</CardTitle>
            <CardDescription>
              Update your permitted profile fields and upload a profile photo.
              Protected fields cannot be altered.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {formError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Profile Photo Upload + Preview */}
              <div className="rounded-2xl border border-[#064E3B]/10 bg-[#ECFDF5]/60 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#064E3B]/15 bg-[#064E3B]">
                      {activeAvatarSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeAvatarSrc}
                          alt="Profile preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-lg font-bold text-[#B8E368]">
                          {getInitials(formState.name || profile.name)}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#064E3B]">
                        Profile Photo
                      </p>
                      <p className="mt-0.5 text-xs text-[#065F46]/75">
                        JPEG, PNG, WebP, or GIF up to 5 MB. Preview updates
                        before saving.
                      </p>
                      {selectedFile && (
                        <p className="mt-1 text-xs font-medium text-[#047857]">
                          Selected: {selectedFile.name}
                        </p>
                      )}
                      {removeExistingImage && !selectedFile && (
                        <p className="mt-1 text-xs font-medium text-amber-700">
                          Photo will be removed when you save changes.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="hidden"
                      id="profile-image-upload"
                    />
                    <label
                      htmlFor="profile-image-upload"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#047857]" />
                      <span>
                        {activeAvatarSrc ? "Replace Photo" : "Upload Photo"}
                      </span>
                    </label>

                    {selectedFile && (
                      <button
                        type="button"
                        onClick={handleClearSelectedFile}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-2 text-xs font-medium text-[#065F46] hover:bg-gray-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Clear Selection</span>
                      </button>
                    )}

                    {(profile.image || selectedFile) &&
                      !removeExistingImage && (
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                  </div>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-semibold text-[#064E3B]"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-phone"
                    className="block text-xs font-semibold text-[#064E3B]"
                  >
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    required
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    placeholder="+1 555 234 5678"
                    className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                  />
                </div>

                {profile.role === "customer" && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="profile-address"
                      className="block text-xs font-semibold text-[#064E3B]"
                    >
                      Default Pickup Address
                    </label>
                    <input
                      id="profile-address"
                      type="text"
                      maxLength={200}
                      value={formState.address}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                      }
                      placeholder="Street, house/apartment number, landmark"
                      className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                    />
                  </div>
                )}

                {profile.role === "operator" && (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-vehicle"
                        className="block text-xs font-semibold text-[#064E3B]"
                      >
                        Collection Vehicle Info
                      </label>
                      <input
                        id="profile-vehicle"
                        type="text"
                        maxLength={120}
                        value={formState.vehicleInfo}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            vehicleInfo: e.target.value,
                          }))
                        }
                        placeholder="e.g. EcoVan #04 — Electric Truck"
                        className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-zone"
                        className="block text-xs font-semibold text-[#064E3B]"
                      >
                        Preferred Service Zone
                      </label>
                      <input
                        id="profile-zone"
                        type="text"
                        maxLength={120}
                        value={formState.serviceZone}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            serviceZone: e.target.value,
                          }))
                        }
                        placeholder="e.g. North District / Morning Shift"
                        className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                      />
                    </div>
                  </>
                )}

                {profile.role === "admin" && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="profile-department"
                      className="block text-xs font-semibold text-[#064E3B]"
                    >
                      Department / Administrative Title
                    </label>
                    <input
                      id="profile-department"
                      type="text"
                      maxLength={100}
                      value={formState.department}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          department: e.target.value,
                        }))
                      }
                      placeholder="e.g. Waste Operations & Sustainability"
                      className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                    />
                  </div>
                )}

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="profile-bio"
                    className="block text-xs font-semibold text-[#064E3B]"
                  >
                    Bio / Notes
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    maxLength={300}
                    value={formState.bio}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        bio: e.target.value,
                      }))
                    }
                    placeholder="Short note about yourself or pickup preferences..."
                    className="w-full rounded-xl border border-[#064E3B]/20 bg-white px-3.5 py-2.5 text-sm text-[#064E3B] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                  />
                  <p className="text-right text-[11px] text-[#065F46]/65">
                    {formState.bio.length}/300
                  </p>
                </div>
              </div>

              {/* Protected Read-Only Fields */}
              <div className="rounded-2xl border border-[#064E3B]/10 bg-[#064E3B]/[0.03] p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#064E3B]">
                  <Lock className="h-3.5 w-3.5 text-[#047857]" />
                  <span>Protected Account Fields (Not Editable)</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <span className="block text-[11px] font-medium text-[#065F46]/70">
                      Email Address
                    </span>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      readOnly
                      className="mt-1 w-full cursor-not-allowed rounded-xl border border-[#064E3B]/10 bg-gray-100/80 px-3 py-2 text-xs font-medium text-[#064E3B]/75"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-[#065F46]/70">
                      Assigned Role
                    </span>
                    <input
                      type="text"
                      value={profile.role}
                      disabled
                      readOnly
                      className="mt-1 w-full cursor-not-allowed rounded-xl border border-[#064E3B]/10 bg-gray-100/80 px-3 py-2 text-xs font-medium capitalize text-[#064E3B]/75"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-[#065F46]/70">
                      Account Status
                    </span>
                    <input
                      type="text"
                      value={profile.status}
                      disabled
                      readOnly
                      className="mt-1 w-full cursor-not-allowed rounded-xl border border-[#064E3B]/10 bg-gray-100/80 px-3 py-2 text-xs font-medium capitalize text-[#064E3B]/75"
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] text-[#065F46]/75">
                  {roleMeta.privilegeNote}
                </p>
              </div>

              {/* Save / Cancel Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#064E3B]/10 pt-4">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-gray-50 disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>
                        {selectedFile ? "Uploading & Saving..." : "Saving..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Permitted Personal / Role Info */}
          <Card>
            <CardHeader>
              <CardTitle>Personal & Role Information</CardTitle>
              <CardDescription>
                Editable details associated with your EcoCycle {profile.role}{" "}
                profile.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-[#064E3B]/10">
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <UserIcon className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Full Name</span>
                  </dt>
                  <dd className="text-right text-sm font-semibold text-[#064E3B]">
                    {profile.name}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <Phone className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Phone Number</span>
                  </dt>
                  <dd className="text-right text-sm font-semibold text-[#064E3B]">
                    {profile.phone || "Not provided"}
                  </dd>
                </div>

                {profile.role === "customer" && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                      <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                      <span>Default Address</span>
                    </dt>
                    <dd className="max-w-[60%] text-right text-sm font-semibold text-[#064E3B]">
                      {profile.address || "Not provided"}
                    </dd>
                  </div>
                )}

                {profile.role === "operator" && (
                  <>
                    <div className="flex items-start justify-between gap-4 py-3">
                      <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                        <Truck className="h-3.5 w-3.5 text-[#047857]" />
                        <span>Vehicle Info</span>
                      </dt>
                      <dd className="max-w-[60%] text-right text-sm font-semibold text-[#064E3B]">
                        {profile.vehicleInfo || "Not provided"}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 py-3">
                      <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                        <MapPin className="h-3.5 w-3.5 text-[#047857]" />
                        <span>Service Zone</span>
                      </dt>
                      <dd className="max-w-[60%] text-right text-sm font-semibold text-[#064E3B]">
                        {profile.serviceZone || "Not provided"}
                      </dd>
                    </div>
                  </>
                )}

                {profile.role === "admin" && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                      <Briefcase className="h-3.5 w-3.5 text-[#047857]" />
                      <span>Department</span>
                    </dt>
                    <dd className="max-w-[60%] text-right text-sm font-semibold text-[#064E3B]">
                      {profile.department || "Platform Administration"}
                    </dd>
                  </div>
                )}

                <div className="py-3">
                  <dt className="text-xs font-medium text-[#065F46]/75">
                    Bio / Notes
                  </dt>
                  <dd className="mt-1.5 text-sm text-[#064E3B]">
                    {profile.bio || "No bio added yet."}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Protected Account Details (Non-Editable) */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Protected Account Details</CardTitle>
                <Badge variant="outline">
                  <Lock className="h-3 w-3" />
                  <span>Read-only</span>
                </Badge>
              </div>
              <CardDescription>
                Identity and permission fields locked by EcoCycle authentication.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-[#064E3B]/10">
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <Mail className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Email Address</span>
                  </dt>
                  <dd className="text-right text-sm font-semibold text-[#064E3B]">
                    {profile.email}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Account Role</span>
                  </dt>
                  <dd className="text-right text-sm font-semibold capitalize text-[#064E3B]">
                    {profile.role}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Account Status</span>
                  </dt>
                  <dd className="text-right">
                    <Badge
                      variant={
                        profile.status === "active" ? "default" : "amber"
                      }
                    >
                      {profile.status === "active" ? "Active" : "Inactive"}
                    </Badge>
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <Calendar className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Member Since</span>
                  </dt>
                  <dd className="text-right text-sm font-semibold text-[#064E3B]">
                    {formatDate(profile.createdAt)}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#065F46]/75">
                    <Calendar className="h-3.5 w-3.5 text-[#047857]" />
                    <span>Last Updated</span>
                  </dt>
                  <dd className="text-right text-sm font-semibold text-[#064E3B]">
                    {formatDate(profile.updatedAt)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl bg-[#ECFDF5] px-3.5 py-2.5 text-xs text-[#065F46]/85">
                {roleMeta.privilegeNote}
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </motion.div>
  );
}
