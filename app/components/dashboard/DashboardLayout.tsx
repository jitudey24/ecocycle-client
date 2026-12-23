"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardList,
  CreditCard,
  DollarSign,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  MoreVertical,
  PlusCircle,
  Recycle,
  ShieldCheck,
  Sparkles,
  Tags,
  Truck,
  User,
  Users,
  X,
} from "lucide-react";
import {
  fetchAdminAnalytics,
  fetchCustomerAnalytics,
  fetchOperatorAnalytics,
} from "@/lib/analytics-api";
import { authClient } from "@/lib/auth-client";
import { clearAuthTokenCache } from "@/lib/authenticated-fetch";
import type { UserRole } from "@/lib/roles";
import { RequestPickupModal } from "../pickup/RequestPickupModal";
import { NotificationBell } from "../notifications/NotificationBell";
import {
  ROLE_LABELS,
  ROLE_NAV_ITEMS,
  ROLE_PORTAL_LABELS,
  ROLE_PROFILE_ROUTES,
  resolvePageTitle,
  type NavItem,
} from "./dashboard-nav";

const iconMap: Record<
  NavItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  "layout-dashboard": LayoutDashboard,
  "clipboard-list": ClipboardList,
  tags: Tags,
  "dollar-sign": DollarSign,
  users: Users,
  "map-pin": MapPin,
  recycle: Recycle,
  "credit-card": CreditCard,
  user: User,
  truck: Truck,
  sparkles: Sparkles,
};

