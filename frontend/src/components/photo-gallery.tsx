"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";
import Image from "next/image";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { addTripPhoto, getTripPhotos } from "@/services/community/community.service";
import { uploadImage } from "@/services/media/media.service";
import type { TripPhoto } from "@/lib/types";

export function PhotoGallery({ planId }: { planId: number }) {
  const { user } = useAuth();
  const toast = useToast();
  const [photos, setPhotos] = useState<TripPhoto[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    getTripPhotos(planId)
      .then(setPhotos)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Trip photos could not be loaded."));
  }, [planId]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      const message = "Choose an image smaller than 10 MB.";
      setError(message);
      toast(message, "error");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const imageUrl = await uploadImage(file);
      const photo = await addTripPhoto(planId, imageUrl);
      setPhotos((current) => [photo, ...current]);
      toast("Trip photo uploaded.");
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : "The photo could not be uploaded.";
      setError(message);
      toast(message, "error");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return <section className="rounded-[24px] border border-[#e8e9e2] bg-white p-5 sm:p-6">
    <div className="flex items-center justify-between gap-4"><span><h2 className="text-lg font-bold text-[#2b4033]">Trip moments</h2><p className="mt-1 text-xs text-[#849087]">Share a little of the journey.</p></span>
      {user && <label className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#edf4ee] px-4 py-2.5 text-xs font-bold text-[#416b4f] hover:bg-[#e2eee4] ${uploading ? "pointer-events-none opacity-60" : ""}`}>
        {uploading ? <LoaderCircle size={15} className="animate-spin" /> : <ImagePlus size={15} />} {uploading ? "Uploading..." : "Add a photo"}
        <input type="file" accept="image/*" className="sr-only" onChange={upload} disabled={uploading} />
      </label>}
    </div>
    {error && <p role="alert" className="mt-4 rounded-lg bg-[#fff4f1] px-3 py-2 text-xs text-[#9b4235]">{error}</p>}
    {photos.length ? <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map((photo) => <a key={photo.id} href={photo.image_url} target="_blank" rel="noreferrer" className="relative aspect-square overflow-hidden rounded-xl bg-[#eef1eb]"><Image src={photo.image_url} alt={photo.caption || "Traveler's trip photo"} fill unoptimized sizes="(max-width: 640px) 50vw, 33vw" className="object-cover transition hover:scale-105" /></a>)}</div>
      : <div className="mt-5 rounded-2xl bg-[#f7f8f5] px-5 py-8 text-center text-sm text-[#849087]">{user ? "No photos shared yet. Add the first snapshot." : "Sign in to share photos from this trip."}</div>}
  </section>;
}
