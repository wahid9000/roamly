import Link from "next/link";
import { ArrowDown, ArrowRight, BadgeCheck, Globe2, HeartHandshake, MapPin, ShieldCheck, Sparkles, Star, Users, WandSparkles } from "lucide-react";
import { HomeRecommendations } from "@/components/home-recommendations";

const destinations = [
  { name: "Kyoto", country: "Japan", className: "destination-kyoto", travelers: "248 travelers" },
  { name: "Lisbon", country: "Portugal", className: "destination-lisbon", travelers: "186 travelers" },
  { name: "Bali", country: "Indonesia", className: "destination-bali", travelers: "312 travelers" },
  { name: "Patagonia", country: "Argentina", className: "destination-patagonia", travelers: "94 travelers" },
];

export default function Home() {
  return (
    <main>
      <section className="hero-photo relative min-h-[650px] overflow-hidden sm:min-h-[710px]">
        <div className="mx-auto flex min-h-[650px] max-w-[1320px] items-center px-5 py-20 sm:min-h-[710px] sm:px-8">
          <div className="max-w-2xl text-white">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold tracking-wide backdrop-blur-md"><Sparkles size={14} className="text-[#f8c787]" /> Your people are out there</span>
            <h1 className="mt-7 max-w-[690px] text-[50px] font-semibold leading-[1.02] tracking-[-0.065em] sm:text-[72px]">Go somewhere.<br /><span className="font-serif font-medium italic text-[#d9e8d7]">Find your people.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/80 sm:text-lg">Meet travelers who share your kind of curiosity. Plan a trip together, swap stories, and make the world feel a little smaller.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/explore" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#f4bc78] px-6 text-sm font-bold text-[#263c2d] transition hover:bg-[#ffd094]">Find a travel buddy <ArrowRight size={17} /></Link>
              <Link href="/travel-plans/add" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"><MapPin size={16} /> Share your next trip</Link>
            </div>
            <div className="mt-10 flex items-center gap-4 text-xs text-white/75">
              <div className="flex -space-x-2">
                {["M", "J", "A", "S"].map((letter, i) => <span key={letter} className={`grid size-8 place-items-center rounded-full border-2 border-[#395a47] text-[10px] font-bold text-[#22402f] ${["bg-[#eabf9b]", "bg-[#d9e2c6]", "bg-[#f0d7b4]", "bg-[#b4d1c1]"][i]}`}>{letter}</span>)}
              </div>
              <span><strong className="text-white">12,000+</strong> travelers found their people</span>
            </div>
          </div>
        </div>
        <a href="#destinations" className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-white/65 sm:flex">Keep exploring <ArrowDown size={13} /></a>
        <div className="absolute bottom-10 right-10 hidden max-w-[200px] rounded-2xl border border-white/30 bg-white/15 p-4 text-white backdrop-blur-lg xl:block">
          <span className="flex items-center gap-2 text-xs font-bold"><span className="size-2 rounded-full bg-[#a7e2b9]" /> Matching in real time</span>
          <p className="mt-2 text-xs leading-5 text-white/75">Your next adventure might already be someone else&apos;s plan.</p>
        </div>
      </section>

      <section className="border-b border-[#e9ebe5] bg-white py-6">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 text-xs font-semibold text-[#79847c] sm:px-8 md:justify-between">
          <span className="flex items-center gap-2"><ShieldCheck size={16} className="text-[#55916b]" /> Verified travelers</span>
          <span className="flex items-center gap-2"><Globe2 size={16} className="text-[#55916b]" /> 120+ countries</span>
          <span className="flex items-center gap-2"><HeartHandshake size={16} className="text-[#55916b]" /> Real connections</span>
          <span className="flex items-center gap-2"><Star size={16} className="fill-[#d9a85d] text-[#d9a85d]" /> 4.9 community rating</span>
        </div>
      </section>

      <section id="destinations" className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[.19em] text-[#668c6e]">The world is calling</p><h2 className="mt-3 text-3xl font-semibold tracking-[-.05em] text-[#1b3427] sm:text-4xl">Where are you dreaming of?</h2><p className="mt-3 max-w-xl text-sm leading-6 text-[#758078]">Find people already heading somewhere on your list—or spark the plan yourself.</p></div>
          <Link href="/explore" className="inline-flex items-center gap-2 text-sm font-bold text-[#286344]">Browse all destinations <ArrowRight size={16} /></Link>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map((destination) => <Link href={`/explore?destination=${encodeURIComponent(destination.name)}`} key={destination.name} className={`${destination.className} group relative flex h-[270px] flex-col justify-end overflow-hidden rounded-[24px] bg-cover bg-center p-5 text-white transition duration-500 hover:-translate-y-1`}>
            <span className="absolute right-4 top-4 rounded-full bg-black/20 px-3 py-1.5 text-[10px] font-bold backdrop-blur-sm">{destination.travelers}</span>
            <span className="text-xs font-semibold text-white/75">{destination.country}</span>
            <span className="mt-1 text-2xl font-semibold tracking-[-.04em]">{destination.name}</span>
            <span className="mt-3 flex items-center gap-1 text-xs font-semibold text-white/80">Find your people <ArrowRight size={13} className="transition group-hover:translate-x-1" /></span>
          </Link>)}
        </div>
      </section>

      <section id="how-it-works" className="bg-[#173c2e] py-20 text-white sm:py-24">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[.19em] text-[#b8d5be]">Three little steps</p><h2 className="mt-3 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">From “someday” to “see you there.”</h2><p className="mt-4 text-sm leading-6 text-white/65">Good travel stories start with a simple hello.</p></div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { number: "01", icon: <Users size={21} />, title: "Meet your kind of people", text: "Build a profile around how you love to travel, not just where you've been." },
              { number: "02", icon: <MapPin size={21} />, title: "Put a place on the map", text: "Share your itinerary and the dates you’ll be there. Your trip stays yours." },
              { number: "03", icon: <HeartHandshake size={21} />, title: "Make the connection", text: "Find a compatible traveler, request to join, and turn plans into memories." },
            ].map((step) => <article key={step.number} className="rounded-[24px] border border-white/15 bg-white/[.06] p-7">
              <div className="flex items-center justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-[#d9ebd9] text-[#23573c]">{step.icon}</span><span className="text-sm font-bold text-white/35">{step.number}</span></div>
              <h3 className="mt-7 text-xl font-semibold tracking-[-.03em]">{step.title}</h3><p className="mt-3 text-sm leading-6 text-white/65">{step.text}</p>
            </article>)}
          </div>
        </div>
      </section>

      <HomeRecommendations />

      <section id="trust" className="mx-auto grid max-w-[1320px] gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.19em] text-[#668c6e]">Good people. Better journeys.</p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-[-.05em] text-[#1b3427] sm:text-4xl">A little trust makes a big world feel closer.</h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-[#758078]">Travel is personal. Roamly gives you the context to make connections at your own pace—from thoughtful profiles to post-trip reviews.</p>
          <div className="mt-8 space-y-5">
            {[
              ["Profiles with personality", "Get a feel for someone's travel style, interests, and story."],
              ["A clearer picture", "Read reviews from travelers who've actually shared a trip."],
              ["Your plans, your choice", "Control your itinerary and decide who you'd like to meet."],
            ].map(([title, detail]) => <div key={title} className="flex gap-3"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#e7f0e7] text-[#45815b]"><BadgeCheck size={15} /></span><span><strong className="block text-sm text-[#304539]">{title}</strong><span className="mt-1 block text-xs leading-5 text-[#7c8780]">{detail}</span></span></div>)}
          </div>
        </div>
        <div className="relative min-h-[390px] overflow-hidden rounded-[30px] bg-[#dbe8dd] p-7 sm:min-h-[470px] sm:p-10">
          <div className="absolute inset-0 bg-cover bg-center opacity-90" style={{ backgroundImage: "linear-gradient(0deg,rgba(24,56,39,.2),transparent 80%),url(https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1300&q=85)" }} />
          <div className="absolute bottom-6 left-6 right-6 rounded-[22px] border border-white/50 bg-white/90 p-5 shadow-xl backdrop-blur-md sm:bottom-8 sm:left-8 sm:right-8">
            <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-xs font-bold text-[#4c775a]"><ShieldCheck size={16} /> COMMUNITY CARE</span><span className="flex items-center gap-1 text-xs font-bold text-[#95743c]"><Star size={13} fill="currentColor" /> 4.9 / 5</span></div>
            <p className="mt-3 text-lg font-semibold leading-6 tracking-[-.02em] text-[#1c3527]">“The best connections started with a shared itinerary.”</p>
            <p className="mt-2 text-xs text-[#758078]">— Sam & Nia, hiking the Dolomites</p>
          </div>
        </div>
      </section>

      <section id="stories" className="bg-[#f0f3ed] py-20 sm:py-24">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[.19em] text-[#668c6e]">The good stuff</p><h2 className="mt-3 text-3xl font-semibold tracking-[-.05em] text-[#1b3427] sm:text-4xl">The stories go with you.</h2></div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { quote: "I was nervous about meeting someone new abroad. By day two, it felt like we'd been traveling together for years.", name: "Lena M.", trip: "Lisbon to Porto", initials: "LM" },
              { quote: "We planned a sunrise hike with strangers from the app. It became the highlight of my entire trip.", name: "Andre K.", trip: "Dolomites, Italy", initials: "AK" },
              { quote: "Roamly helped me find people who travel the way I do: slowly, curiously, and always with room for dessert.", name: "Priya S.", trip: "Kyoto, Japan", initials: "PS" },
            ].map((story) => <article key={story.name} className="rounded-[24px] bg-white p-6 sm:p-7"><div className="flex gap-1 text-[#d6a554]">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} fill="currentColor" />)}</div><p className="mt-5 min-h-[100px] text-base leading-7 text-[#3b4e41]">“{story.quote}”</p><div className="mt-6 flex items-center gap-3 border-t border-[#edf0e9] pt-5"><span className="grid size-10 place-items-center rounded-full bg-[#e8efe7] text-xs font-bold text-[#416b4f]">{story.initials}</span><span><strong className="block text-sm text-[#2c4033]">{story.name}</strong><span className="mt-1 block text-xs text-[#839087]">Met on the way to {story.trip}</span></span></div></article>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="relative overflow-hidden rounded-[30px] bg-[#dff0e4] px-7 py-12 sm:px-12 sm:py-16">
          <div className="absolute -right-10 -top-20 size-72 rounded-full bg-[#c4e1ce]/70 blur-2xl" />
          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold text-[#477252]"><WandSparkles size={14} /> YOUR NEXT CHAPTER</span><h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-.055em] text-[#183b2a] sm:text-5xl">The world is a lot more fun with a friend.</h2><p className="mt-4 max-w-xl text-sm leading-6 text-[#587260]">Your next trip is already out there. Find the people who make it unforgettable.</p></div>
            <Link href="/register" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#17684d] px-7 py-4 text-sm font-bold text-white shadow-lg shadow-[#17684d]/15 transition hover:-translate-y-0.5 hover:bg-[#12553d]">Start your free journey <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
