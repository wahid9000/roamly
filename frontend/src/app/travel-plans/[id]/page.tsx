import { Suspense } from "react";
import { TravelPlanDetailsClient } from "./details-client";

export default function TravelPlanDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<PlanLoading />}><PlanRoute params={params} /></Suspense>;
}

async function PlanRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TravelPlanDetailsClient id={id} />;
}

function PlanLoading() {
  return <main className="mx-auto min-h-[65vh] max-w-[1000px] px-5 py-14"><div className="h-72 animate-pulse rounded-[28px] bg-white" /></main>;
}
