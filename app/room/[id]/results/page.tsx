import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import {
  getRoomById,
  getParticipantsByRoomId,
  type AvailabilityWindowRow,
} from "@/lib/db";
import { supabase } from "@/lib/supabase";
import { computeOverlap, type ParticipantAvailability } from "@/lib/overlap";
import ResultsView from "./results-view";

export const instant = false;

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const room = await getRoomById(id);
  if (!room) {
    notFound();
  }

  const participants = await getParticipantsByRoomId(id);

  let overlapWindows: { start: string; end: string }[] = [];
  const heatmap: Record<string, number> = {};
  const participantIds = participants.map((p) => p.id);

  if (participantIds.length > 0) {
    const { data: windows } = await supabase
      .from("availability_windows")
      .select("*")
      .in("participant_id", participantIds);

    const windowsByParticipant = new Map<string, AvailabilityWindowRow[]>();
    for (const pid of participantIds) windowsByParticipant.set(pid, []);
    for (const w of (windows ?? []) as AvailabilityWindowRow[]) {
      windowsByParticipant.get(w.participant_id)?.push(w);
    }

    const availability: ParticipantAvailability[] = participants.map((p) => ({
      participantId: p.id,
      intervals: (windowsByParticipant.get(p.id) ?? []).map((w) => ({
        start: w.start_utc,
        end: w.end_utc,
      })),
    }));

    overlapWindows = computeOverlap(availability);

    // Heatmap: count participants covering each UTC hour in the room range.
    const rangeStart = DateTime.fromISO(room.date_start, { zone: "utc" }).startOf("day");
    const rangeEnd = DateTime.fromISO(room.date_end, { zone: "utc" }).endOf("day");

    let cursor = rangeStart;
    while (cursor <= rangeEnd) {
      heatmap[cursor.toFormat("yyyy-MM-dd'T'HH:00'Z'")] = 0;
      cursor = cursor.plus({ hours: 1 });
    }

    for (const [, list] of windowsByParticipant) {
      const seen = new Set<string>();
      for (const w of list) {
        const start = DateTime.fromISO(w.start_utc, { zone: "utc" });
        const end = DateTime.fromISO(w.end_utc, { zone: "utc" });
        let c = start.startOf("hour");
        while (c < end) {
          const key = c.toFormat("yyyy-MM-dd'T'HH:00'Z'");
          if (key in heatmap && !seen.has(key)) {
            heatmap[key] += 1;
            seen.add(key);
          }
          c = c.plus({ hours: 1 });
        }
      }
    }
  }

  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading results...</div>}>
      <ResultsView
        room={room}
        participantCount={participants.length}
        overlapWindows={overlapWindows}
        heatmap={heatmap}
      />
    </Suspense>
  );
}