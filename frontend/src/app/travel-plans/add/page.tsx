import Link from "next/link";
import { ArrowLeft, MapPinned } from "lucide-react";
import { PlanForm } from "@/components/plan-form";

export default function AddTravelPlanPage() {
  return <main className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-12 sm:px-8 sm:py-16">
    <Link href="/travel-plans" className="inline-flex items-center gap-2 text-sm font-semibold text-[#728078] hover:text-[#17684d]"><ArrowLeft size={15} /> My travel plans</Link>
    <div className="mt-7 rounded-[28px] border border-[#e8e9e2] bg-white p-6 sm:p-10">
      <span className="grid size-12 place-items-center rounded-2xl bg-[#edf4ee] text-[#3d7954]"><MapPinned size={21} /></span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[.17em] text-[#688b6f]">Open invitation</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-.05em] text-[#1b3427]">Share a travel plan</h1>
      <p className="mb-8 mt-3 text-sm leading-6 text-[#7a857e]">Add a few details so compatible travelers can find you and ask to join.</p>
      <PlanForm />
    </div>
  </main>;
}
