"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, CalendarDays, Check, CircleUserRound, Compass, MapPinned, Plus, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { PlanCard } from "@/components/cards";
import { api } from "@/lib/api";
import type { NotificationItem, TravelPlan } from "@/lib/types";
import type { JoinRequest } from "@/lib/types";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [joinRequests, setJoinRequests] = useState<(JoinRequest & { destination: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) return;
    Promise.all([api<TravelPlan[]>("/travel-plans/me"), api<NotificationItem[]>("/notifications")])
      .then(async ([myPlans, myNotifications]) => {
        setPlans(myPlans);
        setNotifications(myNotifications);
        const requestGroups = await Promise.all(myPlans.map(async (plan) => {
          const requests = await api<JoinRequest[]>(`/travel-plans/${plan.id}/join-requests`);
          return requests.map((request) => ({ ...request, destination: plan.destination }));
        }));
        setJoinRequests(requestGroups.flat());
      })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  async function markRead(notification: NotificationItem) {
    try {
      const updated = await api<NotificationItem>(`/notifications/${notification.id}/read`, { method: "POST" });
      setNotifications((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The notification could not be updated.");
    }

  }

  async function respondToRequest(request: JoinRequest & { destination: string }, status: "accepted" | "declined") {
    try {
      const updated = await api<JoinRequest>(`/travel-plans/${request.plan_id}/join-requests/${request.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setJoinRequests((current) => current.map((item) => item.id === updated.id ? { ...item, status: updated.status } : item));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The travel request could not be updated."); }
  }

  if (authLoading || (user && loading)) return <main className="mx-auto min-h-[65vh] max-w-[1320px] px-5 py-14 sm:px-8"><div className="h-52 animate-pulse rounded-[28px] bg-white" /></main>;
  if (!user) return <main className="mx-auto min-h-[65vh] max-w-[800px] px-5 py-20 text-center"><CircleUserRound className="mx-auto text-[#4e815c]" size={38} /><h1 className="mt-5 text-3xl font-semibold tracking-[-.05em] text-[#1b3427]">Your travel dashboard awaits.</h1><p className="mt-3 text-sm text-[#7b867e]">Sign in to manage your trips, requests, and travel profile.</p><Link href="/login" className="mt-6 inline-flex rounded-full bg-[#17684d] px-6 py-3 text-sm font-bold text-white">Log in</Link></main>;

  return <main className="mx-auto min-h-[65vh] max-w-[1320px] px-5 py-10 sm:px-8 sm:py-14">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#648a6d]">Your Roamly space</p><h1 className="mt-2 text-4xl font-semibold tracking-[-.055em] text-[#1b3427]">Good to have you, {user.full_name.split(" ")[0]}.</h1><p className="mt-3 text-sm text-[#79847c]">Keep your plans moving and your next connection close.</p></div>
      <div className="flex gap-2"><Link href="/profile/me" className="inline-flex h-11 items-center gap-2 rounded-full border border-[#dfe5df] px-4 text-sm font-bold text-[#4d6253] hover:bg-white"><CircleUserRound size={15} /> Edit profile</Link><Link href="/travel-plans/add" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#17684d] px-5 text-sm font-bold text-white hover:bg-[#12553d]"><Plus size={16} /> Share a trip</Link></div>
    </div>
    {error && <p role="alert" className="mt-6 rounded-xl bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
    <div className="mt-8 grid gap-4 sm:grid-cols-3">
      <StatCard icon={<MapPinned size={18} />} label="Your travel plans" value={String(plans.length)} detail="Itineraries in your pocket" />
      <StatCard icon={<CalendarDays size={18} />} label="Upcoming adventures" value={String(plans.filter((plan) => plan.status === "upcoming").length)} detail="Ready to become a story" />
      <StatCard icon={<Bell size={18} />} label="New notifications" value={String(notifications.filter((item) => !item.read_at).length)} detail="Requests and updates" />
    </div>
    <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_350px]">
      <section>
        <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7b8c80]">On the horizon</p><h2 className="mt-1 text-xl font-bold text-[#263b31]">Your travel plans</h2></div><Link href="/travel-plans" className="text-xs font-bold text-[#467050] hover:underline">View all</Link></div>
        {plans.length ? <div className="space-y-4">{plans.slice(0, 3).map((plan) => <PlanCard key={plan.id} plan={plan} />)}</div>
          : <div className="rounded-[24px] border border-dashed border-[#d9e2d9] bg-white p-8 text-center"><span className="mx-auto grid size-11 place-items-center rounded-2xl bg-[#edf4ee] text-[#4c7a59]"><Compass size={20} /></span><p className="mt-3 font-semibold text-[#405a48]">Your next trip is waiting to happen.</p><Link href="/travel-plans/add" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#17684d] px-5 py-2.5 text-xs font-bold text-white">Add your first plan <ArrowRight size={14} /></Link></div>}
      </section>
      <aside className="space-y-4">
        <section className="rounded-[24px] border border-[#e8e9e2] bg-white p-5">
          <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7b8c80]">People want to join</p><h2 className="mt-1 text-lg font-bold text-[#263b31]">Trip requests</h2></div><UsersIcon /></div>
          {joinRequests.length ? <ul className="mt-4 space-y-3">{joinRequests.slice(0, 6).map((request) => <li key={request.id} className="rounded-xl bg-[#f7f8f5] p-3"><p className="text-xs font-semibold text-[#526258]">Request for {request.destination}</p>{request.message && <p className="mt-1 text-xs leading-5 text-[#849087]">“{request.message}”</p>}<div className="mt-2 flex items-center justify-between"><span className={`text-[10px] font-bold capitalize ${request.status === "pending" ? "text-[#b18445]" : request.status === "accepted" ? "text-[#4c805a]" : "text-[#9b6658]"}`}>{request.status}</span>{request.status === "pending" && <span className="flex gap-2"><button onClick={() => void respondToRequest(request, "accepted")} className="text-[10px] font-bold text-[#4c805a]">Accept</button><button onClick={() => void respondToRequest(request, "declined")} className="text-[10px] font-bold text-[#9b6658]">Decline</button></span>}</div></li>)}</ul>
            : <p className="mt-4 rounded-xl bg-[#f7f8f5] p-4 text-xs leading-5 text-[#89938c]">Join requests for your trips will appear here.</p>}
        </section>
        <section className="rounded-[24px] border border-[#e8e9e2] bg-white p-5">
          <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7b8c80]">Stay in the loop</p><h2 className="mt-1 text-lg font-bold text-[#263b31]">Notifications</h2></div><Bell size={18} className="text-[#668c6e]" /></div>
          {notifications.length ? <ul className="mt-4 divide-y divide-[#edf0e9]">{notifications.slice(0, 6).map((item) => <li key={item.id} className="flex items-start gap-3 py-3"><span className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full ${item.read_at ? "bg-[#f1f3ef] text-[#929b94]" : "bg-[#eaf3ea] text-[#4a8059]"}`}>{item.read_at ? <Check size={12} /> : <Sparkles size={12} />}</span><div className="min-w-0 flex-1"><Link href={item.link} className="text-xs leading-5 text-[#526258] hover:text-[#17684d]">{item.message}</Link><p className="mt-1 text-[10px] text-[#9aa29c]">{new Date(item.created_at).toLocaleDateString()}</p></div>{!item.read_at && <button onClick={() => void markRead(item)} className="text-[10px] font-bold text-[#5b8365]">Read</button>}</li>)}</ul>
            : <p className="mt-5 rounded-xl bg-[#f7f8f5] p-4 text-xs leading-5 text-[#89938c]">You’re all caught up. New trip requests and updates will show here.</p>}
        </section>
        <Link href="/explore" className="block rounded-[24px] bg-[#173c2e] p-5 text-white transition hover:bg-[#204c39]"><span className="flex items-center justify-between"><Compass size={19} className="text-[#b8d5be]" /><ArrowRight size={16} /></span><strong className="mt-5 block text-lg">Find your next buddy</strong><span className="mt-1 block text-xs leading-5 text-white/65">See travelers and plans that could fit your next adventure.</span></Link>
      </aside>
    </div>
  </main>;
}

function StatCard({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <article className="rounded-[22px] border border-[#e8e9e2] bg-white p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-[#7a857e]">{label}</span><span className="text-[#548463]">{icon}</span></div><p className="mt-4 text-3xl font-semibold tracking-[-.05em] text-[#243b2c]">{value}</p><p className="mt-1 text-xs text-[#8b958e]">{detail}</p></article>;
}

function UsersIcon() {
  return <span className="text-[#668c6e]"><Compass size={18} /></span>;
}