function SidebarNavLinks({
  role,
  requestsCount,
  onNavigate,
}: {
  role: UserRole;
  requestsCount: number | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const navItems = ROLE_NAV_ITEMS[role];

  const isNavActive = (href: string) => {
    if (
      href === "/dashboard" ||
      href === "/operator/dashboard" ||
      href === "/admin/dashboard"
    ) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {navItems.map((item) => {
        const Icon = iconMap[item.icon];
        const active = isNavActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
              active
                ? "bg-[#047857] font-semibold text-white shadow-sm"
                : "font-medium text-emerald-100/85 hover:bg-[#065F46] hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>

            {item.badgeKey === "requests" && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-[#065F46] text-emerald-100"
                }`}
              >
                {requestsCount !== null ? requestsCount : "—"}
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

function HeaderPageTitle({ role }: { role: UserRole }) {
  const pathname = usePathname();
  return <>{resolvePageTitle(pathname, role)}</>;
}

interface DashboardLayoutProps {
  role: UserRole;
  children: React.ReactNode;
}

export function DashboardLayout({ role, children }: DashboardLayoutProps) {
  const router = useRouter();
  const { data: session, refetch: refetchSession } = authClient.useSession();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isPickupModalOpen, setIsPickupModalOpen] = useState(false);
  const [requestsCount, setRequestsCount] = useState<number | null>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadBadgeCount = async () => {
      try {
        if (role === "customer") {
          const data = await fetchCustomerAnalytics();
          if (!isCancelled) setRequestsCount(data.cards.totalRequests);
        } else if (role === "admin") {
          const data = await fetchAdminAnalytics();
          if (!isCancelled)
            setRequestsCount(data.cards.totalCollectionRequests);
        } else {
          const data = await fetchOperatorAnalytics();
          if (!isCancelled) setRequestsCount(data.cards.totalAssigned);
        }
      } catch {
        // Keep previous count if request fails
      }
    };

    void loadBadgeCount();
    const handleRefresh = () => {
      void loadBadgeCount();
    };
    window.addEventListener("ecocycle:requests-updated", handleRefresh);
    const handleProfileRefresh = () => {
      void refetchSession();
    };
    window.addEventListener("ecocycle:profile-updated", handleProfileRefresh);

    return () => {
      isCancelled = true;
      window.removeEventListener("ecocycle:requests-updated", handleRefresh);
      window.removeEventListener("ecocycle:profile-updated", handleProfileRefresh);
    };
  }, [role, refetchSession]);

  const profileHref = ROLE_PROFILE_ROUTES[role];
  const userName = session?.user?.name ?? "EcoCycle User";
  const userImage = session?.user?.image ?? null;
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setShowProfileMenu(false);
    try {
      clearAuthTokenCache();
      await authClient.signOut();
      router.replace("/sign-in");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const sidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-[#064E3B] text-white">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#047857] shadow-sm">
            <Leaf className="h-5 w-5 text-white" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">
              EcoCycle
            </span>
            <span className="block text-[11px] font-medium text-emerald-200/80">
              {ROLE_PORTAL_LABELS[role]}
            </span>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Role Menu Items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-emerald-200/65 uppercase">
          Menu
        </p>
        <Suspense fallback={null}>
          <SidebarNavLinks
            role={role}
            requestsCount={requestsCount}
            onNavigate={onNavigate}
          />
        </Suspense>
      </nav>

      {/* Bottom Shared Sidebar Section */}
      <div className="shrink-0 space-y-3 border-t border-white/10 p-3">
        {/* Role Quick Action / Portal Status */}
        {role === "customer" ? (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              setIsPickupModalOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857]/90"
          >
            <PlusCircle className="h-4 w-4" />
            <span>New Pickup Request</span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl bg-[#065F46]/65 px-3 py-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                {role === "admin" ? "Admin Workspace" : "Collection Shift"}
              </p>
              <p className="text-[11px] text-emerald-200/80">
                {role === "admin"
                  ? "Platform controls active"
                  : "Ready for pickup routes"}
              </p>
            </div>
          </div>
        )}

        {/* User Profile with 3-dot Menu */}
        <div
          ref={profileMenuRef}
          className="relative flex items-center justify-between rounded-xl bg-[#065F46]/70 p-2.5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {userImage ? (
              <img
                src={userImage}
                alt={userName}
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/20"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-white">
                {initials || "U"}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {userName}
              </p>
              <p className="text-[11px] font-medium text-emerald-200/85">
                {ROLE_LABELS[role]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowProfileMenu((prev) => !prev)}
            aria-label="Account actions"
            aria-expanded={showProfileMenu}
            className="rounded-lg p-1.5 text-emerald-100 transition-colors hover:bg-white/10 hover:text-white"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 bottom-full z-40 mb-2 w-48 rounded-xl border border-[#064E3B]/15 bg-white p-1.5 text-[#064E3B] shadow-xl shadow-[#064E3B]/20">
              <Link
                href={profileHref}
                onClick={() => {
                  setShowProfileMenu(false);
                  onNavigate?.();
                }}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#064E3B] hover:bg-[#ECFDF5]"
              >
                <User className="h-3.5 w-3.5 text-[#047857]" />
                <span>Profile</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#ECFDF5] text-[#064E3B] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#064E3B]/45 backdrop-blur-xs"
            onClick={() => setIsMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] shadow-2xl">
            {sidebarContent(() => setIsMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#064E3B]/10 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-[#064E3B]/15 p-2 text-[#064E3B] hover:bg-[#ECFDF5] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#064E3B] sm:text-xl">
                <Suspense fallback="Dashboard">
                  <HeaderPageTitle role={role} />
                </Suspense>
              </h1>
              <p className="hidden text-xs text-[#065F46]/70 sm:block">
                {ROLE_PORTAL_LABELS[role]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications */}
            <NotificationBell role={role} />

            {/* User Profile Chip */}
            <Link
              href={profileHref}
              className="flex items-center gap-2.5 rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/60 px-2.5 py-1.5 transition-colors hover:bg-[#ECFDF5]"
            >
              {userImage ? (
                <img
                  src={userImage}
                  alt={userName}
                  className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-[#064E3B]/15"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#064E3B] text-xs font-bold text-white">
                  {initials || "U"}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <p className="max-w-32 truncate text-xs font-semibold text-[#064E3B]">
                  {userName}
                </p>
                <p className="text-[10px] font-medium text-[#047857]">
                  {ROLE_LABELS[role]}
                </p>
              </div>
            </Link>

            {/* Header Logout */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isLoggingOut ? "Signing out..." : "Logout"}
              </span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {role === "customer" && (
        <RequestPickupModal
          isOpen={isPickupModalOpen}
          onClose={() => setIsPickupModalOpen(false)}
        />
      )}
    </div>
  );
}
