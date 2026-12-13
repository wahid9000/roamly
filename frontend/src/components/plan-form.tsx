"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useToast } from "@/components/toast-provider";
import type { TravelPlan } from "@/lib/types";
import {
  createTravelPlan,
  updateTravelPlan,
  type TravelPlanInput,
} from "@/services/travel-plans/travel-plans.service";

const MAX_BUDGET = 2_147_483_647;
const MAX_INTERESTS = 20;
const MAX_INTEREST_LENGTH = 80;

export function PlanForm({ existing }: { existing?: TravelPlan }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const destination = String(data.get("destination") ?? "").trim();
    const country = String(data.get("country") ?? "").trim();
    const interests = String(data.get("interests") ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const startsOn = String(data.get("starts_on"));
    const endsOn = String(data.get("ends_on"));
    const budgetMin = data.get("budget_min") ? Number(data.get("budget_min")) : null;
    const budgetMax = data.get("budget_max") ? Number(data.get("budget_max")) : null;
    const travelType = data.get("travel_type");
    const planStatus = data.get("status");
    if (
      (travelType !== "solo" && travelType !== "friends" && travelType !== "family")
      || (existing && planStatus !== "upcoming" && planStatus !== "completed" && planStatus !== "cancelled")
    ) {
      setError("Choose a valid travel type and plan status.");
      return;
    }
    if (destination.length < 2 || destination.length > 160 || country.length > 100) {
      setError("Destination must be 2–160 characters; country can be up to 100 characters.");
      return;
    }
    if (endsOn < startsOn) {
      setError("The return date must be on or after the departure date.");
      return;
    }
    if ((!existing || planStatus === "upcoming") && startsOn < todayDate()) {
      setError("New and upcoming trips must start today or later.");
      return;
    }
    if (budgetMin != null && budgetMax != null && budgetMax < budgetMin) {
      setError("The maximum budget must be at least the minimum budget.");
      return;
    }
    if (
      interests.length > MAX_INTERESTS
      || interests.some((interest) => interest.length > MAX_INTEREST_LENGTH)
      || (budgetMin != null && (!Number.isInteger(budgetMin) || budgetMin > MAX_BUDGET))
      || (budgetMax != null && (!Number.isInteger(budgetMax) || budgetMax > MAX_BUDGET))
    ) {
      setError("Check that budgets are whole numbers and interests have valid lengths.");
      return;
    }
    setBusy(true);
    const status: TravelPlanInput["status"] = existing
      && (planStatus === "upcoming" || planStatus === "completed" || planStatus === "cancelled")
      ? planStatus
      : undefined;
    const payload: TravelPlanInput = {
      destination,
      country,
      starts_on: startsOn,
      ends_on: endsOn,
      budget_min: budgetMin,
      budget_max: budgetMax,
      travel_type: travelType,
      description: String(data.get("description")),
      itinerary: String(data.get("itinerary")),
      interests,
      ...(status ? { status } : {}),
    };
    try {
      const saved = existing
        ? await updateTravelPlan(existing.id, payload)
        : await createTravelPlan(payload);
      toast(existing ? "Travel plan updated." : "Travel plan published.");
      router.push(`/travel-plans/${saved.id}`);
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : "Your travel plan could not be saved.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      {error && <p role="alert" className="rounded-xl border border-[#f1d0c8] bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="destination" label="Where are you going?" placeholder="e.g. Kyoto" required minLength={2} maxLength={160} defaultValue={existing?.destination} />
        <TextField name="country" label="Country" placeholder="e.g. Japan" maxLength={100} defaultValue={existing?.country} />
        <TextField name="starts_on" label="Start date" type="date" required defaultValue={existing?.starts_on} />
        <TextField name="ends_on" label="End date" type="date" required defaultValue={existing?.ends_on} />
        <TextField name="budget_min" label="Minimum budget (USD)" type="number" min="0" max={String(MAX_BUDGET)} step="1" placeholder="500" defaultValue={existing?.budget_min ?? ""} />
        <TextField name="budget_max" label="Maximum budget (USD)" type="number" min="0" max={String(MAX_BUDGET)} step="1" placeholder="1200" defaultValue={existing?.budget_max ?? ""} />
        <label className="block text-sm font-semibold text-[#33463a]">Who are you traveling with?
          <select name="travel_type" defaultValue={existing?.travel_type ?? "solo"} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal text-[#263b31] outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10">
            <option value="solo">Solo — looking for company</option><option value="friends">Friends</option><option value="family">Family</option>
          </select>
        </label>
        {existing && <label className="block text-sm font-semibold text-[#33463a]">Plan status
          <select name="status" defaultValue={existing.status} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal text-[#263b31] outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10">
            <option value="upcoming">Upcoming</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
          </select>
        </label>}
      </div>
      <TextField name="interests" label="What are you into?" placeholder="street food, hiking, museums" maxLength={MAX_INTERESTS * (MAX_INTEREST_LENGTH + 1)} defaultValue={existing?.interests.join(", ")} hint={`Up to ${MAX_INTERESTS} interests, ${MAX_INTEREST_LENGTH} characters each.`} />
      <TextField name="description" label="A little about this trip" placeholder="What are you hoping to experience?" maxLength={2000} defaultValue={existing?.description} multiline />
      <TextField name="itinerary" label="Your rough itinerary" placeholder={"Day 1 — explore the old town...\nDay 2 — day trip and local food..."} maxLength={10000} defaultValue={existing?.itinerary} multiline rows={5} />
      <div className="flex flex-col-reverse gap-3 border-t border-[#edf0e9] pt-5 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => router.back()} className="h-11 rounded-full border border-[#dfe5df] px-6 text-sm font-bold text-[#5b6b60] hover:bg-[#f5f7f3]">Cancel</button>
        <button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#17684d] px-6 text-sm font-bold text-white transition hover:bg-[#12553d] disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? "Saving..." : existing ? "Save changes" : "Publish travel plan"}</button>
      </div>
    </form>
  );
}

function todayDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function TextField({ label, hint, multiline, rows, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; multiline?: boolean; rows?: number }) {
  return <label className="block text-sm font-semibold text-[#33463a]">{label}
    {multiline
      ? <textarea name={props.name} required={props.required} minLength={props.minLength} maxLength={props.maxLength} placeholder={props.placeholder} defaultValue={props.defaultValue as string} rows={rows ?? 4} className="mt-2 w-full resize-y rounded-xl border border-[#e0e5df] bg-white px-4 py-3 text-sm font-normal leading-6 text-[#263b31] outline-none placeholder:text-[#a0aaa3] focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
      : <input {...props} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal text-[#263b31] outline-none placeholder:text-[#a0aaa3] focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />}
    {hint && <span className="mt-1.5 block text-xs font-normal text-[#8b958e]">{hint}</span>}
  </label>;
}
