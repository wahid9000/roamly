import { api } from "@/lib/api";
import type { ActivityItem, CurrentUser, TravelPlan } from "@/lib/types";

export type AdminOverview = { users: number; travel_plans: number };
export type AdminUser = Pick<CurrentUser, "id" | "full_name" | "email" | "role">;
export type AdminPlan = Pick<TravelPlan, "id" | "owner_id" | "destination" | "status">;

export function getAdminOverview() {
  return api<AdminOverview>("/admin/overview");
}

export function getAdminUsers() {
  return api<AdminUser[]>("/admin/users");
}

export function getAdminTravelPlans() {
  return api<AdminPlan[]>("/admin/travel-plans");
}

export function getAdminActivity() {
  return api<ActivityItem[]>("/admin/activity");
}

export function updateUserRole(userId: number, role: AdminUser["role"]) {
  const params = new URLSearchParams({ role });
  return api(`/admin/users/${userId}/role?${params}`, { method: "PATCH" });
}

export function deleteAdminUser(userId: number) {
  return api<void>(`/admin/users/${userId}`, { method: "DELETE" });
}
