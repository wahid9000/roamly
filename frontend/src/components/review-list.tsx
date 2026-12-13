"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { LoaderCircle, Star, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Avatar } from "@/components/site-shell";
import { useToast } from "@/components/toast-provider";
import type { Review } from "@/lib/types";
import { deleteReview, updateReview } from "@/services/reviews/reviews.service";

export function ReviewList({ reviews: initialReviews }: { reviews: Review[] }) {
  const { user } = useAuth();
  const toast = useToast();
  const [reviews, setReviews] = useState(initialReviews);
  const [editing, setEditing] = useState<number | null>(null);
  const [savingReviewId, setSavingReviewId] = useState<number | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>, review: Review) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const comment = String(data.get("comment") ?? "").trim();
    const rating = Number(data.get("rating"));
    if (comment.length < 10 || comment.length > 3000) {
      setError("Your review must contain 10 to 3,000 non-space characters.");
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError("Choose a rating from 1 to 5.");
      return;
    }
    setSavingReviewId(review.id);
    setError("");
    try {
      const updated = await updateReview(review.id, {
        rating,
        comment,
      });
      setReviews((current) => current.map((item) => item.id === review.id ? { ...item, ...updated } : item));
      setEditing(null);
      setError("");
      toast("Review updated.");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The review could not be updated.";
      setError(message);
      toast(message, "error");
    } finally {
      setSavingReviewId(null);
    }
  }

  async function remove(review: Review) {
    if (!window.confirm("Delete your review?")) return;
    setDeletingReviewId(review.id);
    try {
      await deleteReview(review.id);
      setReviews((current) => current.filter((item) => item.id !== review.id));
      setError("");
      toast("Review deleted.");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The review could not be deleted.";
      setError(message);
      toast(message, "error");
    } finally {
      setDeletingReviewId(null);
    }
  }

  return <div className="space-y-3">
    {error && <p role="alert" className="rounded-lg bg-[#fff4f1] px-3 py-2 text-xs text-[#9b4235]">{error}</p>}
    {reviews.map((review) => <article key={review.id} className="rounded-[22px] border border-[#e8e9e2] bg-white p-5">
      <div className="flex items-center justify-between gap-3"><Link href={`/profile/${review.reviewer.id}`} className="flex items-center gap-2"><Avatar name={review.reviewer.full_name} src={review.reviewer.avatar_url} size="sm" /><span className="text-sm font-bold text-[#304539]">{review.reviewer.full_name}</span></Link>
        <div className="flex items-center gap-3"><span className="flex items-center gap-1 text-xs font-bold text-[#987847]"><Star size={12} fill="currentColor" />{review.rating}/5</span>{user?.id === review.reviewer_id && <><button onClick={() => setEditing(editing === review.id ? null : review.id)} disabled={savingReviewId !== null || deletingReviewId !== null} className="text-[11px] font-bold text-[#568263] disabled:opacity-50">{editing === review.id ? "Cancel" : "Edit"}</button><button onClick={() => void remove(review)} disabled={savingReviewId !== null || deletingReviewId !== null} aria-label="Delete review" className="text-[#a26758] hover:text-[#8d4a3b] disabled:opacity-50">{deletingReviewId === review.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}</button></>}</div>
      </div>
      {editing === review.id ? <form onSubmit={(event) => void save(event, review)} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <select name="rating" required defaultValue={String(review.rating)} aria-label="Rating" className="h-10 rounded-xl border border-[#e0e5df] px-3 text-sm"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select>
        <input name="comment" required minLength={10} maxLength={3000} defaultValue={review.comment} className="h-10 min-w-0 flex-1 rounded-xl border border-[#e0e5df] px-3 text-sm outline-none focus:border-[#61a385]" />
        <button disabled={savingReviewId !== null} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#17684d] px-4 text-xs font-bold text-white disabled:opacity-60">{savingReviewId === review.id && <LoaderCircle size={13} className="animate-spin" />}{savingReviewId === review.id ? "Saving..." : "Save"}</button>
      </form> : <p className="mt-3 text-sm leading-6 text-[#6d7971]">{review.comment}</p>}
    </article>)}
  </div>;
}
