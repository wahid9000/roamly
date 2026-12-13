"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import type { TravelPlan } from "@/lib/types";

export function PlanForm({ existing }: { existing?: TravelPlan }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const interests = String(data.get("interests") ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const payload = {
      destination: String(data.get("destination")),
      country: String(data.get("country")),
      starts_on: String(data.get("starts_on")),
      ends_on: String(data.get("ends_on")),
      budget_min: data.get("budget_min") ? Number(data.get("budget_min")) : null,
      budget_max: data.get("budget_max") ? Number(data.get("budget_max")) : null,
      travel_type: String(data.get("travel_type")),
      description: String(data.get("description")),
      itinerary: String(data.get("itinerary")),
      interests,
      ...(existing ? { status: String(data.get("status")) } : {}),
    };
    try {
      const saved = existing
        ? await api<TravelPlan>(`/travel-plans/${existing.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : await api<TravelPlan>("/travel-plans", { method: "POST", body: JSON.stringify(payload) });
      router.push(`/travel-plans/${saved.id}`);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Your travel plan could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      {error && <p role="alert" className="rounded-xl border border-[#f1d0c8] bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="destination" label="Where are you going?" placeholder="e.g. Kyoto" required defaultValue={existing?.destination} />
        <TextField name="country" label="Country" placeholder="e.g. Japan" defaultValue={existing?.country} />
        <TextField name="starts_on" label="Start date" type="date" required defaultValue={existing?.starts_on} />
        <TextField name="ends_on" label="End date" type="date" required defaultValue={existing?.ends_on} />
        <TextField name="budget_min" label="Minimum budget (USD)" type="number" min="0" placeholder="500" defaultValue={existing?.budget_min ?? ""} />
        <TextField name="budget_max" label="Maximum budget (USD)" type="number" min="0" placeholder="1200" defaultValue={existing?.budget_max ?? ""} />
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
      <TextField name="interests" label="What are you into?" placeholder="street food, hiking, museums" defaultValue={existing?.interests.join(", ")} hint="Separate a few interests with commas." />
      <TextField name="description" label="A little about this trip" placeholder="What are you hoping to experience?" defaultValue={existing?.description} multiline />
      <TextField name="itinerary" label="Your rough itinerary" placeholder={"Day 1 — explore the old town...\nDay 2 — day trip and local food..."} defaultValue={existing?.itinerary} multiline rows={5} />
      <div className="flex flex-col-reverse gap-3 border-t border-[#edf0e9] pt-5 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => router.back()} className="h-11 rounded-full border border-[#dfe5df] px-6 text-sm font-bold text-[#5b6b60] hover:bg-[#f5f7f3]">Cancel</button>
        <button disabled={busy} className="h-11 rounded-full bg-[#17684d] px-6 text-sm font-bold text-white transition hover:bg-[#12553d] disabled:opacity-60">{busy ? "Saving..." : existing ? "Save changes" : "Publish travel plan"}</button>
      </div>
    </form>
  );
}

function TextField({ label, hint, multiline, rows, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; multiline?: boolean; rows?: number }) {
  return <label className="block text-sm font-semibold text-[#33463a]">{label}
    {multiline
      ? <textarea name={props.name} required={props.required} placeholder={props.placeholder} defaultValue={props.defaultValue as string} rows={rows ?? 4} className="mt-2 w-full resize-y rounded-xl border border-[#e0e5df] bg-white px-4 py-3 text-sm font-normal leading-6 text-[#263b31] outline-none placeholder:text-[#a0aaa3] focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
      : <input {...props} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal text-[#263b31] outline-none placeholder:text-[#a0aaa3] focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />}
    {hint && <span className="mt-1.5 block text-xs font-normal text-[#8b958e]">{hint}</span>}
  </label>;
}
