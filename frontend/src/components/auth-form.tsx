"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Compass, LoaderCircle } from "lucide-react";
import { FormEvent, useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const fullName = String(data.get("full_name") ?? "").trim();
    if (email.length > 254 || password.length < (isRegister ? 10 : 1) || password.length > 128) {
      setError("Check your email and password, then try again.");
      return;
    }
    if (isRegister && (fullName.length < 2 || fullName.length > 120)) {
      setError("Your name must be between 2 and 120 characters.");
      return;
    }
    setBusy(true);
    try {
      if (isRegister) {
        await register(fullName, email, password);
      } else {
        await login(email, password);
      }
      toast(isRegister ? "Your Roamly account is ready." : "Welcome back!");
      router.push("/dashboard");
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : "Something went wrong. Please try again.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-[calc(100vh-76px)] bg-white lg:grid-cols-[1fr_0.92fr]">
      <section className="flex items-center justify-center px-5 py-14 sm:px-10 lg:px-16 xl:px-24">
        <div className="w-full max-w-[430px]">
          <Link href="/" className="mb-12 inline-flex items-center gap-2 text-sm font-semibold text-[#617067] hover:text-[#17684d]"><ArrowLeft size={16} /> Back to Roamly</Link>
          <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-[#e8f1e8] text-[#17684d]"><Compass size={22} /></span>
          <p className="text-sm font-bold uppercase tracking-[0.17em] text-[#6c8c78]">{isRegister ? "Your next story starts here" : "Welcome back, traveler"}</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-[#172a21]">{isRegister ? "Find your travel people." : "Good to see you again."}</h1>
          <p className="mt-3 leading-6 text-[#68746d]">{isRegister ? "Create an account and turn your next solo itinerary into a shared adventure." : "Pick up where your next great adventure begins."}</p>

          <form onSubmit={submit} className="mt-9 space-y-5">
            {isRegister && <Field label="Full name" name="full_name" placeholder="How should we call you?" required minLength={2} maxLength={120} autoComplete="name" />}
            <Field label="Email address" name="email" placeholder="you@example.com" type="email" required maxLength={254} autoComplete="email" onBlur={(event) => { event.currentTarget.value = event.currentTarget.value.trim(); }} />
            <Field label="Password" name="password" placeholder={isRegister ? "At least 10 characters" : "Your password"} type="password" required minLength={isRegister ? 10 : 1} maxLength={128} autoComplete={isRegister ? "new-password" : "current-password"} />
            {error && <p role="alert" className="rounded-xl border border-[#f1d0c8] bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
            <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#17684d] text-sm font-bold text-white transition hover:bg-[#12553d] disabled:cursor-not-allowed disabled:opacity-65">
              {busy ? <><LoaderCircle size={17} className="animate-spin" /> Please wait...</> : <>{isRegister ? "Create free account" : "Log in"} <ArrowRight size={17} /></>}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#6c7770]">{isRegister ? "Already found us?" : "New to Roamly?"}{" "}
            <Link href={isRegister ? "/login" : "/register"} className="font-bold text-[#17684d] hover:underline">{isRegister ? "Log in" : "Create an account"}</Link>
          </p>
          <p className="mt-8 text-center text-xs leading-5 text-[#929a94]">By continuing, you agree to travel kindly and respect the Roamly community.</p>
        </div>
      </section>
      <aside className="relative hidden min-h-[700px] overflow-hidden bg-[#183a2d] lg:block">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "linear-gradient(180deg,rgba(13,36,26,.1),rgba(13,36,26,.72)),url(https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1500&q=85)" }} />
        <div className="absolute inset-x-0 bottom-0 p-14 text-white xl:p-20">
          <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold backdrop-blur">A world of shared stories</span>
          <p className="mt-6 max-w-lg text-4xl font-semibold leading-tight tracking-[-0.04em]">“I came for the mountains. I left with friends for life.”</p>
          <p className="mt-5 text-sm text-white/75">Maya R. · Roamly traveler since 2024</p>
        </div>
      </aside>
    </main>
  );
}

function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="block text-sm font-semibold text-[#33463a]">{label}
    <input {...props} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal text-[#263b31] outline-none transition placeholder:text-[#a0aaa3] focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
  </label>;
}
