import { Suspense } from "react";
import { ExploreClient } from "./explore-client";

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>;
}) {
  return <Suspense fallback={<ExploreLoading />}><ExploreSearch searchParams={searchParams} /></Suspense>;
}

async function ExploreSearch({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>;
}) {
  const { destination = "" } = await searchParams;
  return <ExploreClient initialDestination={destination} />;
}

function ExploreLoading() {
  return <main className="mx-auto min-h-[65vh] max-w-[1320px] px-5 py-14 sm:px-8"><div className="h-64 animate-pulse rounded-[28px] bg-white" /></main>;
}
