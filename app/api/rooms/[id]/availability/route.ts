import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getRoomById } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: roomId } = await params;
    const body = await request.json();

    const { participantId, intervals } = body;

    if (!participantId || typeof participantId !== "string") {
      return NextResponse.json(
        { error: "participantId is required" },
        { status: 400 }
      );
    }

    if (!Array.isArray(intervals) || intervals.length === 0) {
      return NextResponse.json(
        { error: "At least one interval is required" },
        { status: 400 }
      );
    }

    // Confirm room exists
    const room = await getRoomById(roomId);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Confirm participant belongs to this room
    const { data: participant, error: pErr } = await supabase
      .from("participants")
      .select("id, room_id")
      .eq("id", participantId)
      .maybeSingle();

    if (pErr) {
      return NextResponse.json(
        { error: `Database error: ${pErr.message}` },
        { status: 500 }
      );
    }
    if (!participant || participant.room_id !== roomId) {
      return NextResponse.json(
        { error: "Participant not found in this room" },
        { status: 404 }
      );
    }

    // Validate every interval before inserting
    for (const iv of intervals) {
      if (typeof iv.start !== "string" || typeof iv.end !== "string") {
        return NextResponse.json(
          { error: "Each interval needs start and end (ISO UTC strings)" },
          { status: 400 }
        );
      }
      if (Number.isNaN(Date.parse(iv.start)) || Number.isNaN(Date.parse(iv.end))) {
        return NextResponse.json(
          { error: "Invalid ISO timestamp" },
          { status: 400 }
        );
      }
      if (Date.parse(iv.end) <= Date.parse(iv.start)) {
        return NextResponse.json(
          { error: "Interval end must be after start" },
          { status: 400 }
        );
      }
    }

    // Replace any existing windows for this participant (idempotent submit)
    const { error: delErr } = await supabase
      .from("availability_windows")
      .delete()
      .eq("participant_id", participantId);

    if (delErr) {
      return NextResponse.json(
        { error: `Database error: ${delErr.message}` },
        { status: 500 }
      );
    }

    const rows = intervals.map((iv: { start: string; end: string }) => ({
      participant_id: participantId,
      start_utc: iv.start,
      end_utc: iv.end,
    }));

    const { error: insErr } = await supabase
      .from("availability_windows")
      .insert(rows);

    if (insErr) {
      return NextResponse.json(
        { error: `Database error: ${insErr.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { inserted: rows.length },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Server error: ${message}` },
      { status: 500 }
    );
  }
}