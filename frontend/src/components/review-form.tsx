"use client";

import { FormEvent, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import type { TravelPlan } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { createReview } from "@/services/reviews/reviews.service";

export function ReviewForm({ plan }: { plan: TravelPlan }) {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user || plan.status !== "completed" || user.id === plan.owner_id) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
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
    setBusy(true);
    try {
      await createReview({
        reviewee_id: plan.owner_id,
        plan_id: plan.id,
        rating,
        comment,
      });
      toast("Your review was submitted.");
      router.refresh();
      event.currentTarget.reset();
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : "Your review could not be submitted.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="rounded-[24px] border border-[#e8e9e2] bg-white p-5 sm:p-6">
    <h2 className="text-lg font-bold text-[#2b4033]">How was the trip?</h2>
    <p className="mt-1 text-xs text-[#849087]">Leave a review for {plan.owner.full_name} after your shared adventure.</p>
    {error && <p role="alert" className="mt-4 rounded-lg bg-[#fff4f1] px-3 py-2 text-xs text-[#9b4235]">{error}</p>}
    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
      <select name="rating" required defaultValue="5" aria-label="Rating" className="h-11 rounded-xl border border-[#e0e5df] bg-white px-3 text-sm outline-none focus:border-[#61a385]"><option value="5">5 — Wonderful</option><option value="4">4 — Great</option><option value="3">3 — Good</option><option value="2">2 — Fair</option><option value="1">1 — Poor</option></select>
      <input name="comment" required minLength={10} maxLength={3000} placeholder="Share what made the trip memorable..." className="h-11 min-w-0 flex-1 rounded-xl border border-[#e0e5df] px-4 text-sm outline-none focus:border-[#61a385]" />
      <button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#17684d] px-5 text-sm font-bold text-white disabled:opacity-60">{busy && <LoaderCircle size={14} className="animate-spin" />}{busy ? "Sending..." : "Leave review"}</button>
    </div>
  </form>;
}
