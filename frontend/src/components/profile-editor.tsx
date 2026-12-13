"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { uploadImage } from "@/services/media/media.service";
import { updateMyProfile } from "@/services/users/users.service";

const MAX_PROFILE_LIST_ITEMS = 20;
const MAX_PROFILE_LIST_ITEM_LENGTH = 80;
const MAX_PROFILE_LIST_INPUT_LENGTH = MAX_PROFILE_LIST_ITEMS * (MAX_PROFILE_LIST_ITEM_LENGTH + 1);

export function ProfileEditor() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? "");
  const [error, setError] = useState("");
  if (!user) return <p className="text-sm text-[#768178]">Sign in to edit your profile.</p>;

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    setError("");
    try {
      setAvatarUrl(await uploadImage(file));
      toast("Profile photo uploaded.");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The profile photo could not be uploaded.";
      setError(message);
      toast(message, "error");
    } finally {
      setAvatarUploading(false);
      event.target.value = "";
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (avatarUploading) {
      setError("Wait for the profile photo upload to finish before saving.");
      return;
    }
    const data = new FormData(event.currentTarget);
    const fullName = String(data.get("full_name") ?? "").trim();
    const bio = String(data.get("bio") ?? "").trim();
    const currentLocation = String(data.get("current_location") ?? "").trim();
    const interests = parseList(data.get("interests"));
    const visitedCountries = parseList(data.get("visited_countries"));
    const latitudeInput = String(data.get("latitude") ?? "").trim();
    const longitudeInput = String(data.get("longitude") ?? "").trim();
    const latitude = latitudeInput ? Number(latitudeInput) : null;
    const longitude = longitudeInput ? Number(longitudeInput) : null;
    if (fullName.length < 2 || fullName.length > 120) {
      setError("Your name must be between 2 and 120 characters.");
      return;
    }
    if (bio.length > 2000 || currentLocation.length > 160 || avatarUrl.length > 1000) {
      setError("One or more profile fields exceed their maximum length.");
      return;
    }
    if ([...interests, ...visitedCountries].some((item) => item.length > MAX_PROFILE_LIST_ITEM_LENGTH)
      || interests.length > MAX_PROFILE_LIST_ITEMS
      || visitedCountries.length > MAX_PROFILE_LIST_ITEMS) {
      setError(`Use at most ${MAX_PROFILE_LIST_ITEMS} interests and countries, with no item longer than ${MAX_PROFILE_LIST_ITEM_LENGTH} characters.`);
      return;
    }
    if (
      (latitudeInput === "") !== (longitudeInput === "")
      || (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90))
      || (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
    ) {
      setError("Enter both valid coordinates, or leave both blank.");
      return;
    }
    if (avatarUrl && !isHttpsUrl(avatarUrl)) {
      setError("Profile photo URLs must use HTTPS.");
      return;
    }
    setBusy(true);
    try {
      await updateMyProfile({
        full_name: fullName,
        avatar_url: avatarUrl || null,
        bio,
        interests,
        visited_countries: visitedCountries,
        current_location: currentLocation,
        latitude,
        longitude,
      });
      await refresh();
      toast("Profile saved.");
      router.refresh();
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : "Your profile could not be saved.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={save} className="space-y-5">
    {error && <p role="alert" className="rounded-xl bg-[#fff4f1] px-4 py-3 text-sm text-[#9b4235]">{error}</p>}
    <ProfileField label="Full name" name="full_name" required minLength={2} maxLength={120} defaultValue={user.full_name} />
    <ProfileField label="Current location" name="current_location" maxLength={160} placeholder="City, country" defaultValue={user.current_location} />
    <div className="grid gap-4 sm:grid-cols-2">
      <ProfileField label="Approximate latitude" name="latitude" type="number" min="-90" max="90" step="any" placeholder="e.g. 35.7" defaultValue={user.latitude ?? ""} />
      <ProfileField label="Approximate longitude" name="longitude" type="number" min="-180" max="180" step="any" placeholder="e.g. 139.7" defaultValue={user.longitude ?? ""} />
    </div>
    <p className="-mt-2 text-xs leading-5 text-[#8b958e]">Map coordinates are rounded to protect your exact location. Use city-center coordinates only.</p>
    <label className="block text-sm font-semibold text-[#33463a]">Profile photo URL
      <input name="avatar_url" type="url" maxLength={1000} pattern="https://.+" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="Upload a photo or paste a secure image URL" className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
    </label>
    <label className={`inline-flex cursor-pointer items-center rounded-full border border-[#dfe5df] px-4 py-2.5 text-xs font-bold text-[#4d6253] hover:bg-[#f7faf6] ${avatarUploading ? "pointer-events-none opacity-60" : ""}`}>
      {avatarUploading && <LoaderCircle size={14} className="mr-2 animate-spin" />}{avatarUploading ? "Uploading profile photo..." : "Upload profile photo"}
      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={uploadAvatar} disabled={avatarUploading || busy} />
    </label>
    <ProfileField label="About you" name="bio" multiline rows={4} maxLength={2000} defaultValue={user.bio} placeholder="Tell travelers what kind of adventures you love." />
    <ProfileField label="Travel interests" name="interests" maxLength={MAX_PROFILE_LIST_INPUT_LENGTH} placeholder="Hiking, food, photography" defaultValue={user.interests.join(", ")} hint={`Up to ${MAX_PROFILE_LIST_ITEMS} items, ${MAX_PROFILE_LIST_ITEM_LENGTH} characters each.`} />
    <ProfileField label="Countries you've visited" name="visited_countries" maxLength={MAX_PROFILE_LIST_INPUT_LENGTH} placeholder="Japan, Portugal, Peru" defaultValue={user.visited_countries.join(", ")} hint={`Up to ${MAX_PROFILE_LIST_ITEMS} items, ${MAX_PROFILE_LIST_ITEM_LENGTH} characters each.`} />
    <button disabled={busy || avatarUploading} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#17684d] px-6 text-sm font-bold text-white hover:bg-[#12553d] disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? "Saving..." : "Save profile"}</button>
  </form>;
}

function ProfileField({ label, multiline, rows, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; multiline?: boolean; rows?: number; hint?: string }) {
  return <label className="block text-sm font-semibold text-[#33463a]">{label}
    {multiline ? <textarea name={props.name} required={props.required} minLength={props.minLength} maxLength={props.maxLength} defaultValue={props.defaultValue as string} placeholder={props.placeholder} rows={rows ?? 3} className="mt-2 w-full rounded-xl border border-[#e0e5df] bg-white px-4 py-3 text-sm font-normal leading-6 outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
      : <input {...props} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />}
    {hint && <span className="mt-1.5 block text-xs font-normal text-[#8b958e]">{hint}</span>}
  </label>;
}

function parseList(value: FormDataEntryValue | null) {
  return String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
}

function isHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}
