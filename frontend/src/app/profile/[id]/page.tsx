import { Suspense } from "react";
import { ProfileClient } from "./profile-client";

export default function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<ProfileLoading />}><ProfileRoute params={params} /></Suspense>;
}

async function ProfileRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProfileClient id={id} />;
}

function ProfileLoading() {
  return <main className="mx-auto min-h-[65vh] max-w-[1100px] px-5 py-14 sm:px-8"><div className="h-80 animate-pulse rounded-[28px] bg-white" /></main>;
}
