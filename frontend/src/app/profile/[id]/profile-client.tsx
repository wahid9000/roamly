"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, CalendarDays, Globe2, MapPin, Pencil, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Avatar } from "@/components/site-shell";
import { PlanCard } from "@/components/cards";
import { ProfileEditor } from "@/components/profile-editor";
import { ReviewList } from "@/components/review-list";
import { getTraveler } from "@/services/users/users.service";
import { getTravelPlansForUser } from "@/services/travel-plans/travel-plans.service";
import { getReviewsForUser } from "@/services/reviews/reviews.service";
import type { Review, TravelPlan, Traveler } from "@/lib/types";

export function ProfileClient({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth();
  const [traveler, setTraveler] = useState<Traveler | null>(null);
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const isOwn = user && (id === "me" || Number(id) === user.id);
  const targetId = id === "me" ? user?.id : Number(id);

  useEffect(() => {
    if (!targetId) return;
    Promise.all([
      getTraveler(targetId),
      getTravelPlansForUser(targetId),
      getReviewsForUser(targetId),
    ]).then(([profile, profilePlans, profileReviews]) => { setTraveler(profile); setPlans(profilePlans); setReviews(profileReviews); })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [targetId, user]);

  if (authLoading || (targetId && loading)) return <main className="mx-auto min-h-[65vh] max-w-[1100px] px-5 py-14 sm:px-8"><div className="h-80 animate-pulse rounded-[28px] bg-white" /></main>;
  if (id === "me" && !user) return <main className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-16"><p className="rounded-xl bg-white p-4 text-sm text-[#68746d]">Sign in to view your profile.</p></main>;
  if (error && !traveler) return <main className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-16"><p role="alert" className="rounded-xl bg-[#fff4f1] p-4 text-sm text-[#9b4235]">{error}</p></main>;
  if (!traveler) return null;

  return <main className="mx-auto min-h-[65vh] max-w-[1100px] px-5 py-10 sm:px-8 sm:py-14">
    <section className="overflow-hidden rounded-[28px] border border-[#e8e9e2] bg-white">
      <div className="h-32 bg-gradient-to-r from-[#cfe0d1] via-[#dce9dd] to-[#f0dfc7] sm:h-44" />
      <div className="px-6 pb-7 sm:px-9">
        <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
          <Avatar name={traveler.full_name} src={traveler.avatar_url} size="lg" />
          {isOwn && <button onClick={() => setEditing(!editing)} className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-full border border-[#dfe5df] px-4 text-xs font-bold text-[#4d6253] hover:bg-[#f7faf6] sm:self-auto"><Pencil size={14} /> {editing ? "Close editor" : "Edit profile"}</button>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2"><h1 className="text-3xl font-semibold tracking-[-.05em] text-[#1b3427]">{traveler.full_name}</h1>{traveler.is_verified && <span className="inline-flex items-center gap-1 rounded-full bg-[#edf5ef] px-2.5 py-1 text-[11px] font-bold text-[#477252]"><BadgeCheck size={14} /> Verified</span>}</div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-[#7b867e]"><MapPin size={14} />{traveler.current_location || "Location not set"}</p>
        <p className="mt-5 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-[#68746d]">{traveler.bio || "This traveler hasn't added a bio yet."}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {traveler.average_rating != null && <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf4e9] px-3 py-1.5 text-xs font-bold text-[#8b6736]"><Star size={13} fill="currentColor" />{traveler.average_rating} · {traveler.review_count} reviews</span>}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f4ef] px-3 py-1.5 text-xs font-bold text-[#6b7b70]"><CalendarDays size={13} /> {plans.length} upcoming trips</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f4ef] px-3 py-1.5 text-xs font-bold text-[#6b7b70]"><ShieldCheck size={13} /> Community traveler</span>
        </div>
      </div>
    </section>

    {editing && <section className="mt-6 rounded-[24px] border border-[#e8e9e2] bg-white p-6 sm:p-8"><h2 className="mb-6 text-xl font-bold text-[#2b4033]">Your traveler profile</h2><ProfileEditor /></section>}

    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_330px]">
      <section><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#7c8b80]">On the horizon</p><h2 className="mt-1 text-xl font-bold text-[#2b4033]">Upcoming plans</h2></div><Link href="/explore" className="text-xs font-bold text-[#4c7858] hover:underline">Explore trips</Link></div>
        {plans.length ? <div className="space-y-4">{plans.map((plan) => <PlanCard key={plan.id} plan={plan} />)}</div> : <div className="rounded-[22px] bg-white p-6 text-sm text-[#849087]">{isOwn ? "Your upcoming plans will appear here." : "No upcoming plans shared right now."}</div>}
        <div className="mb-4 mt-9"><p className="text-xs font-bold uppercase tracking-[.15em] text-[#7c8b80]">Kind words</p><h2 className="mt-1 text-xl font-bold text-[#2b4033]">Recent reviews</h2></div>
        {reviews.length ? <ReviewList reviews={reviews} /> : <div className="rounded-[22px] bg-white p-6 text-sm text-[#849087]">Reviews appear here after a shared trip is completed.</div>}
      </section>
      <aside className="space-y-4">
        <section className="rounded-[22px] border border-[#e8e9e2] bg-white p-5"><h2 className="flex items-center gap-2 text-sm font-bold text-[#304539]"><Globe2 size={16} className="text-[#4d805c]" /> Travel interests</h2><div className="mt-4 flex flex-wrap gap-2">{traveler.interests.length ? traveler.interests.map((interest) => <span key={interest} className="rounded-full bg-[#edf4ee] px-3 py-1.5 text-xs font-semibold text-[#537360]">{interest}</span>) : <span className="text-xs text-[#929b94]">Not added yet</span>}</div></section>
        <section className="rounded-[22px] border border-[#e8e9e2] bg-white p-5"><h2 className="text-sm font-bold text-[#304539]">Places explored</h2><div className="mt-4 flex flex-wrap gap-2">{traveler.visited_countries.length ? traveler.visited_countries.map((country) => <span key={country} className="rounded-full bg-[#f2f4ef] px-3 py-1.5 text-xs font-semibold text-[#65756a]">{country}</span>) : <span className="text-xs text-[#929b94]">Add a few countries to your story.</span>}</div></section>
      </aside>
    </div>
  </main>;
}
