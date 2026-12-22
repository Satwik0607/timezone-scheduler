export type UtcInterval = {
  start: string; // ISO 8601 UTC string
  end: string;   // ISO 8601 UTC string, strictly after start
};

export type ParticipantAvailability = {
  participantId: string;
  intervals: UtcInterval[];
};

export type OverlapWindow = {
  start: string; // ISO UTC
  end: string;   // ISO UTC
};

type Event = {
  time: number;
  participantId: string;
  delta: 1 | -1;
};

/**
 * Sweep-line interval intersection across all participants.
 *
 * Classic sweep-line:
 *   1. Turn every interval into two events (+1 at start, -1 at end).
 *   2. Sort events by time. On ties, process -1 before +1 so touching
 *      intervals don't pretend to overlap.
 *   3. Walk the events. Between event i and event i+1, the set of active
 *      participants is constant. If that set contains every participant,
 *      emit [event_i.time, event_{i+1}.time].
 *
 * O(n log n) in the number of intervals. No per-minute loops, no DST math
 * (that's Luxon's job upstream; this function only sees UTC epoch millis).
 */
export function computeOverlap(
  availability: ParticipantAvailability[]
): OverlapWindow[] {
  if (availability.length === 0) return [];

  for (const p of availability) {
    if (p.intervals.length === 0) return [];
  }

  const events: Event[] = [];

  for (const p of availability) {
    for (const iv of p.intervals) {
      const start = Date.parse(iv.start);
      const end = Date.parse(iv.end);
      if (Number.isNaN(start) || Number.isNaN(end)) {
        throw new Error(`Invalid timestamp in interval: ${JSON.stringify(iv)}`);
      }
      if (end <= start) {
        throw new Error(`Interval end must be after start: ${JSON.stringify(iv)}`);
      }
      events.push({ time: start, participantId: p.participantId, delta: 1 });
      events.push({ time: end, participantId: p.participantId, delta: -1 });
    }
  }

  events.sort((a, b) => {
    if (a.time !== b.time) return a.time - b.time;
    return a.delta - b.delta; // -1 before +1 on tie
  });

  const total = availability.length;
  const active = new Map<string, number>();
  let free = 0;

  const result: OverlapWindow[] = [];

  // The "sweep-line state" applies to the half-open interval
  // [events[i].time, events[i+1].time). We process events[i], then check
  // whether we're in full overlap, then advance.
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];

    const prev = active.get(ev.participantId) ?? 0;
    const next = prev + ev.delta;
    active.set(ev.participantId, next);

    if (prev === 0 && next > 0) free += 1;
    if (prev > 0 && next === 0) free -= 1;

    const nextTime = i + 1 < events.length ? events[i + 1].time : null;

    if (free === total && nextTime !== null && nextTime > ev.time) {
      // Emit a window for [ev.time, nextTime], but merge with the previous
      // emitted window if they're adjacent (this happens when a tie group
      // produces zero-length gaps, or when a participant has two touching
      // intervals). Merging guarantees non-overlapping, sorted output.
      const startIso = new Date(ev.time).toISOString();
      const endIso = new Date(nextTime).toISOString();
      const last = result[result.length - 1];
      if (last && last.end === startIso) {
        last.end = endIso;
      } else {
        result.push({ start: startIso, end: endIso });
      }
    }
  }

  return result;
}