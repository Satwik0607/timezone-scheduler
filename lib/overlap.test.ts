import { test } from "node:test";
import assert from "node:assert/strict";
import { computeOverlap, type ParticipantAvailability } from "./overlap";

function utc(iso: string): string {
  return new Date(iso).toISOString();
}

test("single participant: returns their own window", () => {
  const avail: ParticipantAvailability[] = [
    {
      participantId: "a",
      intervals: [{ start: utc("2026-01-10T09:00:00Z"), end: utc("2026-01-10T12:00:00Z") }],
    },
  ];
  const out = computeOverlap(avail);
  assert.equal(out.length, 1);
  assert.equal(out[0].start, utc("2026-01-10T09:00:00Z"));
  assert.equal(out[0].end, utc("2026-01-10T12:00:00Z"));
});

test("two participants: simple overlap", () => {
  const avail: ParticipantAvailability[] = [
    {
      participantId: "a",
      intervals: [{ start: utc("2026-01-10T09:00:00Z"), end: utc("2026-01-10T12:00:00Z") }],
    },
    {
      participantId: "b",
      intervals: [{ start: utc("2026-01-10T10:00:00Z"), end: utc("2026-01-10T13:00:00Z") }],
    },
  ];
  const out = computeOverlap(avail);
  assert.equal(out.length, 1);
  assert.equal(out[0].start, utc("2026-01-10T10:00:00Z"));
  assert.equal(out[0].end, utc("2026-01-10T12:00:00Z"));
});

test("three participants: global timezone-style overlap", () => {
  // Alice (Bangalore): 08:30-12:30 UTC
  // Bob   (Berlin):    13:00-17:00 UTC
  // Carol (SF):        16:00-20:00 UTC
  // No overlap: Alice ends before Bob starts.
  const avail: ParticipantAvailability[] = [
    {
      participantId: "alice",
      intervals: [{ start: utc("2026-01-10T08:30:00Z"), end: utc("2026-01-10T12:30:00Z") }],
    },
    {
      participantId: "bob",
      intervals: [{ start: utc("2026-01-10T13:00:00Z"), end: utc("2026-01-10T17:00:00Z") }],
    },
    {
      participantId: "carol",
      intervals: [{ start: utc("2026-01-10T16:00:00Z"), end: utc("2026-01-10T20:00:00Z") }],
    },
  ];
  const out = computeOverlap(avail);
  assert.equal(out.length, 0);
});

test("two participants: multiple overlapping windows", () => {
  const avail: ParticipantAvailability[] = [
    {
      participantId: "a",
      intervals: [
        { start: utc("2026-01-10T09:00:00Z"), end: utc("2026-01-10T11:00:00Z") },
        { start: utc("2026-01-10T14:00:00Z"), end: utc("2026-01-10T17:00:00Z") },
      ],
    },
    {
      participantId: "b",
      intervals: [
        { start: utc("2026-01-10T10:00:00Z"), end: utc("2026-01-10T12:00:00Z") },
        { start: utc("2026-01-10T15:00:00Z"), end: utc("2026-01-10T18:00:00Z") },
      ],
    },
  ];
  const out = computeOverlap(avail);
  assert.equal(out.length, 2);
  assert.equal(out[0].start, utc("2026-01-10T10:00:00Z"));
  assert.equal(out[0].end, utc("2026-01-10T11:00:00Z"));
  assert.equal(out[1].start, utc("2026-01-10T15:00:00Z"));
  assert.equal(out[1].end, utc("2026-01-10T17:00:00Z"));
});

test("touching intervals merge (no false zero-length overlap)", () => {
  const avail: ParticipantAvailability[] = [
    {
      participantId: "a",
      intervals: [
        { start: utc("2026-01-10T09:00:00Z"), end: utc("2026-01-10T10:00:00Z") },
        { start: utc("2026-01-10T10:00:00Z"), end: utc("2026-01-10T11:00:00Z") },
      ],
    },
    {
      participantId: "b",
      intervals: [{ start: utc("2026-01-10T09:00:00Z"), end: utc("2026-01-10T11:00:00Z") }],
    },
  ];
  const out = computeOverlap(avail);
  assert.equal(out.length, 1);
  assert.equal(out[0].start, utc("2026-01-10T09:00:00Z"));
  assert.equal(out[0].end, utc("2026-01-10T11:00:00Z"));
});

test("participant with no availability => empty overlap", () => {
  const avail: ParticipantAvailability[] = [
    {
      participantId: "a",
      intervals: [{ start: utc("2026-01-10T09:00:00Z"), end: utc("2026-01-10T12:00:00Z") }],
    },
    { participantId: "b", intervals: [] },
  ];
  const out = computeOverlap(avail);
  assert.equal(out.length, 0);
});

test("rejects invalid interval (end <= start)", () => {
  const avail: ParticipantAvailability[] = [
    {
      participantId: "a",
      intervals: [{ start: utc("2026-01-10T12:00:00Z"), end: utc("2026-01-10T09:00:00Z") }],
    },
  ];
  assert.throws(() => computeOverlap(avail), /end must be after start/);
});