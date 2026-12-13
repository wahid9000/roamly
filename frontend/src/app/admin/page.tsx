"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, BadgeCheck, LoaderCircle, ShieldAlert, Trash2, Users } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  deleteAdminUser,
  getAdminActivity,
  getAdminOverview,
  getAdminTravelPlans,
  getAdminUsers,
  updateUserRole,
  type AdminPlan,
  type AdminUser,
  type AdminOverview,
} from "@/services/admin/admin.service";
import type { ActivityItem } from "@/lib/types";
import { deleteTravelPlan } from "@/services/travel-plans/travel-plans.service";

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace("/login"); return; }
    if (user.role !== "admin") { router.replace("/dashboard"); return; }
    Promise.all([
      getAdminOverview(),
      getAdminUsers(),
      getAdminTravelPlans(),
      getAdminActivity(),
    ])
      .then(([summary, allUsers, allPlans, recentActivity]) => {
        setOverview(summary);
        setUsers(allUsers);
        setPlans(allPlans);
        setActivity(recentActivity);
      })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  async function changeRole(target: AdminUser) {
    const role = target.role === "admin" ? "user" : "admin";
    const action = `role-${target.id}`;
    setPendingAction(action);
    setError("");
    try {
      await updateUserRole(target.id, role);
      setUsers((current) => current.map((item) => item.id === target.id ? { ...item, role } : item));
      toast(`Updated ${target.full_name} to ${role}.`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Role could not be updated.";
      setError(message);
      toast(message, "error");
    } finally {
      setPendingAction(null);
    }
  }

  async function deleteUser(target: AdminUser) {
    if (!window.confirm(`Permanently remove ${target.full_name} and their data?`)) return;
    const action = `user-${target.id}`;
    setPendingAction(action);
    setError("");
    try {
      await deleteAdminUser(target.id);
      setUsers((current) => current.filter((item) => item.id !== target.id));
      setOverview((current) => current ? { ...current, users: current.users - 1 } : current);
      toast(`${target.full_name} and their data were removed.`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "User could not be removed.";
      setError(message);
      toast(message, "error");
    } finally {
      setPendingAction(null);
    }
  }

  async function deletePlan(plan: AdminPlan) {
    if (!window.confirm(`Delete the travel plan to ${plan.destination}?`)) return;
    const action = `plan-${plan.id}`;
    setPendingAction(action);
    setError("");
    try {
      await deleteTravelPlan(plan.id);
      setPlans((current) => current.filter((item) => item.id !== plan.id));
      setOverview((current) => current ? { ...current, travel_plans: current.travel_plans - 1 } : current);
      toast(`The trip to ${plan.destination} was deleted.`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Travel plan could not be removed.";
      setError(message);
      toast(message, "error");
    } finally {
      setPendingAction(null);
    }
  }

  if (authLoading || loading) return <main className="mx-auto min-h-[65vh] max-w-[1200px] px-5 py-14"><div className="h-64 animate-pulse rounded-[28px] bg-white" /></main>;
  if (user?.role !== "admin") return <main className="mx-auto min-h-[65vh] max-w-[800px] px-5 py-20 text-center"><ShieldAlert className="mx-auto text-[#ba7966]" size={36} /><h1 className="mt-4 text-2xl font-bold text-[#304539]">Admin access required</h1><Link href="/dashboard" className="mt-4 inline-flex text-sm font-bold text-[#17684d]">Back to dashboard</Link></main>;

  return <main className="mx-auto min-h-[65vh] max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-[#648a6d]">Community operations</p><h1 className="mt-2 text-4xl font-semibold tracking-[-.055em] text-[#1b3427]">Admin dashboard</h1><p className="mt-3 text-sm text-[#79847c]">Manage members and keep the Roamly community welcoming.</p>
    {error && <p role="alert" className="mt-5 rounded-xl bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
    <div className="mt-7 grid gap-4 sm:grid-cols-2"><Metric label="Community members" value={overview?.users ?? 0} icon={<Users size={18} />} /><Metric label="Shared trip plans" value={overview?.travel_plans ?? 0} icon={<BadgeCheck size={18} />} /></div>
    <div className="mt-9 grid gap-8 lg:grid-cols-2">
      <section id="users" className="overflow-hidden rounded-[24px] border border-[#e8e9e2] bg-white"><div className="border-b border-[#edf0e9] p-5"><h2 className="font-bold text-[#304539]">Members</h2><p className="mt-1 text-xs text-[#849087]">Update roles or remove accounts.</p></div>
        <div className="divide-y divide-[#edf0e9]">{users.map((member) => <div key={member.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-bold text-[#354a3b]">{member.full_name}</p><p className="mt-1 truncate text-xs text-[#87928a]">{member.email}</p></div><div className="flex shrink-0 items-center gap-2"><button onClick={() => void changeRole(member)} disabled={member.id === user.id || pendingAction !== null} className="inline-flex items-center gap-1 rounded-full bg-[#edf4ee] px-3 py-1.5 text-[10px] font-bold capitalize text-[#416b4f] disabled:opacity-40">{pendingAction === `role-${member.id}` && <LoaderCircle size={12} className="animate-spin" />}{member.role}</button><button onClick={() => void deleteUser(member)} disabled={member.id === user.id || pendingAction !== null} aria-label={`Delete ${member.full_name}`} className="grid size-8 place-items-center rounded-full text-[#a26758] hover:bg-[#fff3f0] disabled:opacity-30">{pendingAction === `user-${member.id}` ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}</button></div></div>)}</div>
      </section>
      <section id="plans" className="overflow-hidden rounded-[24px] border border-[#e8e9e2] bg-white"><div className="border-b border-[#edf0e9] p-5"><h2 className="font-bold text-[#304539]">Travel plans</h2><p className="mt-1 text-xs text-[#849087]">Review public itineraries and remove unsuitable content.</p></div>
        <div className="divide-y divide-[#edf0e9]">{plans.map((plan) => <div key={plan.id} className="flex items-center justify-between gap-3 p-4"><div><Link href={`/travel-plans/${plan.id}`} className="text-sm font-bold text-[#354a3b] hover:text-[#17684d]">{plan.destination}</Link><p className="mt-1 text-xs capitalize text-[#87928a]">Host #{plan.owner_id} · {plan.status}</p></div><button onClick={() => void deletePlan(plan)} disabled={pendingAction !== null} aria-label={`Delete ${plan.destination}`} className="grid size-8 place-items-center rounded-full text-[#a26758] hover:bg-[#fff3f0] disabled:opacity-30">{pendingAction === `plan-${plan.id}` ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}</button></div>)}</div>
      </section>
    </div>
    <section id="activity" className="mt-8 overflow-hidden rounded-[24px] border border-[#e8e9e2] bg-white">
      <div className="flex items-center gap-3 border-b border-[#edf0e9] p-5"><Activity size={18} className="text-[#548463]" /><span><h2 className="font-bold text-[#304539]">Community activity</h2><p className="mt-1 text-xs text-[#849087]">Recent account, trip, request, and review events.</p></span></div>
      {activity.length ? <ul className="divide-y divide-[#edf0e9]">{activity.map((item) => <li key={item.id} className="flex flex-col justify-between gap-1 px-5 py-3 sm:flex-row sm:items-center"><span className="text-sm text-[#526258]">{item.summary}</span><span className="shrink-0 text-[11px] text-[#929b94]">{new Date(item.created_at).toLocaleString()}</span></li>)}</ul>
        : <p className="p-5 text-sm text-[#849087]">No activity has been recorded yet.</p>}
    </section>
  </main>;
}

function Metric({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return <article className="rounded-[22px] border border-[#e8e9e2] bg-white p-5"><div className="flex justify-between text-[#548463]">{icon}<span className="text-xs font-semibold text-[#7a857e]">{label}</span></div><p className="mt-4 text-3xl font-semibold text-[#243b2c]">{value}</p></article>;
}
