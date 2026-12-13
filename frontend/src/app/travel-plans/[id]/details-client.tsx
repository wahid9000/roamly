"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, CalendarDays, Check, LoaderCircle, MapPin, Pencil, Send, Users } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Avatar } from "@/components/site-shell";
import { PhotoGallery } from "@/components/photo-gallery";
import { ReviewForm } from "@/components/review-form";
import { useToast } from "@/components/toast-provider";
import { useAuth } from "@/components/auth-provider";
import type { JoinRequest, TravelPlan } from "@/lib/types";
import {
  createJoinRequest,
  getMyJoinRequests,
  getTravelPlan,
} from "@/services/travel-plans/travel-plans.service";

export function TravelPlanDetailsClient({ id }: { id: string }) {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [myJoinRequest, setMyJoinRequest] = useState<JoinRequest | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const currentLoadKey = `${id}:${user?.id ?? "guest"}`;
  const loading = loadedKey !== currentLoadKey;

  useEffect(() => {
    let active = true;
    const loadKey = `${id}:${user?.id ?? "guest"}`;
    async function loadPlanAndRequest() {
      const currentPlan = await getTravelPlan(id);
      if (!active) return;
      setPlan(currentPlan);
      setMyJoinRequest(null);
      if (user && currentPlan.owner_id !== user.id) {
        const requests = await getMyJoinRequests();
        if (active) {
          setMyJoinRequest(requests.find((request) => request.plan_id === currentPlan.id) ?? null);
        }
      }
      if (active) setError("");
    }
    void loadPlanAndRequest()
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoadedKey(loadKey); });
    return () => { active = false; };
  }, [id, user]);

  const userId = user?.id;
  const planId = plan?.id;
  const planOwnerId = plan?.owner_id;
  useEffect(() => {
    if (!userId || !planId || planOwnerId === userId) return;
    let active = true;
    const refreshRequest = async () => {
      try {
        const requests = await getMyJoinRequests();
        if (active) {
          setMyJoinRequest(requests.find((request) => request.plan_id === planId) ?? null);
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Request status could not be refreshed.");
      }
    };
    const interval = window.setInterval(() => void refreshRequest(), 30_000);
    window.addEventListener("focus", refreshRequest);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshRequest);
    };
  }, [userId, planId, planOwnerId]);

  async function requestJoin() {
    setBusy(true);
    setError("");
    try {
      const request = await createJoinRequest(Number(id), message);
      setMyJoinRequest(request);
      setMessage("");
      toast("Your request was sent to the host.");
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : "Your request could not be sent.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="mx-auto min-h-[65vh] max-w-[1000px] px-5 py-14"><div className="h-72 animate-pulse rounded-[28px] bg-white" /></main>;
  if (!plan || plan.id !== Number(id)) return <main className="mx-auto min-h-[65vh] max-w-[1000px] px-5 py-16"><p role="alert" className="rounded-xl bg-[#fff4f1] p-4 text-sm text-[#9b4235]">{error || "Travel plan not found."}</p><Link href="/explore" className="mt-5 inline-flex text-sm font-bold text-[#17684d]">Explore more trips</Link></main>;
  const isOwner = user?.id === plan.owner_id;
  const dates = `${new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date(`${plan.starts_on}T12:00:00`))} – ${new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date(`${plan.ends_on}T12:00:00`))}`;

  return <main className="mx-auto min-h-[65vh] max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14">
    <Link href="/explore" className="inline-flex items-center gap-2 text-sm font-semibold text-[#728078] hover:text-[#17684d]"><ArrowLeft size={15} /> Back to explore</Link>
    <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_330px]">
      <div className="space-y-6">
        <section className="rounded-[28px] border border-[#e8e9e2] bg-white p-6 sm:p-9">
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#edf4ee] px-3 py-1.5 text-xs font-bold capitalize text-[#416b4f]">{plan.travel_type} trip</span><span className="rounded-full bg-[#f4f3ed] px-3 py-1.5 text-xs font-bold capitalize text-[#68746d]">{plan.status}</span></div>
          <h1 className="mt-5 text-4xl font-semibold tracking-[-.06em] text-[#1b3427] sm:text-5xl">{plan.destination}<span className="text-[#8b978e]">{plan.country ? `, ${plan.country}` : ""}</span></h1>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#65756a]"><span className="flex items-center gap-2"><CalendarDays size={16} />{dates}</span><span className="flex items-center gap-2"><MapPin size={16} />{plan.destination}</span>{plan.budget_min != null && <span>Budget: ${plan.budget_min}{plan.budget_max != null ? `–$${plan.budget_max}` : "+"}</span>}</div>
          <div className="mt-7 border-t border-[#edf0e9] pt-6"><h2 className="text-lg font-bold text-[#2b4033]">About this trip</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#6d7971]">{plan.description || "No description yet."}</p></div>
          {plan.interests.length > 0 && <div className="mt-6"><h2 className="text-sm font-bold text-[#405447]">Things we might do</h2><div className="mt-3 flex flex-wrap gap-2">{plan.interests.map((interest) => <span key={interest} className="rounded-full bg-[#f0f4ee] px-3 py-1.5 text-xs font-semibold text-[#5e7564]">{interest}</span>)}</div></div>}
          {plan.itinerary && <div className="mt-7 border-t border-[#edf0e9] pt-6"><h2 className="text-lg font-bold text-[#2b4033]">The rough plan</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#6d7971]">{plan.itinerary}</p></div>}
        </section>
        <PhotoGallery planId={plan.id} />
        <ReviewForm plan={plan} />
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section className="rounded-[24px] border border-[#e8e9e2] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[.15em] text-[#809087]">Your host</p>
          <Link href={`/profile/${plan.owner.id}`} className="mt-4 flex items-center gap-3"><Avatar name={plan.owner.full_name} src={plan.owner.avatar_url} size="lg" /><span><strong className="flex items-center gap-1.5 text-sm text-[#2c4334]">{plan.owner.full_name}{plan.owner.is_verified && <BadgeCheck size={15} className="text-[#57936e]" />}</strong><span className="mt-1 flex items-center gap-1 text-xs text-[#7e8981]"><MapPin size={12} />{plan.owner.current_location || "Location not set"}</span>{plan.owner.average_rating && <span className="mt-1 block text-xs font-bold text-[#987847]">★ {plan.owner.average_rating} · {plan.owner.review_count} reviews</span>}</span></Link>
          {plan.owner.bio && <p className="mt-4 text-xs leading-5 text-[#758078]">{plan.owner.bio}</p>}
          <Link href={`/profile/${plan.owner.id}`} className="mt-4 block rounded-full border border-[#e1e8e0] py-2.5 text-center text-xs font-bold text-[#45634d] hover:bg-[#f7faf6]">View profile</Link>
        </section>
        <section className="rounded-[24px] border border-[#e8e9e2] bg-white p-5">
          {isOwner ? <><div className="flex items-center gap-2 text-sm font-bold text-[#2e4735]"><Check size={17} /> You’re hosting this trip</div><Link href={`/travel-plans/${plan.id}/edit`} className="mt-4 flex h-11 items-center justify-center gap-2 rounded-full bg-[#edf4ee] text-sm font-bold text-[#416b4f] hover:bg-[#e2eee4]"><Pencil size={14} /> Edit trip details</Link></>
            : plan.status === "upcoming" ? <>{error && <p role="alert" className="mb-3 rounded-lg bg-[#fff4f1] px-3 py-2 text-xs text-[#9b4235]">{error}</p>}
              {user && myJoinRequest?.status === "accepted" ? <p role="status" className="rounded-xl bg-[#edf5ef] px-4 py-3 text-sm font-semibold text-[#416b4f]">You’re going! The host accepted your request.</p>
                : user && myJoinRequest?.status === "pending" ? <p role="status" className="rounded-xl bg-[#fbf4e9] px-4 py-3 text-sm font-semibold text-[#8b6736]">Request sent. Waiting for the host to respond.</p>
                  : user && myJoinRequest?.status === "declined" ? <p role="status" className="rounded-xl bg-[#fff1ee] px-4 py-3 text-sm font-semibold text-[#9b4d3c]">The host declined this request.</p>
                    : user ? <><textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={3} maxLength={1000} placeholder="Introduce yourself to the host (optional)" className="w-full resize-none rounded-xl border border-[#e0e5df] p-3 text-xs leading-5 outline-none focus:border-[#61a385]" /><button disabled={busy} onClick={() => void requestJoin()} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#17684d] text-sm font-bold text-white hover:bg-[#12553d] disabled:opacity-60">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={15} />} Request to join</button></>
                : <button onClick={() => router.push("/login")} className="h-11 w-full rounded-full bg-[#17684d] text-sm font-bold text-white hover:bg-[#12553d]">Log in to request to join</button>}</>
              : <p className="text-sm text-[#758078]">This trip is {plan.status}.</p>}
          <p className="mt-3 text-center text-[11px] leading-5 text-[#929b94]"><Users size={12} className="mr-1 inline" />Your request goes to the host. Share contact details only when you feel comfortable.</p>
        </section>
      </aside>
    </div>
  </main>;
}
