"use client";

import { MapPin } from "lucide-react";
import type { Traveler } from "@/lib/types";
import { APIProvider, Map, Marker } from "@vis.gl/react-google-maps";

export function MapPreview({ travelers, location }: { travelers: Traveler[]; location: string }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mappedTravelers = travelers.filter(
    (traveler): traveler is Traveler & { latitude: number; longitude: number } =>
      traveler.latitude !== null && traveler.longitude !== null,
  );
  const center = mappedTravelers[0]
    ? { lat: mappedTravelers[0].latitude, lng: mappedTravelers[0].longitude }
    : { lat: 20, lng: 0 };
  return (
    <section className="overflow-hidden rounded-[24px] border border-[#e2e8e1] bg-white">
      <div className="flex items-center justify-between border-b border-[#edf0e9] px-5 py-4">
        <span><strong className="block text-sm text-[#2c4334]">Travelers nearby</strong><span className="mt-1 block text-xs text-[#88938b]">{location ? `Around ${location}` : "Explore places travelers are heading"}</span></span>
        <span className="flex items-center gap-1.5 rounded-full bg-[#edf5ef] px-3 py-1.5 text-xs font-bold text-[#477252]"><span className="size-1.5 rounded-full bg-[#66a979]" />{travelers.length} travelers</span>
      </div>
      <div className="relative h-[260px] overflow-hidden">
        {apiKey ? <APIProvider apiKey={apiKey}>
          <Map
            defaultCenter={center}
            defaultZoom={mappedTravelers.length ? 4 : 2}
            gestureHandling="greedy"
            style={{ width: "100%", height: "100%" }}
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
          >
            {mappedTravelers.map((traveler) => (
              <Marker
                key={traveler.id}
                position={{ lat: traveler.latitude, lng: traveler.longitude }}
                title={`${traveler.full_name} · ${traveler.current_location || "Traveler"}`}
              />
            ))}
          </Map>
          {mappedTravelers.length === 0 && <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-xl bg-white/95 p-3 text-center text-xs font-medium text-[#68746d] shadow">Travelers can add approximate city coordinates to appear on this map.</div>}
        </APIProvider>
          : <div className="map-grid relative h-full">
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-white/95 to-transparent px-5 pb-4 pt-12">
              <span className="text-xs font-semibold text-[#56685b]">Add a Google Maps key to see approximate traveler markers.</span>
              <span className="grid size-8 place-items-center rounded-full bg-white text-[#315a40] shadow-sm"><MapPin size={15} /></span>
            </div>
          </div>}
      </div>
    </section>
  );
}
