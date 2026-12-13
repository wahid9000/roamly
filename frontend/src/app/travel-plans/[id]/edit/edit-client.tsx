"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { PlanForm } from "@/components/plan-form";
import { getTravelPlan } from "@/services/travel-plans/travel-plans.service";
import type { TravelPlan } from "@/lib/types";

export function EditTravelPlanClient({ id }: { id: string }) {
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getTravelPlan(id).then(setPlan).catch((reason) => setError(reason.message));
  }, [id]);
  return <main className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-12 sm:px-8 sm:py-16">
    <Link href={`/travel-plans/${id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#728078]"><ArrowLeft size={15} /> Back to trip</Link>
    <div className="mt-7 rounded-[28px] border border-[#e8e9e2] bg-white p-6 sm:p-10"><p className="text-xs font-bold uppercase tracking-[.17em] text-[#688b6f]">Keep your plans current</p><h1 className="mt-2 text-3xl font-semibold tracking-[-.05em] text-[#1b3427]">Edit travel plan</h1>
      {error ? <p role="alert" className="mt-5 rounded-xl bg-[#fff4f1] p-4 text-sm text-[#9b4235]">{error}</p> : plan ? <div className="mt-8"><PlanForm existing={plan} /></div> : <div className="mt-8 h-48 animate-pulse rounded-2xl bg-[#f1f3ee]" />}
    </div>
  </main>;
}
