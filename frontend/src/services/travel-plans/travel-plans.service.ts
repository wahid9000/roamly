import { api } from "@/lib/api";
import type { JoinRequest, JoinRequestWithPlan, TravelPlan } from "@/lib/types";

export type TravelPlanFilters = {
  destination?: string;
  interest?: string;
  travelType?: string;
  startsAfter?: string;
  endsBefore?: string;
};

export type TravelPlanInput = {
  destination: string;
  country: string;
  starts_on: string;
  ends_on: string;
  budget_min: number | null;
  budget_max: number | null;
  travel_type: TravelPlan["travel_type"];
  description: string;
  itinerary: string;
  interests: string[];
  status?: TravelPlan["status"];
};

export function listTravelPlans(filters: TravelPlanFilters = {}) {
  const params = new URLSearchParams();
  if (filters.destination) params.set("destination", filters.destination);
  if (filters.interest) params.set("interest", filters.interest);
  if (filters.travelType) params.set("travel_type", filters.travelType);
  if (filters.startsAfter) params.set("starts_after", filters.startsAfter);
  if (filters.endsBefore) params.set("ends_before", filters.endsBefore);
  const query = params.toString();
  return api<TravelPlan[]>(`/travel-plans${query ? `?${query}` : ""}`);
}

export function getMyTravelPlans() {
  return api<TravelPlan[]>("/travel-plans/me");
}

export function getTravelPlansForUser(userId: number) {
  return api<TravelPlan[]>(`/users/${userId}/travel-plans`);
}

export function getTravelPlan(planId: number | string) {
  return api<TravelPlan>(`/travel-plans/${planId}`);
}

export function createTravelPlan(payload: TravelPlanInput) {
  return api<TravelPlan>("/travel-plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTravelPlan(planId: number, payload: TravelPlanInput) {
  return api<TravelPlan>(`/travel-plans/${planId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteTravelPlan(planId: number) {
  return api<void>(`/travel-plans/${planId}`, { method: "DELETE" });
}

export function getMyJoinRequests() {
  return api<JoinRequestWithPlan[]>("/travel-plans/me/join-requests");
}

export function getJoinRequestsForPlan(planId: number) {
  return api<JoinRequest[]>(`/travel-plans/${planId}/join-requests`);
}

export function createJoinRequest(planId: number, message: string) {
  return api<JoinRequest>(`/travel-plans/${planId}/join-requests`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export function updateJoinRequest(
  planId: number,
  requestId: number,
  status: "accepted" | "declined",
) {
  return api<JoinRequest>(`/travel-plans/${planId}/join-requests/${requestId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
