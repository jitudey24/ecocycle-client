export const USER_ROLES = ["customer", "operator", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  customer: "/dashboard",
  operator: "/operator/dashboard",
  admin: "/admin/dashboard",
};

export function getRole(user: object): UserRole {
  const role = (user as { role?: unknown }).role;
  return USER_ROLES.includes(role as UserRole)
    ? (role as UserRole)
    : "customer";
}
