"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { uploadImage } from "@/services/media/media.service";
import { updateMyProfile } from "@/services/users/users.service";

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
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      await updateMyProfile({
        full_name: String(data.get("full_name")),
        avatar_url: avatarUrl || null,
        bio: String(data.get("bio")),
        interests: String(data.get("interests")).split(",").map((item) => item.trim()).filter(Boolean),
        visited_countries: String(data.get("visited_countries")).split(",").map((item) => item.trim()).filter(Boolean),
        current_location: String(data.get("current_location")),
        latitude: data.get("latitude") ? Number(data.get("latitude")) : null,
        longitude: data.get("longitude") ? Number(data.get("longitude")) : null,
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
    <ProfileField label="Full name" name="full_name" required defaultValue={user.full_name} />
    <ProfileField label="Current location" name="current_location" placeholder="City, country" defaultValue={user.current_location} />
    <div className="grid gap-4 sm:grid-cols-2">
      <ProfileField label="Approximate latitude" name="latitude" type="number" min="-90" max="90" step="any" placeholder="e.g. 35.7" defaultValue={user.latitude ?? ""} />
      <ProfileField label="Approximate longitude" name="longitude" type="number" min="-180" max="180" step="any" placeholder="e.g. 139.7" defaultValue={user.longitude ?? ""} />
    </div>
    <p className="-mt-2 text-xs leading-5 text-[#8b958e]">Map coordinates are rounded to protect your exact location. Use city-center coordinates only.</p>
    <label className="block text-sm font-semibold text-[#33463a]">Profile photo URL
      <input name="avatar_url" type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="Upload a photo or paste a secure image URL" className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
    </label>
    <label className={`inline-flex cursor-pointer items-center rounded-full border border-[#dfe5df] px-4 py-2.5 text-xs font-bold text-[#4d6253] hover:bg-[#f7faf6] ${avatarUploading ? "pointer-events-none opacity-60" : ""}`}>
      {avatarUploading && <LoaderCircle size={14} className="mr-2 animate-spin" />}{avatarUploading ? "Uploading profile photo..." : "Upload profile photo"}
      <input type="file" accept="image/*" className="sr-only" onChange={uploadAvatar} disabled={avatarUploading} />
    </label>
    <ProfileField label="About you" name="bio" multiline rows={4} defaultValue={user.bio} placeholder="Tell travelers what kind of adventures you love." />
    <ProfileField label="Travel interests" name="interests" placeholder="Hiking, food, photography" defaultValue={user.interests.join(", ")} />
    <ProfileField label="Countries you've visited" name="visited_countries" placeholder="Japan, Portugal, Peru" defaultValue={user.visited_countries.join(", ")} />
    <button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#17684d] px-6 text-sm font-bold text-white hover:bg-[#12553d] disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? "Saving..." : "Save profile"}</button>
  </form>;
}

function ProfileField({ label, multiline, rows, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; multiline?: boolean; rows?: number }) {
  return <label className="block text-sm font-semibold text-[#33463a]">{label}
    {multiline ? <textarea name={props.name} required={props.required} defaultValue={props.defaultValue as string} placeholder={props.placeholder} rows={rows ?? 3} className="mt-2 w-full rounded-xl border border-[#e0e5df] bg-white px-4 py-3 text-sm font-normal leading-6 outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
      : <input {...props} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />}
  </label>;
}
