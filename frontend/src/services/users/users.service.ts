import { api } from "@/lib/api";
import type { Traveler } from "@/lib/types";

export type TravelerFilters = {
  interest?: string;
  location?: string;
  limit?: number;
};

export type ProfileUpdateInput = {
  full_name: string;
  avatar_url: string | null;
  bio: string;
  interests: string[];
  visited_countries: string[];
  current_location: string;
  latitude: number | null;
  longitude: number | null;
};

export function getTraveler(userId: number) {
  return api<Traveler>(`/users/${userId}`);
}

export function listTravelers(filters: TravelerFilters = {}) {
  const params = new URLSearchParams();
  if (filters.interest) params.set("interest", filters.interest);
  if (filters.location) params.set("location", filters.location);
  if (filters.limit != null) params.set("limit", String(filters.limit));
  const query = params.toString();
  return api<Traveler[]>(`/users${query ? `?${query}` : ""}`);
}

export function updateMyProfile(payload: ProfileUpdateInput) {
  return api<Traveler>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
