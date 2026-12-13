"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LoaderCircle, Plus, Plane, Trash2 } from "lucide-react";
import { PlanCard } from "@/components/cards";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { deleteTravelPlan, getMyTravelPlans } from "@/services/travel-plans/travel-plans.service";
import type { TravelPlan } from "@/lib/types";

export default function MyTravelPlansPage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingPlanId, setDeletingPlanId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) return;
    getMyTravelPlans().then(setPlans).catch((reason) => setError(reason.message)).finally(() => setLoading(false));
  }, [user, authLoading]);

  async function removePlan(id: number) {
    if (!window.confirm("Delete this travel plan? This cannot be undone.")) return;
    setDeletingPlanId(id);
    try {
      await deleteTravelPlan(id);
      setPlans((current) => current.filter((plan) => plan.id !== id));
      toast("Travel plan deleted.");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The travel plan could not be deleted.";
      setError(message);
      toast(message, "error");
    } finally {
      setDeletingPlanId(null);
    }
  }

  return <main className="mx-auto min-h-[65vh] max-w-[1320px] px-5 py-12 sm:px-8 sm:py-16">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#648a6d]">Your adventures</p><h1 className="mt-2 text-4xl font-semibold tracking-[-.055em] text-[#1b3427]">My travel plans</h1><p className="mt-3 text-sm text-[#79847c]">Keep every upcoming itinerary in one place.</p></div>
      {user && <Link href="/travel-plans/add" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#17684d] px-5 text-sm font-bold text-white hover:bg-[#12553d]"><Plus size={17} /> Add a trip</Link>}
    </div>
    {!user && !authLoading && <div className="mt-10 rounded-[24px] bg-white p-8 text-center"><p className="font-semibold text-[#304539]">Sign in to see your travel plans.</p><Link href="/login" className="mt-4 inline-flex rounded-full bg-[#17684d] px-5 py-2.5 text-sm font-bold text-white">Log in</Link></div>}
    {error && <p role="alert" className="mt-6 rounded-xl bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
    {user && (loading ? <div className="mt-10 h-40 animate-pulse rounded-[24px] bg-white" /> : plans.length ? <div className="mt-8 space-y-4">{plans.map((plan) => <PlanCard key={plan.id} plan={plan} actions={<div className="flex shrink-0 gap-2 self-start"><Link href={`/travel-plans/${plan.id}/edit`} className="rounded-full border border-[#dfe7df] px-4 py-2 text-xs font-bold text-[#45634d] hover:bg-[#f2f7f2]">Edit</Link><button onClick={() => void removePlan(plan.id)} disabled={deletingPlanId !== null} aria-label={`Delete ${plan.destination} plan`} className="grid size-9 place-items-center rounded-full border border-[#f0dfda] text-[#aa6555] hover:bg-[#fff4f1] disabled:opacity-50">{deletingPlanId === plan.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}</button></div>} />)}</div>
      : <div className="mt-8 rounded-[24px] border border-dashed border-[#d9e2d9] bg-white px-6 py-16 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#edf4ee] text-[#4c7a59]"><Plane size={23} /></span><h2 className="mt-4 text-lg font-bold text-[#304539]">Your next trip starts here</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#849087]">Share where you&apos;re going and when. Your travel buddy might be planning the same thing.</p><Link href="/travel-plans/add" className="mt-5 inline-flex rounded-full bg-[#17684d] px-5 py-2.5 text-sm font-bold text-white">Create a travel plan</Link></div>)}
  </main>;
}
