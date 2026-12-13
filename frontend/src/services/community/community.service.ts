import { api } from "@/lib/api";
import type { NotificationItem, TripPhoto } from "@/lib/types";

export function getNotifications() {
  return api<NotificationItem[]>("/notifications");
}

export function markNotificationRead(notificationId: number) {
  return api<NotificationItem>(`/notifications/${notificationId}/read`, { method: "POST" });
}

export function getTripPhotos(planId: number) {
  return api<TripPhoto[]>(`/trip-photos?plan_id=${planId}`);
}

export function addTripPhoto(planId: number, imageUrl: string) {
  return api<TripPhoto>("/trip-photos", {
    method: "POST",
    body: JSON.stringify({ plan_id: planId, image_url: imageUrl }),
  });
}
