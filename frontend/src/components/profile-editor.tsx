"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { uploadImage } from "@/lib/cloudinary";
import { useAuth } from "@/components/auth-provider";

export function ProfileEditor() {
  const { user, refresh } = useAuth();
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
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The profile photo could not be uploaded.");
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
      await api("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: data.get("full_name"),
          avatar_url: avatarUrl || null,
          bio: data.get("bio"),
          interests: String(data.get("interests")).split(",").map((item) => item.trim()).filter(Boolean),
          visited_countries: String(data.get("visited_countries")).split(",").map((item) => item.trim()).filter(Boolean),
          current_location: data.get("current_location"),
          latitude: data.get("latitude") ? Number(data.get("latitude")) : null,
          longitude: data.get("longitude") ? Number(data.get("longitude")) : null,
        }),
      });
      await refresh();
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Your profile could not be saved.");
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
      {avatarUploading ? "Uploading profile photo..." : "Upload profile photo"}
      <input type="file" accept="image/*" className="sr-only" onChange={uploadAvatar} disabled={avatarUploading} />
    </label>
    <ProfileField label="About you" name="bio" multiline rows={4} defaultValue={user.bio} placeholder="Tell travelers what kind of adventures you love." />
    <ProfileField label="Travel interests" name="interests" placeholder="Hiking, food, photography" defaultValue={user.interests.join(", ")} />
    <ProfileField label="Countries you've visited" name="visited_countries" placeholder="Japan, Portugal, Peru" defaultValue={user.visited_countries.join(", ")} />
    <button disabled={busy} className="h-11 rounded-full bg-[#17684d] px-6 text-sm font-bold text-white hover:bg-[#12553d] disabled:opacity-60">{busy ? "Saving..." : "Save profile"}</button>
  </form>;
}

function ProfileField({ label, multiline, rows, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; multiline?: boolean; rows?: number }) {
  return <label className="block text-sm font-semibold text-[#33463a]">{label}
    {multiline ? <textarea name={props.name} required={props.required} defaultValue={props.defaultValue as string} placeholder={props.placeholder} rows={rows ?? 3} className="mt-2 w-full rounded-xl border border-[#e0e5df] bg-white px-4 py-3 text-sm font-normal leading-6 outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />
      : <input {...props} className="mt-2 h-12 w-full rounded-xl border border-[#e0e5df] bg-white px-4 text-sm font-normal outline-none focus:border-[#61a385] focus:ring-4 focus:ring-[#17684d]/10" />}
  </label>;
}
