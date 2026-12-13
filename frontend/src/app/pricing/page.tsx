"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Check, Crown, LoaderCircle, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, ApiError } from "@/lib/api";

export default function PricingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function checkout(interval: "monthly" | "yearly" | "verified-badge") {
    if (!user) { router.push("/register"); return; }
    setBusy(interval);
    setError("");
    try {
      const result = await api<{ checkout_url: string }>(interval === "verified-badge"
        ? "/billing/verified-badge"
        : "/billing/checkout", {
        method: "POST",
        body: JSON.stringify(interval === "verified-badge" ? {} : { interval }),
      });
      window.location.assign(result.checkout_url);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Checkout could not be started.");
    } finally {
      setBusy("");
    }
  }

  return <main className="min-h-[65vh]">
    <section className="bg-[#edf3ec] px-5 py-16 text-center sm:px-8 sm:py-20"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#648a6d]">Membership</p><h1 className="mt-3 text-4xl font-semibold tracking-[-.06em] text-[#1b3427] sm:text-5xl">More connection. Less scrolling.</h1><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#718078]">Find the plan that gives your next adventure a little more room to happen.</p></section>
    <section className="mx-auto max-w-[1050px] px-5 py-12 sm:px-8 sm:py-16">
      {error && <p role="alert" className="mb-6 rounded-xl bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        <PricingCard label="Monthly explorer" price="$8" period="/ month" detail="A flexible way to meet your people." icon={<CompassIcon />} busy={busy === "monthly"} onClick={() => void checkout("monthly")} features={["Unlimited trip plans", "Discover compatible travelers", "Send and manage join requests", "Share trip photos"]} />
        <PricingCard label="Annual explorer" price="$72" period="/ year" detail="A full year of possibilities, at a better rate." icon={<Crown size={20} />} featured busy={busy === "yearly"} onClick={() => void checkout("yearly")} features={["Everything in Monthly", "Save 25% over monthly", "A year of uninterrupted discovery", "Support the Roamly community"]} />
      </div>
      <section className="mt-6 flex flex-col justify-between gap-5 rounded-[24px] border border-[#e8e9e2] bg-white p-6 sm:flex-row sm:items-center sm:p-7">
        <div className="flex gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#f8f0df] text-[#aa8246]"><BadgeCheck size={21} /></span><div><h2 className="font-bold text-[#2c4334]">Verified traveler badge</h2><p className="mt-1 max-w-xl text-xs leading-5 text-[#7e8981]">Available to active subscribers as a one-time add-on. Subscription checkout must complete first.</p></div></div>
        <button disabled={busy !== "" || user?.is_verified} onClick={() => void checkout("verified-badge")} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[#e7d8b7] bg-[#fcf8ee] px-5 text-sm font-bold text-[#8c6b37] hover:bg-[#f8f0df] disabled:opacity-50">{busy === "verified-badge" ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={15} />}{user?.is_verified ? "You’re verified" : "Add verified badge"}</button>
      </section>
      <p className="mt-6 text-center text-xs text-[#929b94]">Secure payment processing by Stripe. Prices are illustrative until the Stripe Price IDs are configured.</p>
    </section>
  </main>;
}

function CompassIcon() {
  return <span className="text-[#4d805c]"><Sparkles size={20} /></span>;
}

function PricingCard({ label, price, period, detail, icon, features, featured, busy, onClick }: { label: string; price: string; period: string; detail: string; icon: React.ReactNode; features: string[]; featured?: boolean; busy: boolean; onClick: () => void }) {
  return <article className={`rounded-[26px] border p-7 sm:p-8 ${featured ? "border-[#b8d3be] bg-[#f4f8f2] shadow-[0_20px_50px_-40px_rgba(27,65,46,.45)]" : "border-[#e8e9e2] bg-white"}`}>
    <div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-2xl bg-white">{icon}</span>{featured && <span className="rounded-full bg-[#dcebdd] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#416b4f]">Best value</span>}</div>
    <p className="mt-5 text-sm font-bold text-[#607168]">{label}</p><p className="mt-2 text-4xl font-semibold tracking-[-.06em] text-[#1b3427]">{price}<span className="ml-1 text-sm font-medium tracking-normal text-[#869188]">{period}</span></p><p className="mt-2 text-sm text-[#7d8981]">{detail}</p>
    <ul className="mt-6 space-y-3 border-t border-[#e7ece5] pt-6">{features.map((feature) => <li key={feature} className="flex items-center gap-2.5 text-sm text-[#53645a]"><Check size={15} className="text-[#568866]" />{feature}</li>)}</ul>
    <button onClick={onClick} disabled={busy} className={`mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold transition disabled:opacity-60 ${featured ? "bg-[#17684d] text-white hover:bg-[#12553d]" : "border border-[#dfe5df] bg-white text-[#365742] hover:bg-[#f4f8f2]"}`}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : null}{busy ? "Starting checkout..." : "Choose this plan"}</button>
  </article>;
}
