"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import type { RoomRow } from "@/lib/db";

type Props = {
  room: RoomRow;
  participantCount: number;
  overlapWindows: { start: string; end: string }[];
  heatmap: Record<string, number>;
};

export default function ResultsView({
  room,
  participantCount,
  overlapWindows,
  heatmap,
}: Props) {
  const [tz, setTz] = useState<string>("UTC");

  useEffect(() => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
    setTz(detected);
  }, []);

  // Days in the room's date range, in the viewer's timezone.
  const days = useMemo(() => {
    const out: string[] = [];
    let cur = DateTime.fromISO(room.date_start, { zone: tz }).startOf("day");
    const end = DateTime.fromISO(room.date_end, { zone: tz }).startOf("day");
    while (cur <= end) {
      out.push(cur.toISODate()!);
      cur = cur.plus({ days: 1 });
    }
    return out;
  }, [room.date_start, room.date_end, tz]);

  // Build the local heatmap: key = `${dayIso}|${hour}` -> count
  // We bucket by local hour. For each UTC heatmap entry, convert to local
  // and accumulate. (Because a local hour can span two UTC hours — e.g.
  // IST is UTC+5:30 — we take the max across the UTC hours that overlap
  // the local hour.)
  const localHeatmap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const [utcKey, count] of Object.entries(heatmap)) {
      const utcDt = DateTime.fromISO(utcKey, { zone: "utc" });
      const local = utcDt.setZone(tz);
      const dayIso = local.toISODate();
      const hour = local.hour;
      if (!dayIso) continue;
      const key = `${dayIso}|${hour}`;
      map[key] = (map[key] ?? 0) + count;
    }
    return map;
  }, [heatmap, tz]);

  // Compute top-attendance slots from the local heatmap.
  // Group consecutive hours with the same count into windows.
  const topSlots = useMemo(() => {
    const buckets: { day: string; hour: number; count: number }[] = [];
    for (const [key, count] of Object.entries(localHeatmap)) {
      const [day, hourStr] = key.split("|");
      const hour = Number(hourStr);
      if (count > 0) buckets.push({ day, hour, count });
    }
    buckets.sort((a, b) => {
      if (a.day !== b.day) return a.day.localeCompare(b.day);
      return a.hour - b.hour;
    });

    const windows: { start: string; end: string; count: number }[] = [];
    let i = 0;
    while (i < buckets.length) {
      let j = i;
      while (
        j + 1 < buckets.length &&
        buckets[j + 1].day === buckets[i].day &&
        buckets[j + 1].hour === buckets[i].hour + 1 &&
        buckets[j + 1].count === buckets[i].count
      ) {
        j++;
      }
      const startLocal = DateTime.fromISO(buckets[i].day, { zone: tz }).set({
        hour: buckets[i].hour,
      });
      const endLocal = DateTime.fromISO(buckets[j].day, { zone: tz }).set({
        hour: buckets[j].hour + 1,
      });
      windows.push({
        start: startLocal.toISO()!,
        end: endLocal.toISO()!,
        count: buckets[i].count,
      });
      i = j + 1;
    }

    windows.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.start.localeCompare(b.start);
    });

    return windows.slice(0, 5);
  }, [localHeatmap, tz]);

  const maxCount = Math.max(1, participantCount);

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
            Results
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-3">
          Overlap for {room.title}
        </h1>
        <p className="text-muted mb-2">
          {participantCount} participant{participantCount === 1 ? "" : "s"} ·{" "}
          {room.meeting_length_minutes} min meeting
        </p>
        <p className="text-sm text-muted mb-10">
          Times shown in <span className="font-mono text-ink">{tz}</span> (your
          local timezone). We compute in UTC.
        </p>

        {/* Best slots by attendance */}
        <div className="mb-14">
          <h2 className="font-serif text-2xl mb-4">Best slots</h2>
          {topSlots.length === 0 ? (
            <p className="text-muted text-sm">
              No availability marked yet.
            </p>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {topSlots.map((slot, i) => {
                const s = DateTime.fromISO(slot.start);
                const e = DateTime.fromISO(slot.end);
                const isFull = slot.count === participantCount;
                return (
                  <li
                    key={i}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <span className="text-ink">
                      {s.toFormat("ccc dd MMM, HH:mm")} – {e.toFormat("HH:mm")}
                    </span>
                    <span
                      className={`font-mono text-xs px-2 py-1 rounded ${
                        isFull
                          ? "bg-accent text-white"
                          : "text-muted"
                      }`}
                    >
                      {slot.count} of {participantCount} free
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Heatmap */}
        <div>
          <h2 className="font-serif text-2xl mb-4">Heatmap</h2>
          <p className="text-sm text-muted mb-4">
            Darker = more participants free at that hour.
          </p>
          {days.length === 0 ? (
            <p className="text-muted text-sm">No date range.</p>
          ) : (
            <div className="overflow-x-auto border border-border rounded-md">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 border-b border-border text-left font-mono text-xs text-muted w-20">
                      Time
                    </th>
                    {days.map((d) => (
                      <th
                        key={d}
                        className="p-2 border-b border-l border-border font-mono text-xs text-muted text-left"
                      >
                        {DateTime.fromISO(d, { zone: tz }).toFormat("ccc dd")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 24 }, (_, h) => h).map((h) => (
                    <tr key={h}>
                      <td className="p-2 border-b border-border font-mono text-xs text-muted">
                        {String(h).padStart(2, "0")}:00
                      </td>
                      {days.map((d) => {
                        const count = localHeatmap[`${d}|${h}`] ?? 0;
                        const intensity = count / maxCount;
                        return (
                          <td key={`${d}-${h}`} className="p-0">
                            <div
                              className="w-full h-10 border-b border-l border-border flex items-center justify-center font-mono text-xs"
                              style={{
                                backgroundColor:
                                  count === 0
                                    ? "transparent"
                                    : `rgba(194, 89, 52, ${intensity})`,
                                color: intensity > 0.5 ? "white" : "inherit",
                              }}
                            >
                              {count > 0 ? count : ""}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}