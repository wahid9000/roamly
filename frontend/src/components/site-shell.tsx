"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LoaderCircle, Menu, PlaneTakeoff, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { ApiError } from "@/lib/api";

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const links = user?.role === "admin"
    ? [
      { href: "/admin", label: "Admin dashboard" },
      { href: "/admin#users", label: "Manage users" },
      { href: "/admin#plans", label: "Manage plans" },
    ]
    : [{ href: "/explore", label: "Explore travelers" }, ...(user ? [{ href: "/travel-plans", label: "My trips" }] : [])];

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      toast("You’ve been logged out.");
      setMenuOpen(false);
      router.push("/");
    } catch (reason) {
      toast(reason instanceof ApiError ? reason.message : "Log out failed. Please try again.", "error");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#e7e8e1]/80 bg-[#faf9f6]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Roamly home">
          <span className="grid size-10 place-items-center rounded-2xl bg-[#17684d] text-white">
            <PlaneTakeoff size={19} strokeWidth={2.2} />
          </span>
          <span className="text-[21px] font-bold tracking-[-0.06em] text-[#173c2e]">roamly<span className="text-[#e7a65a]">.</span></span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-[#58645d] transition hover:text-[#17684d]">
              {link.label}
            </Link>
          ))}
          {user && <Link href="/dashboard" className="text-sm font-medium text-[#58645d] transition hover:text-[#17684d]">Dashboard</Link>}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {loading ? <span className="h-9 w-24 animate-pulse rounded-full bg-[#ecece6]" /> : user ? (
            <>
              <Link href={`/profile/${user.id}`} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold text-[#263b31] hover:bg-[#eff1ec]">
                <Avatar name={user.full_name} src={user.avatar_url} size="sm" />
                <span className="max-w-28 truncate">{user.full_name.split(" ")[0]}</span>
              </Link>
              <button onClick={() => void handleLogout()} disabled={loggingOut} className="flex items-center gap-2 text-sm font-semibold text-[#6a746e] hover:text-[#173c2e] disabled:opacity-60">{loggingOut && <LoaderCircle size={14} className="animate-spin" />}{loggingOut ? "Logging out..." : "Log out"}</button>
            </>
          ) : (
            <>
              <Link href="/login" className="px-3 py-2 text-sm font-semibold text-[#43534a] hover:text-[#17684d]">Log in</Link>
              <Link href="/register" className="rounded-full bg-[#17684d] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#12553d]">Join Roamly</Link>
            </>
          )}
        </div>

        <button className="grid size-10 place-items-center rounded-full border border-[#e7e8e1] text-[#263b31] md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && <div className="border-t border-[#e7e8e1] bg-[#faf9f6] px-5 py-5 md:hidden">
        <nav className="flex flex-col gap-1">
          {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-[#43534a] hover:bg-[#eef1eb]">{link.label}</Link>)}
          {user ? <>
            <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-[#43534a] hover:bg-[#eef1eb]">Dashboard</Link>
            <Link href={`/profile/${user.id}`} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-[#43534a] hover:bg-[#eef1eb]">My profile</Link>
            <button onClick={() => void handleLogout()} disabled={loggingOut} className="flex items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#9b4d3c] hover:bg-[#f5e9e5] disabled:opacity-60">{loggingOut && <LoaderCircle size={15} className="animate-spin" />}{loggingOut ? "Logging out..." : "Log out"}</button>
          </> : <>
            <Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-[#43534a] hover:bg-[#eef1eb]">Log in</Link>
            <Link href="/register" onClick={() => setMenuOpen(false)} className="mt-2 rounded-full bg-[#17684d] px-5 py-3 text-center text-sm font-bold text-white">Create your account</Link>
          </>}
        </nav>
      </div>}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-[#173c2e] text-white">
      <div className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8">
        <div className="grid gap-10 border-b border-white/15 pb-11 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid size-10 place-items-center rounded-2xl bg-white/10"><PlaneTakeoff size={19} /></span>
              <span className="text-[21px] font-bold tracking-[-0.06em]">roamly<span className="text-[#f4bc78]">.</span></span>
            </Link>
            <p className="mt-5 text-sm leading-6 text-white/65">The best part of the journey is who you meet along the way. Find your people, then find your next place.</p>
          </div>
          <FooterColumn title="Discover" links={[["Explore travelers", "/explore"], ["Travel plans", "/travel-plans"], ["How it works", "/#how-it-works"]]} />
          <FooterColumn title="Your account" links={[["Join Roamly", "/register"], ["Log in", "/login"], ["Membership", "/pricing"]]} />
          <FooterColumn title="Community" links={[["Traveler stories", "/#stories"], ["Safety & trust", "/#trust"], ["Help center", "mailto:hello@roamly.example"]]} />
        </div>
        <div className="flex flex-col gap-3 pt-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Roamly Travel Community. Made for the in-between moments.</span>
          <span>Go together. Come back with stories.</span>
        </div>
      </div>
    </footer>
  );
}

export function Avatar({ name, src, size = "md" }: { name: string; src?: string | null; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "size-8 text-xs", md: "size-12 text-sm", lg: "size-20 text-xl" };
  if (src) {
    const dimensions = { sm: 32, md: 48, lg: 80 };
    return <Image src={src} alt={name} width={dimensions[size]} height={dimensions[size]} unoptimized className={`${sizes[size]} rounded-full object-cover`} />;
  }
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
  return <span className={`${sizes[size]} grid shrink-0 place-items-center rounded-full bg-[#dce9df] font-bold text-[#276147]`}>{initials}</span>;
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return <div>
    <h3 className="text-sm font-bold">{title}</h3>
    <ul className="mt-4 space-y-3">
      {links.map(([label, href]) => <li key={label}><Link href={href} className="text-sm text-white/65 transition hover:text-white">{label}</Link></li>)}
    </ul>
  </div>;
}
