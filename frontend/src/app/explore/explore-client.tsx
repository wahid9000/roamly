"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Compass, LoaderCircle, Search, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import type { TravelPlan, Traveler } from "@/lib/types";
import { TravelerCard, PlanCard } from "@/components/cards";
import { MapPreview } from "@/components/map-preview";

async function loadExploreResults(filters: { destination?: string; interest?: string; travelType?: string; startsAfter?: string; endsBefore?: string }) {
  const params = new URLSearchParams();
  if (filters.destination) params.set("destination", filters.destination);
  if (filters.interest) params.set("interest", filters.interest);
  if (filters.travelType) params.set("travel_type", filters.travelType);
  if (filters.startsAfter) params.set("starts_after", filters.startsAfter);
  if (filters.endsBefore) params.set("ends_before", filters.endsBefore);
  const peopleParams = new URLSearchParams({
    ...(filters.interest ? { interest: filters.interest } : {}),
    ...(filters.destination ? { location: filters.destination } : {}),
  });
  const query = params.toString();
  return Promise.all([
    api<TravelPlan[]>(`/travel-plans${query ? `?${query}` : ""}`),
    api<Traveler[]>(`/users${peopleParams.size ? `?${peopleParams.toString()}` : ""}`),
  ]);
}

export function ExploreClient({ initialDestination }: { initialDestination: string }) {
  const [destination, setDestination] = useState(initialDestination);
  const [interest, setInterest] = useState("");
  const [travelType, setTravelType] = useState("");
  const [startsAfter, setStartsAfter] = useState("");
  const [endsBefore, setEndsBefore] = useState("");
  const [travelers, setTravelers] = useState<Traveler[]>([]);
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const search = useCallback(async (filters: { destination?: string; interest?: string; travelType?: string; startsAfter?: string; endsBefore?: string }) => {
    setLoading(true);
    setError("");
    try {
      const [tripResults, peopleResults] = await loadExploreResults(filters);
      setPlans(tripResults);
      setTravelers(peopleResults);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Search is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadExploreResults({ destination: initialDestination })
      .then(([tripResults, peopleResults]) => {
        if (active) {
          setPlans(tripResults);
          setTravelers(peopleResults);
        }
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Search is temporarily unavailable."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialDestination]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void search({ destination, interest, travelType, startsAfter, endsBefore });
  }

  return <main className="min-h-[65vh]">
    <section className="bg-[#edf3ec]">
      <div className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8 sm:py-16">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.17em] text-[#588365]"><Compass size={15} /> The world feels smaller together</span>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-.055em] text-[#1b3427] sm:text-5xl">Find your next travel buddy.</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[#718078]">Search people and plans by destination, timing, and the things you love doing.</p>
        <form onSubmit={submit} className="mt-8 grid gap-3 rounded-[22px] border border-white bg-white p-3 shadow-[0_12px_35px_-24px_rgba(27,65,46,.3)] sm:grid-cols-2 lg:grid-cols-3">
          <FilterField label="Destination" name="destination" value={destination} onChange={setDestination} placeholder="Where do you want to go?" />
          <FilterField label="Interests" name="interest" value={interest} onChange={setInterest} placeholder="Hiking, food, art..." />
          <label className="block px-2 text-xs font-bold text-[#627168]">Travel style
            <select value={travelType} onChange={(event) => setTravelType(event.target.value)} className="mt-2 h-10 w-full border-0 bg-transparent text-sm font-medium text-[#2e4235] outline-none"><option value="">Any style</option><option value="solo">Solo</option><option value="friends">Friends</option><option value="family">Family</option></select>
          </label>
          <label className="block px-2 text-xs font-bold text-[#627168]">Leaving after<input type="date" value={startsAfter} onChange={(event) => setStartsAfter(event.target.value)} className="mt-2 h-10 w-full border-0 bg-transparent text-sm font-medium text-[#2e4235] outline-none" /></label>
          <label className="block px-2 text-xs font-bold text-[#627168]">Returning before<input type="date" value={endsBefore} onChange={(event) => setEndsBefore(event.target.value)} className="mt-2 h-10 w-full border-0 bg-transparent text-sm font-medium text-[#2e4235] outline-none" /></label>
          <button className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-full bg-[#17684d] px-6 text-sm font-bold text-white hover:bg-[#12553d]"><Search size={16} /> Explore</button>
        </form>
      </div>
    </section>

    <div className="mx-auto grid max-w-[1320px] gap-9 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_350px]">
      <section>
        <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7b8c80]">Meet your match</p><h2 className="mt-1 text-xl font-bold text-[#263b31]">Travelers & trip plans</h2></div><span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#859087]"><SlidersHorizontal size={13} /> {travelers.length} travelers · {plans.length} plans</span></div>
        {error && <p role="alert" className="mb-5 rounded-xl bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
        {loading ? <div className="flex min-h-40 items-center justify-center text-sm text-[#738078]"><LoaderCircle size={18} className="mr-2 animate-spin" /> Finding your people...</div>
          : <div className="space-y-4">
            {plans.slice(0, 3).map((plan) => <PlanCard key={plan.id} plan={plan} />)}
            {travelers.length ? <div className="grid gap-4 sm:grid-cols-2">{travelers.map((traveler) => <TravelerCard key={traveler.id} traveler={traveler} />)}</div>
              : plans.length === 0 && <div className="rounded-[24px] border border-dashed border-[#d9e2d9] bg-white p-10 text-center"><p className="font-semibold text-[#405a48]">No travelers found just yet.</p><p className="mt-2 text-sm text-[#87928a]">Try widening your search or be the first to share a trip.</p></div>}
            {!plans.length && travelers.length > 0 && <p className="rounded-xl bg-white px-4 py-3 text-sm text-[#849087]">No plans match these filters. Browse traveler profiles above.</p>}
          </div>}
      </section>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <MapPreview travelers={travelers} location={destination} />
        <div className="rounded-[22px] bg-[#f6f5ef] p-5"><p className="text-sm font-bold text-[#394d3e]">Good to know</p><p className="mt-2 text-xs leading-5 text-[#78847b]">Your plans are public to help people find a compatible trip. Keep personal contact details private until you feel comfortable.</p></div>
      </aside>
    </div>
  </main>;
}

function FilterField({ label, name, value, onChange, placeholder }: { label: string; name: string; value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="block px-2 text-xs font-bold text-[#627168]">{label}<input name={name} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="mt-2 h-10 w-full border-0 bg-transparent text-sm font-medium text-[#2e4235] outline-none placeholder:font-normal placeholder:text-[#9aa39d]" /></label>;
}
