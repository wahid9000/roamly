import { api } from "@/lib/api";
import type { CurrentUser } from "@/lib/types";

export function getCurrentUser() {
  return api<CurrentUser>("/auth/me");
}

export function login(email: string, password: string) {
  return api<CurrentUser>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function register(fullName: string, email: string, password: string) {
  return api<CurrentUser>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ full_name: fullName, email, password }),
  });
}

export function logout() {
  return api<void>("/auth/logout", { method: "POST" });
}
