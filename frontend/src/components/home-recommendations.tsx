"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TravelerCard } from "@/components/cards";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import type { Traveler } from "@/lib/types";

export function HomeRecommendations() {
  const { user } = useAuth();
  const [travelers, setTravelers] = useState<Traveler[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<Traveler[]>(user?.current_location ? `/users?location=${encodeURIComponent(user.current_location)}&limit=3` : "/users?limit=3")
      .then((results) => { if (active) setTravelers(results); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Travelers could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.current_location]);

  return (
    <section className="bg-[#f0f3ed] py-20 sm:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.19em] text-[#5b8a69]">{user ? "People you might click with" : "Good company is out there"}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#1b3427] sm:text-4xl">{user ? "Your next travel buddy" : "Travel is better together."}</h2>
          </div>
          <Link href="/explore" className="inline-flex items-center gap-2 text-sm font-bold text-[#286344] hover:gap-3">Explore the community <ArrowRight size={16} /></Link>
        </div>
        {loading ? <div className="mt-9 grid gap-4 md:grid-cols-3">{[0, 1, 2].map((n) => <div key={n} className="h-56 animate-pulse rounded-[24px] bg-white/70" />)}</div>
          : error ? <p role="alert" className="mt-8 rounded-xl bg-white px-5 py-4 text-sm text-[#9b4235]">{error} <Link href="/explore" className="font-bold underline">Explore travelers</Link></p>
          : travelers.length ? <div className="mt-9 grid gap-4 md:grid-cols-3">{travelers.map((traveler) => <TravelerCard key={traveler.id} traveler={traveler} />)}</div>
            : <div className="mt-8 rounded-[24px] border border-dashed border-[#cbd9ce] bg-white/50 p-8 text-center">
              <p className="font-semibold text-[#355641]">The community is just getting started.</p>
              <p className="mt-2 text-sm text-[#738078]">Create your profile and be one of the first travelers others discover.</p>
              <Link href="/register" className="mt-4 inline-flex rounded-full bg-[#17684d] px-5 py-2.5 text-sm font-bold text-white">Join the community</Link>
            </div>}
      </div>
    </section>
  );
}
