import { NextResponse } from "next/server";
import { createParticipant, getRoomById } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: roomId } = await params;
    const body = await request.json();

    const { name, timezone } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    if (!timezone || typeof timezone !== "string") {
      return NextResponse.json(
        { error: "Timezone is required" },
        { status: 400 }
      );
    }

    // Confirm the room exists before creating a participant for it.
    const room = await getRoomById(roomId);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const participant = await createParticipant(
      roomId,
      name.trim(),
      timezone
    );

    return NextResponse.json({ participant }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Server error: ${message}` },
      { status: 500 }
    );
  }
}