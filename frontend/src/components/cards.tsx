import Link from "next/link";
import { BadgeCheck, CalendarDays, MapPin, Star, Users } from "lucide-react";
import { Avatar } from "@/components/site-shell";
import type { TravelPlan, Traveler } from "@/lib/types";

export function TravelerCard({ traveler }: { traveler: Traveler }) {
  return (
    <article className="group rounded-[24px] border border-[#e8e9e2] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#cbded0] hover:shadow-[0_18px_40px_-26px_rgba(27,65,46,.3)]">
      <div className="flex items-start justify-between">
        <Link href={`/profile/${traveler.id}`} className="flex items-center gap-3">
          <Avatar name={traveler.full_name} src={traveler.avatar_url} />
          <span>
            <span className="flex items-center gap-1.5 font-bold text-[#263b31]">{traveler.full_name}{traveler.is_verified && <BadgeCheck size={16} className="text-[#4d9471]" />}</span>
            <span className="mt-1 flex items-center gap-1 text-xs text-[#818a84]"><MapPin size={12} />{traveler.current_location || "Location not set"}</span>
          </span>
        </Link>
        {traveler.average_rating && <span className="flex items-center gap-1 rounded-full bg-[#fbf4e9] px-2.5 py-1 text-xs font-bold text-[#8b6736]"><Star size={12} fill="currentColor" />{traveler.average_rating}</span>}
      </div>
      <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-[#68746d]">{traveler.bio || "A curious traveler looking for the next great adventure."}</p>
      <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
        {traveler.interests.slice(0, 3).map((interest) => <span key={interest} className="rounded-full bg-[#eff4ef] px-2.5 py-1 text-[11px] font-semibold text-[#537360]">{interest}</span>)}
        {traveler.interests.length === 0 && <span className="text-xs text-[#9aa29c]">Interests coming soon</span>}
      </div>
      <Link href={`/profile/${traveler.id}`} className="mt-5 flex items-center justify-center gap-2 rounded-full border border-[#e1e8e0] py-2.5 text-xs font-bold text-[#335c45] transition hover:border-[#a8c9b2] hover:bg-[#f6faf6]">
        See traveler profile <span aria-hidden>↗</span>
      </Link>
    </article>
  );
}

export function PlanCard({ plan, actions }: { plan: TravelPlan; actions?: React.ReactNode }) {
  const dateLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${plan.starts_on}T12:00:00`));
  const endLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${plan.ends_on}T12:00:00`));
  return (
    <article className="rounded-[24px] border border-[#e8e9e2] bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#edf4ee] px-3 py-1 text-xs font-bold capitalize text-[#416b4f]">{plan.travel_type} trip</span>
            {plan.status !== "upcoming" && <span className="rounded-full bg-[#f2f0eb] px-3 py-1 text-xs font-bold capitalize text-[#6e746f]">{plan.status}</span>}
          </div>
          <Link href={`/travel-plans/${plan.id}`} className="mt-3 block text-2xl font-semibold tracking-[-0.035em] text-[#20372a] hover:text-[#17684d]">{plan.destination}{plan.country && <span className="font-normal text-[#839087]">, {plan.country}</span>}</Link>
          <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-6 text-[#68746d]">{plan.description || "A new adventure is taking shape."}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#6b7b70]">
            <span className="flex items-center gap-1.5"><CalendarDays size={14} />{dateLabel} – {endLabel}</span>
            <span className="flex items-center gap-1.5"><Users size={14} />Hosted by {plan.owner.full_name}</span>
            {plan.budget_min != null && <span>Budget ${plan.budget_min}{plan.budget_max != null ? `–$${plan.budget_max}` : "+"}</span>}
          </div>
        </div>
        {actions}
      </div>
    </article>
  );
}
