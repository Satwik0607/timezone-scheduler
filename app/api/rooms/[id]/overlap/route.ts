import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { supabase } from "@/lib/supabase";
import {
  getRoomById,
  getParticipantsByRoomId,
  type AvailabilityWindowRow,
} from "@/lib/db";
import { computeOverlap, type ParticipantAvailability } from "@/lib/overlap";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: roomId } = await params;

    const room = await getRoomById(roomId);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const participants = await getParticipantsByRoomId(roomId);
    if (participants.length === 0) {
      return NextResponse.json({
        roomId,
        participantCount: 0,
        overlapWindows: [],
        bestSlots: [],
        heatmap: {},
      });
    }

    // Load all availability windows for all participants in this room.
    const participantIds = participants.map((p) => p.id);

    const { data: windows, error: wErr } = await supabase
      .from("availability_windows")
      .select("*")
      .in("participant_id", participantIds);

    if (wErr) {
      return NextResponse.json(
        { error: `Database error: ${wErr.message}` },
        { status: 500 }
      );
    }

    const windowsByParticipant = new Map<string, AvailabilityWindowRow[]>();
    for (const id of participantIds) windowsByParticipant.set(id, []);
    for (const w of (windows ?? []) as AvailabilityWindowRow[]) {
      windowsByParticipant.get(w.participant_id)?.push(w);
    }

    // Build the input shape for computeOverlap.
    const availability: ParticipantAvailability[] = participants.map((p) => ({
      participantId: p.id,
      intervals: (windowsByParticipant.get(p.id) ?? []).map((w) => ({
        start: w.start_utc,
        end: w.end_utc,
      })),
    }));

    const overlapWindows = computeOverlap(availability);

    // Filter out overlap windows that are shorter than the meeting length.
    const minMs = room.meeting_length_minutes * 60 * 1000;
    const bestSlots = overlapWindows.filter(
      (w) => Date.parse(w.end) - Date.parse(w.start) >= minMs
    );

    // Build a heatmap: key = "YYYY-MM-DDTHH:00Z", value = number of
    // participants whose availability covers that UTC hour.
    //
    // First, compute the set of UTC hour buckets in the room's date range.
    const heatmap: Record<string, number> = {};
    const rangeStart = DateTime.fromISO(room.date_start, { zone: "utc" }).startOf("day");
    const rangeEnd = DateTime.fromISO(room.date_end, { zone: "utc" }).endOf("day");

    let cursor = rangeStart;
    while (cursor <= rangeEnd) {
      heatmap[cursor.toFormat("yyyy-MM-dd'T'HH:00'Z'")] = 0;
      cursor = cursor.plus({ hours: 1 });
    }

    // Count coverage per bucket by checking each participant's windows.
    for (const [, list] of windowsByParticipant) {
      // Deduplicate per participant per bucket (a participant with overlapping
      // windows shouldn't count twice for the same hour).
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

    return NextResponse.json({
      roomId,
      participantCount: participants.length,
      overlapWindows,
      bestSlots,
      heatmap,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Server error: ${message}` },
      { status: 500 }
    );
  }
}