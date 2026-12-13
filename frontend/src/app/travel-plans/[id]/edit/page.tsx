import { Suspense } from "react";
import { EditTravelPlanClient } from "./edit-client";

export default function EditTravelPlanPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<EditLoading />}><EditRoute params={params} /></Suspense>;
}

async function EditRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditTravelPlanClient id={id} />;
}

function EditLoading() {
  return <main className="mx-auto min-h-[65vh] max-w-[900px] px-5 py-14 sm:px-8"><div className="h-72 animate-pulse rounded-[28px] bg-white" /></main>;
}
