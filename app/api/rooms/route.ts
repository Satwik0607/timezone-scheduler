import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// 5-char random ID using unambiguous characters (no 0/O, 1/I/l)
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

function generateRoomId(length = 5): string {
  let id = "";
  for (let i = 0; i < length; i++) {
    id += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return id;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      title,
      dateStart,
      dateEnd,
      meetingLength,
      workStart,
      workEnd,
      hostTimezone,
    } = body;

    // Basic server-side validation. Never trust the client.
    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (!dateStart || !dateEnd) {
      return NextResponse.json(
        { error: "dateStart and dateEnd are required" },
        { status: 400 }
      );
    }
    if (dateEnd < dateStart) {
      return NextResponse.json(
        { error: "End date must be on or after start date" },
        { status: 400 }
      );
    }
    if (meetingLength !== 30 && meetingLength !== 60) {
      return NextResponse.json(
        { error: "meetingLength must be 30 or 60" },
        { status: 400 }
      );
    }
    if (
      typeof workStart !== "number" ||
      typeof workEnd !== "number" ||
      workStart < 0 ||
      workStart > 23 ||
      workEnd < 1 ||
      workEnd > 24
    ) {
      return NextResponse.json(
        { error: "Invalid working hours" },
        { status: 400 }
      );
    }
    if (!hostTimezone || typeof hostTimezone !== "string") {
      return NextResponse.json(
        { error: "hostTimezone is required" },
        { status: 400 }
      );
    }

    // Try up to 5 times to find a unique room ID (collision is very unlikely,
    // but handle it properly instead of silently overwriting).
    let roomId = generateRoomId();
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: existing } = await supabase
        .from("rooms")
        .select("id")
        .eq("id", roomId)
        .maybeSingle();

      if (!existing) break;
      roomId = generateRoomId();
    }

    const { data, error } = await supabase
      .from("rooms")
      .insert({
        id: roomId,
        title: title.trim(),
        date_start: dateStart,
        date_end: dateEnd,
        meeting_length_minutes: meetingLength,
        working_hours_start: workStart,
        working_hours_end: workEnd,
        host_timezone: hostTimezone,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Database error: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ room: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Server error: ${message}` },
      { status: 500 }
    );
  }
}