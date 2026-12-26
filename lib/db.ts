import { supabase } from "@/lib/supabase";

export type RoomRow = {
  id: string;
  title: string;
  date_start: string;
  date_end: string;
  meeting_length_minutes: number;
  working_hours_start: number;
  working_hours_end: number;
  host_timezone: string;
  created_at: string;
};

export type ParticipantRow = {
  id: string;
  room_id: string;
  name: string;
  timezone: string;
  created_at: string;
};

export type AvailabilityWindowRow = {
  id: string;
  participant_id: string;
  start_utc: string;
  end_utc: string;
  created_at: string;
};

export async function getRoomById(id: string): Promise<RoomRow | null> {
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch room: ${error.message}`);
  }
  return data as RoomRow | null;
}

export async function getParticipantsByRoomId(
  roomId: string
): Promise<ParticipantRow[]> {
  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .eq("room_id", roomId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch participants: ${error.message}`);
  }
  return (data ?? []) as ParticipantRow[];
}

export async function createParticipant(
  roomId: string,
  name: string,
  timezone: string
): Promise<ParticipantRow> {
  const { data, error } = await supabase
    .from("participants")
    .insert({
      room_id: roomId,
      name: name.trim(),
      timezone,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create participant: ${error.message}`);
  }
  return data as ParticipantRow;
}

export async function getParticipantById(
  id: string
): Promise<ParticipantRow | null> {
  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch participant: ${error.message}`);
  }
  return data as ParticipantRow | null;
}

export async function getAvailabilityByParticipantId(
  participantId: string
): Promise<AvailabilityWindowRow[]> {
  const { data, error } = await supabase
    .from("availability_windows")
    .select("*")
    .eq("participant_id", participantId)
    .order("start_utc", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch availability: ${error.message}`);
  }
  return (data ?? []) as AvailabilityWindowRow[];
}