import type { UserRole } from "@/lib/roles";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "clipboard-list"
    | "tags"
    | "dollar-sign"
    | "users"
    | "map-pin"
    | "recycle"
    | "credit-card"
    | "user"
    | "truck"
    | "sparkles";
  badgeKey?: "requests";
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  admin: [
    { label: "Overview", href: "/admin/dashboard", icon: "layout-dashboard" },
    {
      label: "Collection Requests",
      href: "/admin/requests",
      icon: "clipboard-list",
      badgeKey: "requests",
    },
    { label: "Waste Categories", href: "/admin/categories", icon: "tags" },
    { label: "Pricing", href: "/admin/pricing", icon: "dollar-sign" },
    { label: "Operators", href: "/admin/operators", icon: "users" },
    { label: "Service Areas", href: "/admin/areas", icon: "map-pin" },
    {
      label: "Recycling Centers",
      href: "/admin/recycling-centers",
      icon: "recycle",
    },
    { label: "AI Assistant", href: "/admin/assistant", icon: "sparkles" },
    { label: "My Profile", href: "/admin/profile", icon: "user" },
  ],
  customer: [
    { label: "Overview", href: "/dashboard", icon: "layout-dashboard" },
    {
      label: "My Requests",
      href: "/dashboard/requests",
      icon: "clipboard-list",
      badgeKey: "requests",
    },
    { label: "Payments", href: "/dashboard/payments", icon: "credit-card" },
    { label: "AI Assistant", href: "/dashboard/assistant", icon: "sparkles" },
    { label: "My Profile", href: "/dashboard/profile", icon: "user" },
  ],
  operator: [
    { label: "Overview", href: "/operator/dashboard", icon: "layout-dashboard" },
    {
      label: "My Assigned Requests",
      href: "/operator/requests",
      icon: "truck",
      badgeKey: "requests",
    },
    {
      label: "Recycling Records",
      href: "/operator/recycling",
      icon: "recycle",
    },
    { label: "AI Assistant", href: "/operator/assistant", icon: "sparkles" },
    { label: "My Profile", href: "/operator/profile", icon: "user" },
  ],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  operator: "Operator",
  admin: "Admin",
};

export const ROLE_PORTAL_LABELS: Record<UserRole, string> = {
  customer: "Customer Portal",
  operator: "Operator Portal",
  admin: "Admin Portal",
};

export const ROLE_HELP_ROUTES: Record<UserRole, string> = {
  customer: "/dashboard/help",
  operator: "/operator/help",
  admin: "/admin/help",
};

export const ROLE_PROFILE_ROUTES: Record<UserRole, string> = {
  customer: "/dashboard/profile",
  operator: "/operator/profile",
  admin: "/admin/profile",
};

export function resolvePageTitle(pathname: string, role: UserRole): string {
  const items = ROLE_NAV_ITEMS[role];
  const exact = items.find((item) => item.href === pathname);
  if (exact) return exact.label;

  if (pathname === "/dashboard/request-pickup") return "Request Pickup";
  if (pathname.endsWith("/profile")) return "My Profile";
  if (pathname.endsWith("/assistant")) return "AI Waste Assistant";
  if (pathname.startsWith("/dashboard/requests/")) return "Request Details";
  if (pathname.startsWith("/operator/requests/"))
    return "Request Details & Collection";
  if (pathname.endsWith("/help")) return "Help & Support";
  if (pathname.endsWith("/notifications")) return "Notifications";

  return "Overview";
}
