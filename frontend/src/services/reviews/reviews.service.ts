import { api } from "@/lib/api";
import type { Review } from "@/lib/types";

export type CreateReviewInput = {
  reviewee_id: number;
  plan_id: number;
  rating: number;
  comment: string;
};

export type UpdateReviewInput = Pick<Review, "rating" | "comment">;

export function getReviewsForUser(userId: number) {
  return api<Review[]>(`/users/${userId}/reviews`);
}

export function createReview(payload: CreateReviewInput) {
  return api<Review>("/reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateReview(reviewId: number, payload: UpdateReviewInput) {
  return api<Review>(`/reviews/${reviewId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteReview(reviewId: number) {
  return api<void>(`/reviews/${reviewId}`, { method: "DELETE" });
}
