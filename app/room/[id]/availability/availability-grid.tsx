"use client";

import { useEffect, useMemo, useState } from "react";
import { DateTime } from "luxon";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { RoomRow, ParticipantRow, AvailabilityWindowRow } from "@/lib/db";

type Props = {
  room: RoomRow;
  participant: ParticipantRow;
  initialAvailability: AvailabilityWindowRow[];
};

export default function AvailabilityGrid({
  room,
  participant,
  initialAvailability,
}: Props) {
  const router = useRouter();
  const tz = participant.timezone;

  // Dates in the room's range
  const days = useMemo(() => {
    const out: string[] = [];
    let cur = DateTime.fromISO(room.date_start, { zone: "utc" });
    const end = DateTime.fromISO(room.date_end, { zone: "utc" });
    while (cur <= end) {
      out.push(cur.toISODate()!);
      cur = cur.plus({ days: 1 });
    }
    return out;
  }, [room.date_start, room.date_end]);

  // Hours from working hours range (0-23)
  const hours = useMemo(() => {
    const out: number[] = [];
    for (let h = room.working_hours_start; h < room.working_hours_end; h++) {
      out.push(h);
    }
    return out;
  }, [room.working_hours_start, room.working_hours_end]);

  // selected[dayISO][hour] = boolean
  const [selected, setSelected] = useState<Record<string, Set<number>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Pre-fill from initial availability: convert UTC intervals back to
  // local hours in the participant's timezone.
  useEffect(() => {
    const map: Record<string, Set<number>> = {};
    for (const win of initialAvailability) {
      const startLocal = DateTime.fromISO(win.start_utc, { zone: "utc" }).setZone(tz);
      const endLocal = DateTime.fromISO(win.end_utc, { zone: "utc" }).setZone(tz);

      // For each hour slot that intersects this window, mark it selected.
      // We align to the local hour boundaries.
      let cursor = startLocal.startOf("hour");
      while (cursor < endLocal) {
        const dayIso = cursor.toISODate();
        const hour = cursor.hour;
        if (dayIso) {
          if (!map[dayIso]) map[dayIso] = new Set();
          map[dayIso].add(hour);
        }
        cursor = cursor.plus({ hours: 1 });
      }
    }
    setSelected(map);
  }, [initialAvailability, tz]);

  function toggle(dayIso: string, hour: number) {
    setSaved(false);
    setSelected((prev) => {
      const next: Record<string, Set<number>> = {};
      for (const [k, v] of Object.entries(prev)) next[k] = new Set(v);
      if (!next[dayIso]) next[dayIso] = new Set();
      if (next[dayIso].has(hour)) {
        next[dayIso].delete(hour);
      } else {
        next[dayIso].add(hour);
      }
      return next;
    });
  }

  // Convert selected local cells into UTC intervals, merging adjacent hours
  // into longer contiguous intervals.
  function buildIntervals(): { start: string; end: string }[] {
    const intervals: { start: string; end: string }[] = [];
    for (const [dayIso, hourSet] of Object.entries(selected)) {
      const sortedHours = Array.from(hourSet).sort((a, b) => a - b);
      if (sortedHours.length === 0) continue;

      // Group consecutive hours
      let groupStart = sortedHours[0];
      let prev = sortedHours[0];

      const flush = (startHour: number, endHour: number) => {
        const startLocal = DateTime.fromISO(dayIso, { zone: tz }).set({ hour: startHour, minute: 0 });
        const endLocal = DateTime.fromISO(dayIso, { zone: tz }).set({ hour: endHour, minute: 0 });
        intervals.push({
          start: startLocal.toUTC().toISO()!,
          end: endLocal.toUTC().toISO()!,
        });
      };

      for (let i = 1; i < sortedHours.length; i++) {
        if (sortedHours[i] === prev + 1) {
          prev = sortedHours[i];
        } else {
          flush(groupStart, prev + 1);
          groupStart = sortedHours[i];
          prev = sortedHours[i];
        }
      }
      flush(groupStart, prev + 1);
    }
    return intervals;
  }

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const intervals = buildIntervals();
      if (intervals.length === 0) {
        setError("Select at least one time slot.");
        setSubmitting(false);
        return;
      }

      const res = await fetch(`/api/rooms/${room.id}/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participant.id,
          intervals,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Something went wrong");
        setSubmitting(false);
        return;
      }

      setSaved(true);
      setSubmitting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-border">
        <div className="mx-auto max-w-4xl px-6 py-4 flex items-center justify-between">
          <Link
            href={`/room/${room.id}`}
            className="font-mono text-xs uppercase tracking-widest text-muted hover:text-ink transition-colors"
          >
            ← Room
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-muted">
            Availability
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-3">
          Mark your availability
        </h1>
        <p className="text-muted mb-2">
          {room.title} · {room.meeting_length_minutes} min meeting
        </p>
        <p className="text-sm text-muted mb-8">
          Click the hours you're free. Times are shown in{" "}
          <span className="font-mono text-ink">{tz}</span> (your local timezone).
          We store everything in UTC.
        </p>

        <div className="overflow-x-auto border border-border rounded-md">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-2 border-b border-border text-left font-mono text-xs text-muted w-20">
                  Time
                </th>
                {days.map((d) => {
                  const dt = DateTime.fromISO(d, { zone: tz });
                  return (
                    <th
                      key={d}
                      className="p-2 border-b border-l border-border font-mono text-xs text-muted text-left"
                    >
                      {dt.toFormat("ccc dd")}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h}>
                  <td className="p-2 border-b border-border font-mono text-xs text-muted">
                    {String(h).padStart(2, "0")}:00
                  </td>
                  {days.map((d) => {
                    const isSelected = selected[d]?.has(h) ?? false;
                    return (
                      <td key={`${d}-${h}`} className="p-0">
                        <button
                          type="button"
                          onClick={() => toggle(d, h)}
                          className={`w-full h-10 border-b border-l border-border transition-colors ${
                            isSelected
                              ? "bg-accent"
                              : "bg-surface hover:bg-border/40"
                          }`}
                          aria-label={`${d} ${h}:00`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && (
          <div className="mt-6 rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
            {error}
          </div>
        )}

        {saved && (
          <div className="mt-6 rounded-md border border-ink/20 bg-surface px-4 py-3 text-sm text-ink">
            Availability saved. You can edit and save again at any time.
          </div>
        )}

        <div className="mt-8 flex items-center gap-4">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Saving..." : "Save availability"}
          </button>
          <button
            type="button"
            onClick={() => router.push(`/room/${room.id}`)}
            className="text-sm text-muted hover:text-ink transition-colors"
          >
            Back to room
          </button>
        </div>
      </section>
    </main>
  );
}