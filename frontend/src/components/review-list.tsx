"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Avatar } from "@/components/site-shell";
import { api } from "@/lib/api";
import type { Review } from "@/lib/types";

export function ReviewList({ reviews: initialReviews }: { reviews: Review[] }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState(initialReviews);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>, review: Review) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const updated = await api<Review>(`/reviews/${review.id}`, {
        method: "PATCH",
        body: JSON.stringify({ rating: Number(data.get("rating")), comment: data.get("comment") }),
      });
      setReviews((current) => current.map((item) => item.id === review.id ? { ...item, ...updated } : item));
      setEditing(null);
      setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The review could not be updated."); }
  }

  async function remove(review: Review) {
    if (!window.confirm("Delete your review?")) return;
    try {
      await api<void>(`/reviews/${review.id}`, { method: "DELETE" });
      setReviews((current) => current.filter((item) => item.id !== review.id));
      setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The review could not be deleted."); }
  }

  return <div className="space-y-3">
    {error && <p role="alert" className="rounded-lg bg-[#fff4f1] px-3 py-2 text-xs text-[#9b4235]">{error}</p>}
    {reviews.map((review) => <article key={review.id} className="rounded-[22px] border border-[#e8e9e2] bg-white p-5">
      <div className="flex items-center justify-between gap-3"><Link href={`/profile/${review.reviewer.id}`} className="flex items-center gap-2"><Avatar name={review.reviewer.full_name} src={review.reviewer.avatar_url} size="sm" /><span className="text-sm font-bold text-[#304539]">{review.reviewer.full_name}</span></Link>
        <div className="flex items-center gap-3"><span className="flex items-center gap-1 text-xs font-bold text-[#987847]"><Star size={12} fill="currentColor" />{review.rating}/5</span>{user?.id === review.reviewer_id && <><button onClick={() => setEditing(editing === review.id ? null : review.id)} className="text-[11px] font-bold text-[#568263]">{editing === review.id ? "Cancel" : "Edit"}</button><button onClick={() => void remove(review)} aria-label="Delete review" className="text-[#a26758] hover:text-[#8d4a3b]"><Trash2 size={14} /></button></>}</div>
      </div>
      {editing === review.id ? <form onSubmit={(event) => void save(event, review)} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <select name="rating" defaultValue={String(review.rating)} aria-label="Rating" className="h-10 rounded-xl border border-[#e0e5df] px-3 text-sm"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select>
        <input name="comment" required minLength={10} maxLength={3000} defaultValue={review.comment} className="h-10 min-w-0 flex-1 rounded-xl border border-[#e0e5df] px-3 text-sm outline-none focus:border-[#61a385]" />
        <button className="h-10 rounded-full bg-[#17684d] px-4 text-xs font-bold text-white">Save</button>
      </form> : <p className="mt-3 text-sm leading-6 text-[#6d7971]">{review.comment}</p>}
    </article>)}
  </div>;
}
