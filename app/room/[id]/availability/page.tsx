import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import {
  getRoomById,
  getParticipantById,
  getAvailabilityByParticipantId,
} from "@/lib/db";
import AvailabilityGrid from "./availability-grid";

export const instant = false;

export default async function AvailabilityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pid?: string }>;
}) {
  const { id } = await params;
  const { pid } = await searchParams;

  if (!pid) {
    redirect(`/room/${id}/join`);
  }

  const room = await getRoomById(id);
  if (!room) {
    notFound();
  }

  const participant = await getParticipantById(pid);
  if (!participant || participant.room_id !== id) {
    redirect(`/room/${id}/join`);
  }

  const initialAvailability = await getAvailabilityByParticipantId(pid);

  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading availability...</div>}>
      <AvailabilityGrid
        room={room}
        participant={participant}
        initialAvailability={initialAvailability}
      />
    </Suspense>
  );
}